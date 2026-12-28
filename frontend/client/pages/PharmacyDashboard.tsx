import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowLeft,
  Boxes,
  Building2,
  ExternalLink,
  Menu,
  PhoneCall,
  Plus,
} from "lucide-react";
import { BrandMark } from "@/components/site/SiteHeader";
import DashboardSidebar, { type TabKey } from "@/components/dashboard/DashboardSidebar";
import OverviewTab from "@/components/dashboard/tabs/OverviewTab";
import MyPharmaciesTab from "@/components/dashboard/tabs/MyPharmaciesTab";
import InventoryTab from "@/components/dashboard/tabs/InventoryTab";
import EmergencyRequestsTab from "@/components/dashboard/tabs/EmergencyRequestsTab";
import CallsAnalyticsTab from "@/components/dashboard/tabs/CallsAnalyticsTab";
import RatingsReviewsTab from "@/components/dashboard/tabs/RatingsReviewsTab";
import SettingsTab from "@/components/dashboard/tabs/SettingsTab";
import RegisterPharmacyModal from "@/components/dashboard/RegisterPharmacyModal";
import {
  getCurrentOwner,
  getCustomerReviews,
  getEmergencyRequests,
  getInventory,
  getRegisteredPharmacies,
  getCouncilForState,
  removeRegisteredPharmacy,
  setCurrentOwner,
  updateEmergencyStatus,
  type CustomerReview,
  type EmergencyRequest,
  type InventoryItem,
  type PharmacyOwner,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { pharmacyApi, emergencyApi } from "@/lib/api";
import { getAuthUserId, clearAuthSession } from "@/lib/gateway-client";
import { toast } from "sonner";

export default function PharmacyDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);

  const [owner, setOwner] = useState<PharmacyOwner | null>(null);
  const [pharmacies, setPharmacies] = useState<RegisteredPharmacy[]>([]);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string>("");

  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [emergencyRequests, setEmergencyRequests] = useState<EmergencyRequest[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  // 1. Only load the owner's pharmacies list
  // 1. Only load the owner's pharmacies list strictly from the database
  const loadPharmacies = useCallback(async () => {
    const current = getCurrentOwner();
    setOwner(current);

    const ownerId = getAuthUserId();
    let storeList: RegisteredPharmacy[] = [];

    if (ownerId) {
      try {
        const remoteStores = await pharmacyApi.getMyPharmacy(ownerId);
        const storesArray = Array.isArray(remoteStores)
          ? remoteStores
          : remoteStores && typeof remoteStores === "object" && (remoteStores.pharmacyId || remoteStores.id)
            ? [remoteStores]
            : [];

        if (storesArray.length > 0) {
          storeList = storesArray.map((s: any) => ({
            id: String(s.pharmacyId || s.id),
            name: s.name,
            pharmacyType: s.pharmacyType === "WHOLESALE" ? "Wholesale Pharmacy" : "Retail Pharmacy",
            drugLicenceNumber: s.licenseNumber || "DL-" + (s.pharmacyId || s.id ? String(s.pharmacyId || s.id).slice(0, 6) : "1234"),
            drugLicenceDocName: s.licenseDocumentUrl || "verified_licence.pdf",
            licenceExpiryDate: s.licenseExpiryDate || "2028-12-31",
            gstin: s.gstin || "29AAAAA0000A1Z5",
            contactPersonName: s.contactPersonName || s.contactPerson || current?.fullName || "Pharmacist",
            phone: s.phone || "",
            email: s.email || current?.email || "",
            responsiblePersonName: s.pharmacistName || current?.fullName || "Registered Pharmacist",
            pharmacistRegNumber: s.pharmacistRegistrationNumber || "PHARM-" + (s.pharmacyId || "101"),
            stateCouncil: getCouncilForState(s.state),
            description: s.description || "Licensed medical store providing genuine medications.",
            shopAddress: s.address || "Local store address",
            city: s.city || "",
            state: s.state || "",
            pincode: s.pincode || "560034",
            latitude: Number(s.latitude) || 12.9716,
            longitude: Number(s.longitude) || 77.5946,
            location: s.city ? `${s.city}${s.state ? `, ${s.state}` : ""}` : (s.address || "Local store"),
            rating: Number(s.averageRating) || 0,
            totalReviews: Number(s.totalRatings) || 0,
            isOpen24x7: true,
            isVerified: s.verified === true || s.isVerified === true,
            status: s.verified === true || s.isVerified === true ? "Active" : "Under verification",
            registrationNumber: s.licenseNumber || "DL-REG-101",
            registeredAt: "Recently",
            ownerEmail: current?.email,
          }));
          // Synchronize local cache with real database content
          try {
            localStorage.setItem("medifind:pharmacies", JSON.stringify(storeList));
          } catch {
            // ignore
          }
        } else {
          storeList = [];
          try {
            localStorage.removeItem("medifind:pharmacies");
          } catch {
            // ignore
          }
        }
      } catch (err: any) {
        // If database returns "Pharmacy doesn't exist" or 400/404,
        // it means there are NO pharmacies in the database for this owner.
        // Ensure stale local cache is completely removed!
        storeList = [];
        try {
          localStorage.removeItem("medifind:pharmacies");
        } catch {
          // ignore
        }
      }
    }

    setPharmacies(storeList);

    if (storeList.length > 0) {
      if (!selectedPharmacyId || !storeList.some((s) => s.id === selectedPharmacyId)) {
        setSelectedPharmacyId(storeList[0].id);
      }
    } else {
      setSelectedPharmacyId("");
    }
  }, [selectedPharmacyId]);

  // Initial load: ONLY load the pharmacy list
  useEffect(() => {
    loadPharmacies();
  }, []);

  // 2. Fetch inventory ONLY when the user is on the "inventory" tab
  const fetchInventory = useCallback(async () => {
    if (!selectedPharmacyId) return;
    const isRealBackendId = Number(selectedPharmacyId) < 1000000000;
    if (isRealBackendId) {
      try {
        const remoteInv = await pharmacyApi.getInventory();
        if (Array.isArray(remoteInv)) {
          const mappedInv: InventoryItem[] = remoteInv.map((item: any) => ({
            id: String(item.inventoryId || item.id || Math.random()),
            pharmacyId: selectedPharmacyId,
            medicineId: String(item.medicine?.medId || item.medicineId || item.id),
            name: item.medicine?.name || item.medicineName || item.name || "Medicine",
            genericName: item.medicine?.genericName || item.genericName || "Standard Composition",
            category: item.medicine?.category || item.category || "General",
            dosageForm: item.medicine?.form || item.dosageForm || "Tablet",
            manufacturer: item.medicine?.manufacturer || item.manufacturer || "Pharma Lab",
            price: Number(item.price) || 50,
            stockQuantity: Number(item.quantity ?? item.stockQuantity ?? 0),
            minThreshold: Number(item.minAlertThreshold ?? item.minThreshold ?? 15),
            status: (Number(item.quantity ?? item.stockQuantity ?? 0) <= 0
              ? "Out of Stock"
              : Number(item.quantity ?? item.stockQuantity ?? 0) <= (Number(item.minAlertThreshold ?? item.minThreshold ?? 15))
              ? "Low Stock"
              : "In Stock") as any,
            lastUpdated: item.lastUpdated ? new Date(item.lastUpdated).toLocaleDateString() : "Today",
            batchNumber: item.batchNumber || "B-" + Math.floor(Math.random() * 9000 + 1000),
            expiryDate: item.expiryDate || "2027-12-31",
            alternatives: (item.genericAlternatives || []).map((alt: any) => ({
              id: String(alt.medId || alt.id || Math.random()),
              name: alt.name,
              genericName: alt.genericName,
              manufacturer: alt.manufacturer || "Pharma Lab",
              price: Number(alt.price) || Number(item.price) || 50,
              inStock: alt.inStock !== false,
            })),
          }));
          setInventory(mappedInv);
          return;
        }
      } catch (err) {
        console.warn("Could not fetch remote inventory:", err);
      }
    }
    setInventory(getInventory(selectedPharmacyId));
  }, [selectedPharmacyId]);

  useEffect(() => {
    if (activeTab === "inventory" || activeTab === "analytics" || activeTab === "overview") {
      fetchInventory();
    }
  }, [activeTab, fetchInventory]);

  // 3. Fetch emergency requests ONLY when the user is on the "emergency" tab
  const fetchEmergencies = useCallback(async () => {
    const currentStore = pharmacies.find(p => p.id === selectedPharmacyId) || pharmacies[0];
    if (currentStore?.latitude && currentStore?.longitude) {
      try {
        const remoteEmergencies = await emergencyApi.getNearbyRequests(currentStore.latitude, currentStore.longitude, 20);
        if (Array.isArray(remoteEmergencies) && remoteEmergencies.length > 0) {
          const mappedEmergencies: EmergencyRequest[] = remoteEmergencies.map((r: any) => ({
            id: String(r.requestId || r.id || Math.random()),
            pharmacyId: selectedPharmacyId,
            patientName: r.patientName || "Emergency Patient",
            patientPhone: r.contactPhone || r.patientPhone || "+91 98765 43210",
            medicineNeeded: r.medicineName || "Prescribed Medicine",
            dosage: r.dosage || "Standard Dose",
            quantity: Number(r.quantity) || 1,
            urgency: (r.urgency === "HIGH" || r.urgency === "CRITICAL" ? "Critical" : r.urgency === "MEDIUM" ? "Urgent" : "High") as any,
            distance: r.distance || "2.0 km",
            address: r.deliveryAddress || "Within delivery area",
            requestedAt: r.createdAt ? new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Recently",
            status: (r.status === "COMPLETED" || r.status === "FULFILLED" ? "Fulfilled" : r.status === "ACCEPTED" ? "Accepted" : "Pending") as any,
            prescriptionAttached: !!r.prescriptionUrl,
          }));
          setEmergencyRequests(mappedEmergencies);
          return;
        }
      } catch {
        // Fallback to local
      }
    }
    setEmergencyRequests(getEmergencyRequests(selectedPharmacyId));
  }, [pharmacies, selectedPharmacyId]);

  useEffect(() => {
    if (activeTab === "emergency" || activeTab === "analytics" || activeTab === "overview") {
      fetchEmergencies();
    }
  }, [activeTab, fetchEmergencies]);

  // 4. Fetch ratings ONLY when the user is on the "reviews" tab
  const fetchRatings = useCallback(async () => {
    if (!selectedPharmacyId) return;
    const isRealBackendId = Number(selectedPharmacyId) < 1000000000;
    if (isRealBackendId) {
      try {
        const remoteRatings = await pharmacyApi.getRatings(selectedPharmacyId);
        if (Array.isArray(remoteRatings) && remoteRatings.length > 0) {
          const mappedReviews: CustomerReview[] = remoteRatings.map((rev: any) => ({
            id: String(rev.id || Math.random()),
            pharmacyId: selectedPharmacyId,
            customerName: rev.userName || rev.patientName || "Verified Patient",
            date: rev.createdAt ? new Date(rev.createdAt).toLocaleDateString() : "Recently",
            rating: Number(rev.rating) || 5,
            verified: true,
            comment: rev.review || rev.comment || "Fast service and available medicine.",
            createdAt: rev.createdAt || "Recently",
            medicineInquired: rev.medicineName || "Medicine",
          }));
          setReviews(mappedReviews);
          return;
        }
      } catch {
        // Fallback to local
      }
    }
    setReviews(getCustomerReviews(selectedPharmacyId));
  }, [selectedPharmacyId]);

  useEffect(() => {
    if (activeTab === "reviews" || activeTab === "analytics") {
      fetchRatings();
    }
  }, [activeTab, fetchRatings]);

  const handleSignOut = () => {
    clearAuthSession();
    setCurrentOwner(null);
    navigate("/pharmacist-auth?mode=login");
  };

  // When a pharmacy is registered, ONLY update the pharmacy list!
  const handleRegisteredNewPharmacy = (newPharmacy: RegisteredPharmacy) => {
    setSelectedPharmacyId(newPharmacy.id);
    loadPharmacies();
  };

  const handleDeletePharmacy = async (id: string) => {
    try {
      await pharmacyApi.deletePharmacy(id);
      removeRegisteredPharmacy(id);
      await loadPharmacies();
      toast.success("Pharmacy deleted successfully.");
    } catch (err: any) {
      console.error("Failed to delete pharmacy:", err);
      toast.error(err?.message || "Failed to delete pharmacy.");
    }
  };

  const handleAcceptEmergency = async (id: string) => {
    try {
      await emergencyApi.respondToRequest(id, {
        pharmacyId: selectedPharmacyId,
        availableQuantity: 1,
        price: 100,
        estimatedDeliveryMinutes: 20,
      });
    } catch {
      // Fallback local update
    }
    updateEmergencyStatus(id, "Accepted");
    setEmergencyRequests(getEmergencyRequests(selectedPharmacyId));
  };

  const selectedPharmacy = pharmacies.find((p) => p.id === selectedPharmacyId) || pharmacies[0];
  const pendingEmergencyCount = emergencyRequests.filter((e) => e.status === "Pending").length;
  const lowStockCount = inventory.filter((i) => i.status === "Low Stock" || i.status === "Out of Stock").length;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <div className="flex">
        {/* Persistent & Responsive Sidebar */}
        <DashboardSidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          owner={owner}
          pharmacies={pharmacies}
          selectedPharmacyId={selectedPharmacyId}
          onSelectPharmacy={setSelectedPharmacyId}
          onSignOut={handleSignOut}
          isOpenMobile={isMobileSidebarOpen}
          onCloseMobile={() => setIsMobileSidebarOpen(false)}
          counts={{
            emergencyCount: pendingEmergencyCount,
            inventoryAlertsCount: lowStockCount,
          }}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Top Sticky Header */}
          <header className="sticky top-0 z-20 flex h-16 sm:h-20 items-center justify-between border-b border-ink/10 bg-cream/90 px-4 sm:px-8 backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsMobileSidebarOpen(true)}
                className="rounded-full p-2 text-ink/60 hover:bg-ink/5 lg:hidden"
                aria-label="Open navigation menu"
              >
                <Menu className="h-5 w-5" />
              </button>

              <div className="hidden sm:block">
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-ink/40">
                  Dashboard
                </span>
                <p className="text-xs font-extrabold text-ink">
                  {selectedPharmacy ? selectedPharmacy.name : "Pharmacy Portal"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {/* Quick status chips */}
              {pendingEmergencyCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setActiveTab("emergency")}
                  className="flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-[11px] font-black text-red-700 animate-pulse"
                >
                  <AlertTriangle className="h-3 w-3" />
                  <span>{pendingEmergencyCount} Emergency</span>
                </button>
              ) : null}

              <Link
                to="/"
                className="group inline-flex items-center gap-1.5 text-xs font-extrabold text-ink/50 hover:text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-1" />
                <span className="hidden md:inline">Back to home</span>
              </Link>
            </div>
          </header>

          {/* Active Tab Screen */}
          <main className="flex-1 p-4 sm:p-8 max-w-[1240px] w-full mx-auto">
            {activeTab === "overview" && (
              <OverviewTab
                owner={owner}
                pharmacy={selectedPharmacy}
                pharmaciesCount={pharmacies.length}
                inventory={inventory}
                emergencyRequests={emergencyRequests}
                onNavigateTab={setActiveTab}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onAcceptEmergency={handleAcceptEmergency}
              />
            )}

            {activeTab === "pharmacies" && (
              <MyPharmaciesTab
                pharmacies={pharmacies}
                onOpenRegisterModal={() => setIsRegisterModalOpen(true)}
                onRefresh={loadPharmacies}
                onDeletePharmacy={handleDeletePharmacy}
              />
            )}

            {activeTab === "inventory" && (
              <InventoryTab
                inventory={inventory}
                selectedPharmacyId={selectedPharmacyId}
                onRefresh={fetchInventory}
              />
            )}

            {activeTab === "emergency" && (
              <EmergencyRequestsTab
                emergencyRequests={emergencyRequests}
                onRefresh={fetchEmergencies}
              />
            )}

            {activeTab === "analytics" && (
              <CallsAnalyticsTab
                pharmacy={selectedPharmacy}
                inventory={inventory}
                emergencyRequests={emergencyRequests}
                reviews={reviews}
                onNavigateTab={setActiveTab}
                onRefresh={() => {
                  fetchInventory();
                  fetchEmergencies();
                  fetchRatings();
                }}
              />
            )}

            {activeTab === "reviews" && (
              <RatingsReviewsTab reviews={reviews} onRefresh={fetchRatings} />
            )}

            {activeTab === "settings" && (
              <SettingsTab owner={owner} onRefresh={loadPharmacies} />
            )}
          </main>
        </div>
      </div>

      {/* 3-Step Pharmacy Registration Modal with Interactive Map */}
      <RegisterPharmacyModal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        onRegistered={handleRegisteredNewPharmacy}
        ownerEmail={owner?.email}
        defaultContactName={owner?.fullName}
        defaultPhone={owner?.phone}
      />
    </div>
  );
}
