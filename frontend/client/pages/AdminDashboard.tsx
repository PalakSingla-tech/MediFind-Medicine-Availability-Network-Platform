import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Shield,
  ShieldCheck,
  Building2,
  Pill,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Plus,
  Edit2,
  Trash2,
  ExternalLink,
  LogOut,
  RefreshCw,
  AlertTriangle,
  FileText,
  MapPin,
  Phone,
  Mail,
  User,
  Check,
  X,
  Filter,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { BrandMark } from "@/components/site/SiteHeader";
import {
  adminApi,
  type PharmacyAdminResponse,
  type AdminMedicineRequest,
  type AdminMedicineResponse,
} from "@/lib/api";
import {
  clearAuthSession,
  getAuthToken,
  getAuthRole,
} from "@/lib/gateway-client";
import { toast } from "sonner";

const MEDICINE_CATEGORIES = [
  "AnalgesicsAndAntipyretics",
  "Antibiotics",
  "CardiacAndHypertension",
  "Gastrointestinal",
  "DiabetesCare",
  "Respiratory",
] as const;

type AdminTab = "overview" | "pharmacies" | "medicines";

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>("overview");

  // Auth Protection Check
  useEffect(() => {
    const token = getAuthToken();
    const role = getAuthRole();
    if (!token && role !== "ROLE_ADMIN" && role !== "ADMIN") {
      // If not logged in, redirect to admin login
      navigate("/admin/login");
    }
  }, [navigate]);

  // Pharmacy State
  const [pendingPharmacies, setPendingPharmacies] = useState<PharmacyAdminResponse[]>([]);
  const [verifiedPharmacies, setVerifiedPharmacies] = useState<PharmacyAdminResponse[]>([]);
  const [pharmacyFilter, setPharmacyFilter] = useState<"pending" | "verified">("pending");
  const [pharmacySearch, setPharmacySearch] = useState("");
  const [isLoadingPharmacies, setIsLoadingPharmacies] = useState(false);

  // Reject Modal State
  const [rejectModalPharmacy, setRejectModalPharmacy] = useState<PharmacyAdminResponse | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);

  // Document Inspection State
  const [inspectPharmacy, setInspectPharmacy] = useState<PharmacyAdminResponse | null>(null);

  // Medicine State
  const [medicines, setMedicines] = useState<AdminMedicineResponse[]>([]);
  const [medicineSearch, setMedicineSearch] = useState("");
  const [medicineCategory, setMedicineCategory] = useState<string>("ALL");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalMedicines, setTotalMedicines] = useState(0);
  const [isLoadingMedicines, setIsLoadingMedicines] = useState(false);

  // Medicine Form Modal State (Add / Edit)
  const [isMedicineModalOpen, setIsMedicineModalOpen] = useState(false);
  const [editingMedicineId, setEditingMedicineId] = useState<number | null>(null);
  const [medicineForm, setMedicineForm] = useState<AdminMedicineRequest>({
    name: "",
    genericName: "",
    manufacturer: "",
    strength: "",
    form: "Tablet",
    barcode: 0,
    requiresPrescription: "No",
    search_keywords: [],
    category: "AnalgesicsAndAntipyretics",
    status: "ACTIVE",
  });
  const [rawKeywords, setRawKeywords] = useState("");

  // Delete Medicine Confirmation Modal State
  const [deleteMedicineTarget, setDeleteMedicineTarget] = useState<AdminMedicineResponse | null>(null);

  // 1. Fetch Pharmacies
  const loadPharmacies = useCallback(async () => {
    setIsLoadingPharmacies(true);
    try {
      const [pendingRes, verifiedRes] = await Promise.allSettled([
        adminApi.getPendingPharmacies(),
        adminApi.getVerifiedPharmacies(),
      ]);

      if (pendingRes.status === "fulfilled" && Array.isArray(pendingRes.value)) {
        setPendingPharmacies(pendingRes.value);
      } else {
        setPendingPharmacies([]);
      }

      if (verifiedRes.status === "fulfilled" && Array.isArray(verifiedRes.value)) {
        setVerifiedPharmacies(verifiedRes.value);
      } else {
        setVerifiedPharmacies([]);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load pharmacies");
    } finally {
      setIsLoadingPharmacies(false);
    }
  }, []);

  // 2. Fetch Medicines
  const loadMedicines = useCallback(async () => {
    setIsLoadingMedicines(true);
    try {
      const res = await adminApi.getMedicines(page, pageSize, "medId", "desc");
      if (res && res.content) {
        setMedicines(res.content);
        setTotalPages(res.totalPages || 1);
        setTotalMedicines(res.totalElements || 0);
      } else if (Array.isArray(res)) {
        setMedicines(res);
        setTotalPages(1);
        setTotalMedicines(res.length);
      }
    } catch (err: any) {
      toast.error(err?.message || "Failed to load medicines from catalog");
    } finally {
      setIsLoadingMedicines(false);
    }
  }, [page, pageSize]);

  // Initial Load
  useEffect(() => {
    loadPharmacies();
    loadMedicines();
  }, [loadPharmacies, loadMedicines]);

  // Pharmacy Handlers
  const handleVerifyPharmacy = async (pharmacyId: number) => {
    setIsSubmittingAction(true);
    try {
      await adminApi.verifyPharmacy(pharmacyId);
      toast.success("Pharmacy verified and approved successfully");
      await loadPharmacies();
    } catch (err: any) {
      toast.error(err?.message || "Failed to verify pharmacy");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleOpenRejectModal = (pharmacy: PharmacyAdminResponse) => {
    setRejectModalPharmacy(pharmacy);
    setRejectionReason("Incomplete or unverified documentation");
  };

  const handleConfirmReject = async () => {
    if (!rejectModalPharmacy) return;
    setIsSubmittingAction(true);
    try {
      await adminApi.rejectPharmacy(
        rejectModalPharmacy.pharmacyId,
        rejectionReason.trim() || "Rejected by administrator review"
      );
      toast.success("Pharmacy registration rejected");
      setRejectModalPharmacy(null);
      await loadPharmacies();
    } catch (err: any) {
      toast.error(err?.message || "Failed to reject pharmacy");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  // Medicine Handlers
  const handleOpenAddMedicine = () => {
    setEditingMedicineId(null);
    setMedicineForm({
      name: "",
      genericName: "",
      manufacturer: "",
      strength: "",
      form: "Tablet",
      barcode: Math.floor(100000 + Math.random() * 900000),
      requiresPrescription: "No",
      search_keywords: [],
      category: "AnalgesicsAndAntipyretics",
      status: "ACTIVE",
    });
    setRawKeywords("");
    setIsMedicineModalOpen(true);
  };

  const handleOpenEditMedicine = (med: AdminMedicineResponse) => {
    setEditingMedicineId(med.medId);
    setMedicineForm({
      name: med.name || "",
      genericName: med.genericName || "",
      manufacturer: med.manufacturer || "",
      strength: med.strength || "",
      form: med.form || "Tablet",
      barcode: med.barcode || 0,
      requiresPrescription: med.requiresPrescription || "No",
      search_keywords: med.search_keywords || [],
      category: med.category || "AnalgesicsAndAntipyretics",
      status: med.status || "ACTIVE",
    });
    setRawKeywords((med.search_keywords || []).join(", "));
    setIsMedicineModalOpen(true);
  };

  const handleSaveMedicine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medicineForm.name.trim() || !medicineForm.genericName.trim()) {
      toast.error("Medicine brand name and generic name are required");
      return;
    }

    const keywordsArray = rawKeywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);

    const payload: AdminMedicineRequest = {
      ...medicineForm,
      name: medicineForm.name.trim(),
      genericName: medicineForm.genericName.trim(),
      manufacturer: medicineForm.manufacturer.trim(),
      strength: medicineForm.strength.trim(),
      form: medicineForm.form.trim(),
      search_keywords: keywordsArray,
    };

    setIsSubmittingAction(true);
    try {
      if (editingMedicineId) {
        await adminApi.updateMedicine(editingMedicineId, payload);
        toast.success("Medicine catalog entry updated successfully");
      } else {
        await adminApi.createMedicine(payload);
        toast.success("New medicine added to master catalog");
      }
      setIsMedicineModalOpen(false);
      await loadMedicines();
    } catch (err: any) {
      toast.error(err?.message || "Failed to save medicine");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleConfirmDeleteMedicine = async () => {
    if (!deleteMedicineTarget) return;
    setIsSubmittingAction(true);
    try {
      await adminApi.deleteMedicine(deleteMedicineTarget.medId);
      toast.success(`Medicine "${deleteMedicineTarget.name}" deleted from catalog`);
      setDeleteMedicineTarget(null);
      await loadMedicines();
    } catch (err: any) {
      toast.error(err?.message || "Failed to delete medicine");
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleLogout = () => {
    clearAuthSession();
    toast.info("Logged out of administrator session");
    navigate("/admin/login");
  };

  // Filtered pharmacies
  const activePharmacyList = pharmacyFilter === "pending" ? pendingPharmacies : verifiedPharmacies;
  const filteredPharmacies = activePharmacyList.filter((p) => {
    const q = pharmacySearch.toLowerCase();
    return (
      (p.name && p.name.toLowerCase().includes(q)) ||
      (p.city && p.city.toLowerCase().includes(q)) ||
      (p.licenseNumber && p.licenseNumber.toLowerCase().includes(q)) ||
      (p.contactPersonName && p.contactPersonName.toLowerCase().includes(q))
    );
  });

  // Filtered medicines
  const filteredMedicines = medicines.filter((m) => {
    const matchesSearch =
      medicineSearch === "" ||
      (m.name && m.name.toLowerCase().includes(medicineSearch.toLowerCase())) ||
      (m.genericName && m.genericName.toLowerCase().includes(medicineSearch.toLowerCase())) ||
      (m.manufacturer && m.manufacturer.toLowerCase().includes(medicineSearch.toLowerCase()));

    const matchesCategory =
      medicineCategory === "ALL" || m.category === medicineCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-card/90 backdrop-blur-md border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <BrandMark />
            <span className="hidden sm:inline-block w-px h-5 bg-border" />
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <Shield className="h-3.5 w-3.5" />
              Admin Control Center
            </div>
          </div>

          {/* User actions */}
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="text-xs text-muted-foreground hover:text-foreground hidden sm:block px-2.5 py-1.5 rounded-lg border border-border/60 hover:bg-muted/50 transition-colors"
            >
              Public Site
            </Link>
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-xs text-destructive hover:bg-destructive/10 px-3 py-1.5 rounded-lg border border-destructive/20 transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1 border-t border-border/40 overflow-x-auto">
          <button
            onClick={() => setActiveTab("overview")}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "overview"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Layers className="h-4 w-4" />
            Overview
          </button>
          <button
            onClick={() => setActiveTab("pharmacies")}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "pharmacies"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="h-4 w-4" />
            Pharmacy Verifications
            {pendingPharmacies.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-[10px] font-bold">
                {pendingPharmacies.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab("medicines")}
            className={`px-4 py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
              activeTab === "medicines"
                ? "border-emerald-600 text-emerald-600 dark:text-emerald-400"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <Pill className="h-4 w-4" />
            Medicine Catalog
            {totalMedicines > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                {totalMedicines}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Body */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 space-y-6">
        {/* TAB 1: OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header Banner */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border border-emerald-500/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                  System Administration Overview
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Manage state pharmacy licensing approvals and the master medicine dictionary.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    loadPharmacies();
                    loadMedicines();
                    toast.info("Refreshed administrator data");
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-card border border-border text-xs font-medium hover:bg-muted/60 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Sync Metrics
                </button>
                <button
                  onClick={() => setActiveTab("pharmacies")}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow transition-all cursor-pointer"
                >
                  Review Pending ({pendingPharmacies.length})
                </button>
              </div>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Pending Pharmacy Approvals
                  </span>
                  <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                    <Clock className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {pendingPharmacies.length}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Awaiting drug license review
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Verified Active Pharmacies
                  </span>
                  <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {verifiedPharmacies.length}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Approved state council vendors
                  </p>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-card border border-border shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-muted-foreground">
                    Master Medicine Catalog
                  </span>
                  <div className="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                    <Pill className="h-5 w-5" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl sm:text-3xl font-bold text-foreground">
                    {totalMedicines}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Recognized brand formulations
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Actions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Quick Pharmacy Approvals */}
              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="font-semibold text-foreground text-sm">
                      Urgent Verifications Required
                    </h2>
                  </div>
                  <button
                    onClick={() => setActiveTab("pharmacies")}
                    className="text-xs text-emerald-600 dark:text-emerald-400 font-medium hover:underline"
                  >
                    View All
                  </button>
                </div>

                {pendingPharmacies.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground rounded-xl bg-muted/30 border border-dashed border-border">
                    <CheckCircle2 className="h-8 w-8 text-emerald-500/50 mx-auto mb-2" />
                    All pending pharmacy registrations have been reviewed!
                  </div>
                ) : (
                  <div className="space-y-3">
                    {pendingPharmacies.slice(0, 3).map((pharmacy) => (
                      <div
                        key={pharmacy.pharmacyId}
                        className="p-3.5 rounded-xl border border-border bg-background/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <h3 className="text-xs font-bold text-foreground truncate">
                            {pharmacy.name}
                          </h3>
                          <p className="text-[11px] text-muted-foreground truncate">
                            DL: {pharmacy.licenseNumber} • {pharmacy.city || pharmacy.address}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleVerifyPharmacy(pharmacy.pharmacyId)}
                            disabled={isSubmittingAction}
                            className="p-1.5 rounded-lg bg-emerald-600/10 text-emerald-600 hover:bg-emerald-600 hover:text-white transition-colors cursor-pointer"
                            title="Approve"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleOpenRejectModal(pharmacy)}
                            disabled={isSubmittingAction}
                            className="p-1.5 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive hover:text-white transition-colors cursor-pointer"
                            title="Reject"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Master Catalog Quick Actions */}
              <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Pill className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    <h2 className="font-semibold text-foreground text-sm">
                      Master Medicine Catalog
                    </h2>
                  </div>
                  <button
                    onClick={handleOpenAddMedicine}
                    className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium shadow-sm transition-all cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Medicine
                  </button>
                </div>

                <p className="text-xs text-muted-foreground">
                  Maintain verified brand-name drugs, generic chemical formulations, dosages, and prescription prerequisites.
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button
                    onClick={() => {
                      setActiveTab("medicines");
                      setMedicineCategory("AnalgesicsAndAntipyretics");
                    }}
                    className="p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 text-left transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-foreground block">
                      Analgesics & Pain
                    </span>
                    <span className="text-[11px] text-muted-foreground">Paracetamol, Ibuprofen</span>
                  </button>
                  <button
                    onClick={() => {
                      setActiveTab("medicines");
                      setMedicineCategory("Antibiotics");
                    }}
                    className="p-3 rounded-xl border border-border bg-muted/20 hover:bg-muted/40 text-left transition-colors cursor-pointer"
                  >
                    <span className="text-xs font-semibold text-foreground block">
                      Antibiotics
                    </span>
                    <span className="text-[11px] text-muted-foreground">Amoxicillin, Azithromycin</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PHARMACY VERIFICATIONS */}
        {activeTab === "pharmacies" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Top Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {/* Sub-tab Switcher */}
              <div className="inline-flex rounded-xl bg-muted/40 p-1 border border-border">
                <button
                  onClick={() => setPharmacyFilter("pending")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    pharmacyFilter === "pending"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Pending Approvals ({pendingPharmacies.length})
                </button>
                <button
                  onClick={() => setPharmacyFilter("verified")}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                    pharmacyFilter === "verified"
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Verified Stores ({verifiedPharmacies.length})
                </button>
              </div>

              {/* Search input */}
              <div className="relative w-full sm:w-72">
                <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by name, city, license..."
                  value={pharmacySearch}
                  onChange={(e) => setPharmacySearch(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-1.5 rounded-xl border border-input bg-card text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                />
              </div>
            </div>

            {/* List / Cards */}
            {isLoadingPharmacies ? (
              <div className="p-12 text-center text-xs text-muted-foreground">
                <div className="h-6 w-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Querying pharmacy database...
              </div>
            ) : filteredPharmacies.length === 0 ? (
              <div className="p-12 text-center rounded-2xl border border-dashed border-border bg-card/40">
                <Building2 className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                <h3 className="text-sm font-semibold text-foreground">
                  No pharmacies match your filter
                </h3>
                <p className="text-xs text-muted-foreground mt-1">
                  {pharmacyFilter === "pending"
                    ? "There are no pending registrations requiring review."
                    : "No verified pharmacies registered yet."}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredPharmacies.map((pharmacy) => (
                  <div
                    key={pharmacy.pharmacyId}
                    className="p-5 rounded-2xl border border-border bg-card shadow-sm hover:border-border/80 transition-all flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      {/* Title & Badge */}
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-bold text-sm text-foreground">
                              {pharmacy.name}
                            </h3>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-muted text-muted-foreground">
                              {pharmacy.pharmacyType || "Retail"}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 shrink-0" />
                            {pharmacy.address || ""}, {pharmacy.city || ""}{" "}
                            {pharmacy.state ? `• ${pharmacy.state}` : ""}{" "}
                            {pharmacy.pincode ? `(${pharmacy.pincode})` : ""}
                          </p>
                        </div>

                        {pharmacyFilter === "pending" ? (
                          <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 shrink-0">
                            PENDING VERIFICATION
                          </span>
                        ) : (
                          <span className="px-2 py-1 rounded-md text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" /> VERIFIED
                          </span>
                        )}
                      </div>

                      {/* License & Contact Grid */}
                      <div className="grid grid-cols-2 gap-2 text-[11px] p-3 rounded-xl bg-muted/30 border border-border/40">
                        <div>
                          <span className="text-muted-foreground block text-[10px]">
                            Drug License Number:
                          </span>
                          <span className="font-mono font-semibold text-foreground">
                            {pharmacy.licenseNumber || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">
                            License Expiry:
                          </span>
                          <span className="font-semibold text-foreground">
                            {pharmacy.licenseExpiryDate || "Not Specified"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">
                            GSTIN:
                          </span>
                          <span className="font-mono text-foreground">
                            {pharmacy.gstin || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block text-[10px]">
                            Pharmacist Reg No:
                          </span>
                          <span className="font-mono text-foreground">
                            {pharmacy.pharmacistRegistrationNumber || "N/A"}
                          </span>
                        </div>
                        <div className="col-span-2 pt-1 border-t border-border/30 flex items-center justify-between text-muted-foreground">
                          <span className="flex items-center gap-1 truncate">
                            <User className="h-3 w-3" />
                            {pharmacy.contactPersonName || pharmacy.pharmacistName || "Store In-charge"}
                          </span>
                          <span className="flex items-center gap-1 truncate">
                            <Phone className="h-3 w-3" />
                            {pharmacy.phone || "No phone"}
                          </span>
                        </div>
                      </div>

                      {/* Document Link */}
                      {pharmacy.licenseDocumentUrl && (
                        <div className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-muted/20 border border-border/40">
                          <span className="text-muted-foreground text-[11px] flex items-center gap-1">
                            <FileText className="h-3.5 w-3.5" />
                            License Certificate
                          </span>
                          <button
                            type="button"
                            onClick={() => setInspectPharmacy(pharmacy)}
                            className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            Inspect Document
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {pharmacyFilter === "pending" && (
                      <div className="mt-4 pt-3 border-t border-border/50 flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleOpenRejectModal(pharmacy)}
                          disabled={isSubmittingAction}
                          className="px-3 py-1.5 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold transition-colors cursor-pointer"
                        >
                          Reject Registration
                        </button>
                        <button
                          onClick={() => handleVerifyPharmacy(pharmacy.pharmacyId)}
                          disabled={isSubmittingAction}
                          className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-all flex items-center gap-1.5 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve & Verify Store
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MEDICINE CATALOG */}
        {activeTab === "medicines" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 flex-1">
                {/* Search */}
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Search medicine, generic formula, brand..."
                    value={medicineSearch}
                    onChange={(e) => setMedicineSearch(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-input bg-card text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
                  />
                </div>

                {/* Category Dropdown */}
                <div className="relative">
                  <select
                    value={medicineCategory}
                    onChange={(e) => setMedicineCategory(e.target.value)}
                    className="px-3 py-2 rounded-xl border border-input bg-card text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
                  >
                    <option value="ALL">All Categories</option>
                    {MEDICINE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Add Medicine Button */}
              <button
                onClick={handleOpenAddMedicine}
                className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Add New Medicine
              </button>
            </div>

            {/* Medicines Table */}
            <div className="rounded-2xl border border-border bg-card shadow-sm overflow-hidden">
              {isLoadingMedicines ? (
                <div className="p-12 text-center text-xs text-muted-foreground">
                  <div className="h-6 w-6 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  Loading medicine master catalog...
                </div>
              ) : filteredMedicines.length === 0 ? (
                <div className="p-12 text-center">
                  <Pill className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
                  <h3 className="text-sm font-semibold text-foreground">
                    No medicines found
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    Try another search term or create a new medicine entry.
                  </p>
                  <button
                    onClick={handleOpenAddMedicine}
                    className="mt-4 px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Add First Medicine
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/40 border-b border-border text-muted-foreground uppercase text-[10px] tracking-wider">
                      <tr>
                        <th className="px-4 py-3 font-semibold">ID</th>
                        <th className="px-4 py-3 font-semibold">Brand / Generic</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Strength & Form</th>
                        <th className="px-4 py-3 font-semibold">Manufacturer</th>
                        <th className="px-4 py-3 font-semibold">Rx Req</th>
                        <th className="px-4 py-3 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {filteredMedicines.map((med) => (
                        <tr
                          key={med.medId}
                          className="hover:bg-muted/20 transition-colors"
                        >
                          <td className="px-4 py-3 font-mono font-medium text-muted-foreground">
                            #{med.medId}
                          </td>
                          <td className="px-4 py-3">
                            <span className="font-bold text-foreground block">
                              {med.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground block font-mono">
                              {med.genericName}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                              {med.category || "General"}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-foreground">
                            {med.strength || ""} {med.form ? `• ${med.form}` : ""}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {med.manufacturer || "N/A"}
                          </td>
                          <td className="px-4 py-3">
                            {med.requiresPrescription?.toLowerCase() === "yes" ? (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                Rx
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground">
                                OTC
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditMedicine(med)}
                                className="p-1.5 rounded-lg border border-border hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                title="Edit"
                              >
                                <Edit2 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => setDeleteMedicineTarget(med)}
                                className="p-1.5 rounded-lg border border-destructive/20 hover:bg-destructive/10 text-destructive transition-colors cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination controls */}
              <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground bg-muted/20">
                <span>
                  Showing {filteredMedicines.length} of {totalMedicines} total entries
                </span>
                <div className="flex items-center gap-2">
                  <button
                    disabled={page <= 0}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-semibold text-foreground">
                    Page {page + 1} of {totalPages || 1}
                  </span>
                  <button
                    disabled={page >= totalPages - 1}
                    onClick={() => setPage((p) => p + 1)}
                    className="p-1.5 rounded-lg border border-border bg-card hover:bg-muted disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* REJECT PHARMACY MODAL */}
      {rejectModalPharmacy && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-destructive">
              <div className="p-2 rounded-xl bg-destructive/10">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-foreground">
                  Reject Pharmacy Registration
                </h3>
                <p className="text-xs text-muted-foreground">
                  {rejectModalPharmacy.name}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Rejection Reason (Provided to Pharmacist)
              </label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Drug license expired, GSTIN mismatch, or document illegible."
                className="w-full px-3 py-2 rounded-xl border border-input bg-background text-xs focus:outline-none focus:ring-2 focus:ring-destructive/30"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setRejectModalPharmacy(null)}
                disabled={isSubmittingAction}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReject}
                disabled={isSubmittingAction}
                className="px-4 py-1.5 rounded-xl bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold shadow transition-all cursor-pointer"
              >
                {isSubmittingAction ? "Processing..." : "Confirm Rejection"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT MEDICINE MODAL */}
      {isMedicineModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600">
                  <Pill className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-foreground">
                    {editingMedicineId ? "Edit Catalog Medicine" : "Add New Catalog Medicine"}
                  </h3>
                  <p className="text-[11px] text-muted-foreground">
                    Direct entry into the central medicines database
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsMedicineModalOpen(false)}
                className="p-1 rounded-lg text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveMedicine} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Brand Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dolo 650"
                    value={medicineForm.name}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, name: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Generic / Chemical Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Paracetamol"
                    value={medicineForm.genericName}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, genericName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Category *
                  </label>
                  <select
                    value={medicineForm.category}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, category: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    {MEDICINE_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Manufacturer *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Micro Labs Ltd"
                    value={medicineForm.manufacturer}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, manufacturer: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Strength *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 650mg"
                    value={medicineForm.strength}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, strength: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Dosage Form *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Tablet, Syrup, etc."
                    value={medicineForm.form}
                    onChange={(e) =>
                      setMedicineForm({ ...medicineForm, form: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-foreground">
                    Prescription (Rx) *
                  </label>
                  <select
                    value={medicineForm.requiresPrescription}
                    onChange={(e) =>
                      setMedicineForm({
                        ...medicineForm,
                        requiresPrescription: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  >
                    <option value="No">No (OTC)</option>
                    <option value="Yes">Yes (Rx Required)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-foreground">
                  Search Keywords (comma-separated)
                </label>
                <input
                  type="text"
                  placeholder="fever, pain relief, headache"
                  value={rawKeywords}
                  onChange={(e) => setRawKeywords(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-input bg-background focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/50">
                <button
                  type="button"
                  onClick={() => setIsMedicineModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl border border-border font-semibold hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAction}
                  className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow transition-all cursor-pointer"
                >
                  {isSubmittingAction
                    ? "Saving to Database..."
                    : editingMedicineId
                    ? "Save Changes"
                    : "Add to Catalog"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MEDICINE CONFIRMATION MODAL */}
      {deleteMedicineTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 text-destructive">
              <div className="p-2 rounded-xl bg-destructive/10">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-foreground">
                  Delete Medicine Entry
                </h3>
                <p className="text-xs text-muted-foreground">
                  #{deleteMedicineTarget.medId} • {deleteMedicineTarget.name}
                </p>
              </div>
            </div>

            <p className="text-xs text-muted-foreground">
              Are you sure you want to permanently delete this medicine from the master dictionary? Note that medicines actively referenced in pharmacy inventory cannot be removed.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setDeleteMedicineTarget(null)}
                disabled={isSubmittingAction}
                className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteMedicine}
                disabled={isSubmittingAction}
                className="px-4 py-1.5 rounded-xl bg-destructive hover:bg-destructive/90 text-white text-xs font-semibold shadow transition-all cursor-pointer"
              >
                {isSubmittingAction ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INSPECT DOCUMENT MODAL */}
      {inspectPharmacy && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 my-8 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-border/50 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-foreground">
                    License Certificate Verification
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {inspectPharmacy.name} • {inspectPharmacy.city || "Official License Filing"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectPharmacy(null)}
                className="p-1.5 rounded-lg text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Document Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-muted/30 border border-border/40 text-xs">
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  Drug License No
                </span>
                <span className="font-mono font-bold text-foreground">
                  {inspectPharmacy.licenseNumber || "DL-PENDING"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  License Expiry Date
                </span>
                <span className="font-semibold text-foreground">
                  {inspectPharmacy.licenseExpiryDate || "2028-12-31"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  GSTIN
                </span>
                <span className="font-mono text-foreground">
                  {inspectPharmacy.gstin || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  Pharmacist Name
                </span>
                <span className="font-medium text-foreground">
                  {inspectPharmacy.pharmacistName || inspectPharmacy.contactPersonName || "Registered Pharmacist"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  Pharmacist Reg No
                </span>
                <span className="font-mono text-foreground">
                  {inspectPharmacy.pharmacistRegistrationNumber || "PHARM-REG-VERIFIED"}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground block text-[10px] uppercase font-bold">
                  State Authority
                </span>
                <span className="text-foreground">
                  {inspectPharmacy.state || "State Drugs Control"}
                </span>
              </div>
            </div>

            {/* Official Document Preview Frame */}
            <div className="rounded-xl border border-border bg-background overflow-hidden">
              <div className="bg-muted/50 px-4 py-2 border-b border-border flex items-center justify-between text-xs">
                <span className="font-mono text-[11px] text-muted-foreground flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-emerald-600" />
                  {inspectPharmacy.licenseDocumentUrl || "drug_licence_punjab.pdf"}
                </span>
                <a
                  href={
                    inspectPharmacy.licenseDocumentUrl?.startsWith("http")
                      ? inspectPharmacy.licenseDocumentUrl
                      : `/${inspectPharmacy.licenseDocumentUrl || "drug_licence_punjab.pdf"}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="text-emerald-600 dark:text-emerald-400 font-medium hover:underline text-[11px] flex items-center gap-1"
                >
                  Open Document File
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              
              {/* Embedded Document Frame */}
              <div className="h-64 sm:h-72 w-full bg-muted/10 flex items-center justify-center">
                <iframe
                  src={
                    inspectPharmacy.licenseDocumentUrl?.startsWith("http")
                      ? inspectPharmacy.licenseDocumentUrl
                      : `/${inspectPharmacy.licenseDocumentUrl || "drug_licence_punjab.pdf"}`
                  }
                  title="Drug License Certificate"
                  className="w-full h-full border-0"
                />
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <span className="text-xs text-muted-foreground">
                Document issued by State Drugs Control Authority
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectPharmacy(null)}
                  className="px-3.5 py-1.5 rounded-xl border border-border text-xs font-semibold hover:bg-muted cursor-pointer"
                >
                  Close
                </button>
                {pharmacyFilter === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const target = inspectPharmacy;
                        setInspectPharmacy(null);
                        handleOpenRejectModal(target);
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-destructive/30 text-destructive hover:bg-destructive/10 text-xs font-semibold cursor-pointer"
                    >
                      Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const pid = inspectPharmacy.pharmacyId;
                        setInspectPharmacy(null);
                        handleVerifyPharmacy(pid);
                      }}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve & Verify
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
