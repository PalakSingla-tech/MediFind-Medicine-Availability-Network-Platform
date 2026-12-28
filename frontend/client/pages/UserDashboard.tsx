import { useState, useEffect, useMemo, useRef, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Database,
  ExternalLink,
  Heart,
  Home,
  Layers,
  LocateFixed,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Moon,
  Navigation,
  Pill,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  User,
  UserCheck,
  X,
  Zap,
} from "lucide-react";
import UserSidebar, { type UserTab } from "@/components/user/UserSidebar";
import EmergencyRequestModal from "@/components/user/EmergencyRequestModal";
import UserLocationModal from "@/components/user/UserLocationModal";
import {
  getCurrentUser,
  setCurrentUser,
  getSavedUserLocation,
  saveUserLocation,
  reverseGeocodeCoords,
  getNormalizedUserProfile,
  type AppUser,
  type UserLocation,
} from "@/lib/user-auth";
import {
  calculateDistance,
  formatDistance,
  getCustomerReviews,
  getEmergencyRequests,
  getInventory,
  getRegisteredPharmacies,
  upsertRegisteredPharmacy,
  getCouncilForState,
  addCustomerReview,
  recordPharmacyInteraction,
  type CustomerReview,
  type EmergencyRequest,
  type InventoryItem,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { searchCentralMedicines, type CentralMedicine } from "@/lib/medicine-service";
import { userApi, pharmacyApi } from "@/lib/api";
import { toast } from "sonner";
import L from "leaflet";

export default function UserDashboard() {
  const navigate = useNavigate();
  const [currentUser, setLocalUser] = useState<AppUser | null>(null);
  const [activeTab, setActiveTab] = useState<UserTab>("overview");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Location State
  const [userLocation, setUserLocation] = useState<UserLocation>(() => {
    const saved = getSavedUserLocation();
    return (
      saved || {
        lat: 12.9352,
        lng: 77.6245,
        label: "Koramangala, Bengaluru",
        isGps: false,
      }
    );
  });
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [autocompleteSuggestions, setAutocompleteSuggestions] = useState<CentralMedicine[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [radiusKm, setRadiusKm] = useState(10);
  const [only24x7, setOnly24x7] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);

  // Emergency Modals State
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [emergencyPrefillMed, setEmergencyPrefillMed] = useState("");
  const [emergencyTargetPharmacyId, setEmergencyTargetPharmacyId] = useState<string | undefined>(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  // Reviews State
  const [reviewTargetPharmacyId, setReviewTargetPharmacyId] = useState<string>("default");
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>("");
  const [reviewSelectedTags, setReviewSelectedTags] = useState<string[]>([]);
  const [reviewSuccessMsg, setReviewSuccessMsg] = useState<string | null>(null);

  // Profile Entity State (Explicitly mapped to com.medifind.user_service.entity.UserProfile)
  const initialUser = getCurrentUser();
  const initialNorm = getNormalizedUserProfile(initialUser);

  const [profileFirstName, setProfileFirstName] = useState(initialNorm.firstName);
  const [profileLastName, setProfileLastName] = useState(initialNorm.lastName);
  const [profileEmail, setProfileEmail] = useState(initialNorm.email);
  const [profilePhone, setProfilePhone] = useState(initialNorm.phoneNumber);
  const [profileAddress, setProfileAddress] = useState(initialNorm.address);
  const [profileCity, setProfileCity] = useState(initialNorm.city);
  const [profileImage, setProfileImage] = useState(initialNorm.profileImage);
  const [profileAuthUserId, setProfileAuthUserId] = useState<number | undefined>(initialUser?.authUserId);
  const [profileId, setProfileId] = useState<number | undefined>(initialUser?.id);
  const [profileSavedMsg, setProfileSavedMsg] = useState(false);

  // Map & Selected Pharmacy References
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersMapRef = useRef<Map<string, L.Marker>>(new Map());
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);

  // Load User on Mount
  useEffect(() => {
    const user = getCurrentUser();
    if (!user) {
      navigate("/auth");
      return;
    }

    const norm = getNormalizedUserProfile(user);
    setLocalUser(user);
    setProfileFirstName(norm.firstName);
    setProfileLastName(norm.lastName);
    setProfileEmail(norm.email);
    setProfilePhone(norm.phoneNumber);
    setProfileAddress(norm.address);
    setProfileCity(norm.city);
    setProfileImage(norm.profileImage);
    if (user.authUserId) setProfileAuthUserId(user.authUserId);
    if (user.id) setProfileId(user.id);

    // Try fetching live profile from user-service via API Gateway
    userApi
      .getProfile()
      .then((liveProfile) => {
        if (liveProfile) {
          if (liveProfile.firstName) setProfileFirstName(liveProfile.firstName);
          if (liveProfile.lastName) setProfileLastName(liveProfile.lastName);
          if (liveProfile.phoneNumber) setProfilePhone(liveProfile.phoneNumber);
          if (liveProfile.address) setProfileAddress(liveProfile.address);
          if (liveProfile.city) setProfileCity(liveProfile.city);
          if (liveProfile.profileImage) setProfileImage(liveProfile.profileImage);
          if (liveProfile.authUserId) setProfileAuthUserId(liveProfile.authUserId);
          if (liveProfile.id) setProfileId(liveProfile.id);

          // Update active user state and storage to reflect live database record
          const activeFullName = `${liveProfile.firstName || ""} ${liveProfile.lastName || ""}`.trim();
          const activeLoc = liveProfile.locationLabel || (liveProfile.address ? `${liveProfile.address}${liveProfile.city ? `, ${liveProfile.city}` : ""}` : liveProfile.city || "Bengaluru");

          const merged: AppUser = {
            ...(getCurrentUser() || user),
            id: liveProfile.id,
            authUserId: liveProfile.authUserId,
            firstName: liveProfile.firstName || user.firstName,
            lastName: liveProfile.lastName || user.lastName,
            username: activeFullName || user.username || "User",
            phoneNumber: liveProfile.phoneNumber || user.phoneNumber,
            phone: liveProfile.phoneNumber || user.phone,
            address: liveProfile.address || user.address,
            city: liveProfile.city || user.city,
            location: activeLoc,
            profileImage: liveProfile.profileImage || user.profileImage || "",
          };
          setCurrentUser(merged);
          setLocalUser(merged);
        }
      })
      .catch((err) => {
        console.warn("userApi.getProfile fallback to local session:", err);
      });
  }, [navigate]);

  // First time location prompt & migration of old GPS strings
  useEffect(() => {
    const saved = getSavedUserLocation();
    if (!saved) {
      const timer = setTimeout(() => {
        setIsLocationModalOpen(true);
      }, 500);
      return () => clearTimeout(timer);
    } else if (saved.label.includes("Current GPS Location") || saved.label.includes("Current Device Location")) {
      reverseGeocodeCoords(saved.lat, saved.lng).then((exactLabel) => {
        const updated = { ...saved, label: exactLabel };
        setUserLocation(updated);
        saveUserLocation(updated);
      });
    }
  }, []);

  // Debounce search input and load autocomplete suggestions
  useEffect(() => {
    const t = setTimeout(async () => {
      setDebouncedQuery(searchQuery);
      if (searchQuery.trim().length >= 2) {
        try {
          const res = await searchCentralMedicines(searchQuery.trim(), { allowFallbackOnFailure: true });
          setAutocompleteSuggestions(res.slice(0, 5));
          setShowSuggestions(true);
        } catch {
          setAutocompleteSuggestions([]);
        }
      } else {
        setAutocompleteSuggestions([]);
        setShowSuggestions(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const handleLocationChange = (loc: UserLocation) => {
    setUserLocation(loc);
    saveUserLocation(loc);
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    navigate("/");
  };

  // Data fetching
  const [liveDbPharmacies, setLiveDbPharmacies] = useState<RegisteredPharmacy[]>([]);
  const [liveStockResults, setLiveStockResults] = useState<any[]>([]);

  // Load verified pharmacies from database via API Gateway
  useEffect(() => {
    let active = true;
    const fetchDbPharmacies = async () => {
      try {
        const [havingOne, havingTwo, nearby] = await Promise.all([
          pharmacyApi.getPharmaciesHavingMedicine(1).catch(() => []),
          pharmacyApi.getPharmaciesHavingMedicine(18).catch(() => []),
          pharmacyApi.getNearbyPharmacies(userLocation.lat, userLocation.lng, 50000, 1).catch(() => []),
        ]);

        const allRaw = [...(havingOne || []), ...(havingTwo || []), ...(nearby || [])];
        if (allRaw.length === 0) return;

        const seen = new Set<string>();
        const mapped: RegisteredPharmacy[] = [];

        allRaw.forEach((ph: any) => {
          const pid = String(ph.pharmacyId || ph.id);
          if (seen.has(pid)) return;
          seen.add(pid);

          const record: RegisteredPharmacy = {
            id: pid,
            name: ph.name || "Verified Pharmacy",
            pharmacyType: ph.pharmacyType || "Retail Pharmacy",
            drugLicenceNumber: ph.licenseNumber || "DL-REG-101",
            contactPersonName: ph.contactPersonName || "Pharmacist",
            phone: ph.phone || "",
            email: ph.email || "",
            shopAddress: ph.address || "",
            city: ph.city || "",
            state: ph.state || "",
            pincode: ph.pincode || "141001",
            latitude: Number(ph.latitude) || 30.9010,
            longitude: Number(ph.longitude) || 75.8573,
            location: ph.city ? `${ph.city}, ${ph.state || ""}` : (ph.address || "Local store"),
            stateCouncil: getCouncilForState(ph.state),
            registrationNumber: ph.licenseNumber || "DL-REG-101",
            status: "Active",
            isOpen24x7: true,
            createdAt: "2024-01-01",
            description: ph.description || "Licensed medical store.",
            averageRating: ph.averageRating || 0,
            totalRatings: ph.totalRatings || 0,
          };
          upsertRegisteredPharmacy(record);
          mapped.push(record);
        });

        if (active && mapped.length > 0) {
          setLiveDbPharmacies(mapped);
        }
      } catch (e) {
        console.warn("Could not fetch DB pharmacies in dashboard:", e);
      }
    };
    fetchDbPharmacies();
    return () => {
      active = false;
    };
  }, [userLocation.lat, userLocation.lng]);

  const pharmacies = useMemo(() => {
    const local = getRegisteredPharmacies();
    const liveIds = new Set(liveDbPharmacies.map((p) => p.id));
    const merged = [...liveDbPharmacies, ...local.filter((p) => !liveIds.has(p.id))];
    return merged;
  }, [refreshKey, liveDbPharmacies]);

  const allInventory = useMemo(() => getInventory(), []);
  const emergencyRequests = useMemo(() => getEmergencyRequests(), [refreshKey]);
  const customerReviews = useMemo(() => getCustomerReviews(), [refreshKey]);

  const pharmacyMap = useMemo(() => {
    const map = new Map<string, RegisteredPharmacy>();
    pharmacies.forEach((p) => map.set(String(p.id), p));
    return map;
  }, [pharmacies]);

  // Live stock queries against database when searching
  useEffect(() => {
    const q = debouncedQuery.trim();
    if (!q || q.length < 2) {
      setLiveStockResults([]);
      return;
    }

    let active = true;
    searchCentralMedicines(q, { allowFallbackOnFailure: true })
      .then(async (meds) => {
        if (!active || !Array.isArray(meds) || meds.length === 0) return;

        const results = await Promise.all(
          meds.slice(0, 5).map(async (rm) => {
            const [nearby, having] = await Promise.all([
              pharmacyApi
                .getNearbyPharmacies(userLocation.lat, userLocation.lng, radiusKm > 0 ? radiusKm : 50000, rm.id)
                .catch(() => []),
              pharmacyApi.getPharmaciesHavingMedicine(rm.id).catch(() => []),
            ]);
            return { rm, nearby: nearby || [], having: having || [] };
          })
        );

        if (!active) return;
        const liveItems: any[] = [];
        const seenKey = new Set<string>();

        results.forEach(({ rm, nearby, having }) => {
          nearby.forEach((p: any) => {
            const pid = String(p.pharmacyId || p.id);
            seenKey.add(`${rm.id}-${pid}`);
            const pLat = Number(p.latitude) || userLocation.lat;
            const pLng = Number(p.longitude) || userLocation.lng;
            const dist =
              typeof p.distance === "number"
                ? p.distance
                : calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);

            liveItems.push({
              id: `live-${rm.id}-${pid}`,
              medicineId: rm.id,
              pharmacyId: pid,
              name: rm.name,
              genericName: rm.genericName,
              category: rm.category,
              dosageForm: rm.dosageForm || "Tablet",
              manufacturer: rm.manufacturer,
              price: Number(p.price) || 50,
              stockQuantity: Number(p.quantity ?? p.quantityAvailable ?? 100),
              minThreshold: 10,
              status: (Number(p.quantity ?? p.quantityAvailable ?? 100) > 0 ? "In Stock" : "Out of Stock") as "In Stock" | "Out of Stock",
              lastUpdated: "Verified Live Stock",
              alternatives: [],
              pharmacy: {
                id: pid,
                name: p.name,
                address: p.address,
                city: p.city,
                state: p.state,
                phone: p.phone,
                latitude: pLat,
                longitude: pLng,
                isOpen24x7: true,
              },
              distance: dist,
            });
          });

          having.forEach((ph: any) => {
            const pid = String(ph.pharmacyId || ph.id);
            if (seenKey.has(`${rm.id}-${pid}`)) return;
            seenKey.add(`${rm.id}-${pid}`);
            const pLat = Number(ph.latitude) || 30.9010;
            const pLng = Number(ph.longitude) || 75.8573;
            const dist = calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);

            liveItems.push({
              id: `live-${rm.id}-${pid}`,
              medicineId: rm.id,
              pharmacyId: pid,
              name: rm.name,
              genericName: rm.genericName,
              category: rm.category,
              dosageForm: rm.dosageForm || "Tablet",
              manufacturer: rm.manufacturer,
              price: 50,
              stockQuantity: 100,
              minThreshold: 10,
              status: "In Stock" as const,
              lastUpdated: "Verified Live Stock",
              alternatives: [],
              pharmacy: {
                id: pid,
                name: ph.name,
                address: ph.address,
                city: ph.city,
                state: ph.state,
                phone: ph.phone,
                latitude: pLat,
                longitude: pLng,
                isOpen24x7: true,
              },
              distance: dist,
            });
          });
        });

        setLiveStockResults(liveItems);
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [debouncedQuery, userLocation.lat, userLocation.lng, radiusKm]);

  // Proximity-sorted Pharmacies
  const filteredPharmacies = useMemo(() => {
    const uLat = typeof userLocation?.lat === "number" && !isNaN(userLocation.lat) ? userLocation.lat : 12.9352;
    const uLng = typeof userLocation?.lng === "number" && !isNaN(userLocation.lng) ? userLocation.lng : 77.6245;

    return pharmacies
      .map((p, idx) => {
        const pLat =
          typeof p.latitude === "number" && !isNaN(p.latitude) && p.latitude !== 0
            ? p.latitude
            : 12.9352 + idx * 0.015;
        const pLng =
          typeof p.longitude === "number" && !isNaN(p.longitude) && p.longitude !== 0
            ? p.longitude
            : 77.6245 + idx * 0.015;
        const distance = calculateDistance(uLat, uLng, pLat, pLng);
        return { ...p, latitude: pLat, longitude: pLng, distance };
      })
      .filter((p) => {
        if (radiusKm > 0 && p.distance > radiusKm) return false;
        if (only24x7 && !p.isOpen24x7) return false;
        return true;
      })
      .sort((a, b) => a.distance - b.distance);
  }, [pharmacies, userLocation, radiusKm, only24x7]);

  // Proximity-sorted Medicine Matches
  const searchResults = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return [];

    let items = [...liveStockResults];
    const liveKeys = new Set(items.map((i) => `${i.name.toLowerCase()}-${i.pharmacyId}`));

    const localMatches = allInventory.filter((item) => {
      return (
        (item.name.toLowerCase().includes(q) ||
          item.genericName.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          item.alternatives?.some((a) => a.name.toLowerCase().includes(q))) &&
        !liveKeys.has(`${item.name.toLowerCase()}-${item.pharmacyId}`)
      );
    });

    const augmented = localMatches.map((item) => {
      const pharmacy = pharmacyMap.get(item.pharmacyId) || pharmacies[0];
      const pLat = typeof pharmacy?.latitude === "number" && !isNaN(pharmacy.latitude) ? pharmacy.latitude : 12.9352;
      const pLng = typeof pharmacy?.longitude === "number" && !isNaN(pharmacy.longitude) ? pharmacy.longitude : 77.6245;
      const distance = calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);
      return { ...item, pharmacy, distance };
    });

    items = [...items, ...augmented];

    return items
      .filter((item) => {
        if (radiusKm > 0 && item.distance > radiusKm) return false;
        if (only24x7 && !item.pharmacy?.isOpen24x7) return false;
        if (onlyInStock && item.status === "Out of Stock") return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status === "In Stock" && b.status !== "In Stock") return -1;
        if (b.status === "In Stock" && a.status !== "In Stock") return 1;
        return a.distance - b.distance;
      });
  }, [debouncedQuery, liveStockResults, allInventory, pharmacyMap, pharmacies, userLocation, radiusKm, only24x7, onlyInStock]);

  // Map of stock status per pharmacy for the currently searched medicine
  const pharmacyStockForSearch = useMemo(() => {
    const stockMap = new Map<string, { status: "In Stock" | "Low Stock" | "Out of Stock"; price: number; name: string }>();
    if (!debouncedQuery) return stockMap;

    searchResults.forEach((item) => {
      if (item.pharmacy?.id && !stockMap.has(String(item.pharmacy.id))) {
        stockMap.set(String(item.pharmacy.id), {
          status: item.status,
          price: item.price,
          name: item.name,
        });
      }
    });
    return stockMap;
  }, [searchResults, debouncedQuery]);

  // Leaflet Map Initialization & Dynamic Marker Updates
  useEffect(() => {
    if (activeTab !== "search" || !mapContainerRef.current) return;

    const uLat = typeof userLocation?.lat === "number" && !isNaN(userLocation.lat) ? userLocation.lat : 12.9352;
    const uLng = typeof userLocation?.lng === "number" && !isNaN(userLocation.lng) ? userLocation.lng : 77.6245;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: [uLat, uLng],
        zoom: 13,
        zoomControl: true,
      });

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      mapInstanceRef.current = map;
    } else {
      mapInstanceRef.current.setView([uLat, uLng]);
    }

    const map = mapInstanceRef.current;

    // Clear old markers
    markersMapRef.current.forEach((marker) => marker.remove());
    markersMapRef.current.clear();

    // User pin
    const userMarkerIcon = L.divIcon({
      className: "user-location-marker",
      html: `<div style="background-color: #2563EB; border: 3px solid white; border-radius: 50%; width: 22px; height: 22px; box-shadow: 0 4px 15px rgba(37,99,235,0.6);"></div>`,
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });

    const userMarker = L.marker([uLat, uLng], { icon: userMarkerIcon })
      .bindPopup(`<strong>Your Location</strong><br/>${userLocation.label || "Bengaluru"}`)
      .addTo(map);

    const validMarkers: L.Marker[] = [userMarker];

    filteredPharmacies.forEach((p) => {
      const pLat = typeof p.latitude === "number" && !isNaN(p.latitude) ? p.latitude : null;
      const pLng = typeof p.longitude === "number" && !isNaN(p.longitude) ? p.longitude : null;
      if (pLat === null || pLng === null) return;

      // DYNAMIC COLOR BASED ON MEDICINE SEARCH
      const stockInfo = pharmacyStockForSearch.get(p.id);
      let pinColor = p.isOpen24x7 ? "#115E59" : "#10231F"; // default
      let badgeHtml = "";

      if (debouncedQuery) {
        if (stockInfo) {
          if (stockInfo.status === "In Stock") {
            pinColor = "#16A34A"; // Vivid Green
            badgeHtml = `<span style="background: #DCFCE7; color: #166534; font-size: 9px; font-weight: bold; padding: 1px 5px; border-radius: 4px;">₹${stockInfo.price.toFixed(0)} • In Stock</span>`;
          } else if (stockInfo.status === "Low Stock") {
            pinColor = "#D97706"; // Amber
            badgeHtml = `<span style="background: #FEF3C7; color: #92400E; font-size: 9px; font-weight: bold; padding: 1px 5px; border-radius: 4px;">Low Stock</span>`;
          } else {
            pinColor = "#DC2626"; // Red
            badgeHtml = `<span style="background: #FEE2E2; color: #991B1B; font-size: 9px; font-weight: bold; padding: 1px 5px; border-radius: 4px;">Out of Stock</span>`;
          }
        } else {
          pinColor = "#9CA3AF"; // Gray/No record
        }
      }

      const markerHtml = `
        <div style="background-color: ${pinColor}; color: white; border: 2.5px solid white; border-radius: 50%; width: 34px; height: 34px; display: flex; align-items: center; justify-content: center; box-shadow: 0 6px 20px rgba(0,0,0,0.3); cursor: pointer; transition: transform 0.2s;">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 10.193 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/></svg>
        </div>
      `;

      const icon = L.divIcon({
        className: "custom-pharmacy-pin",
        html: markerHtml,
        iconSize: [34, 34],
        iconAnchor: [17, 34],
      });

      const popupContent = `
        <div style="font-family: inherit; min-width: 170px;">
          <strong style="font-size: 13px; color: #10231F;">${p.name}</strong><br/>
          <span style="font-size: 11px; color: #666;">${p.shopAddress}</span>
          ${badgeHtml ? `<div style="margin-top: 4px;">${badgeHtml}</div>` : ""}
          <div style="margin-top: 6px; display: flex; align-items: center; justify-content: space-between;">
            <span style="color: #115E59; font-size: 11px; font-weight: bold;">
              ${p.isOpen24x7 ? "🌙 24x7 Open" : "Open Today"}
            </span>
            <span style="font-size: 10px; font-weight: 800; background: #eee; padding: 2px 6px; border-radius: 4px;">
              ${formatDistance(p.distance)}
            </span>
          </div>
        </div>
      `;

      const marker = L.marker([pLat, pLng], { icon })
        .bindPopup(popupContent)
        .addTo(map);

      marker.on("click", () => {
        setSelectedPharmacyId(p.id);
        const cardElem = document.getElementById(`pharmacy-card-${p.id}`);
        if (cardElem) {
          cardElem.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });

      markersMapRef.current.set(p.id, marker);
      validMarkers.push(marker);
    });

    if (validMarkers.length > 1) {
      const group = L.featureGroup(validMarkers);
      map.fitBounds(group.getBounds().pad(0.15));
    }

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 200);

    return () => clearTimeout(resizeTimer);
  }, [activeTab, filteredPharmacies, userLocation, debouncedQuery, pharmacyStockForSearch]);

  const handleCardClick = (pharmacyId: string, lat?: number, lng?: number) => {
    setSelectedPharmacyId(pharmacyId);
    if (mapInstanceRef.current && typeof lat === "number" && typeof lng === "number") {
      mapInstanceRef.current.flyTo([lat, lng], 15, { duration: 1.2 });
      const marker = markersMapRef.current.get(pharmacyId);
      if (marker) marker.openPopup();
    }
  };

  // Submit Pharmacy Review
  const handleSubmitReview = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;

    const fullComment = `${reviewComment} [Tags: ${reviewSelectedTags.join(", ")}]`;

    // Local storage persistence
    addCustomerReview({
      pharmacyId: reviewTargetPharmacyId,
      customerName: currentUser?.username || "Verified Patient",
      rating: reviewRating,
      comment: fullComment,
    });

    // Gateway dispatch to user-service / pharmacy-service
    const pId = parseInt(reviewTargetPharmacyId, 10) || 1;
    userApi
      .ratePharmacy(pId, {
        rating: reviewRating,
        comment: fullComment,
      })
      .catch((err) => {
        console.warn("Gateway pharmacy rating fallback:", err);
      });

    setReviewComment("");
    setReviewSuccessMsg("Thank you! Your verified rating has been published.");
    setRefreshKey((k) => k + 1);
    setTimeout(() => setReviewSuccessMsg(null), 4000);
  };

  // Save Profile (Mapped 1:1 to user-service UserProfile entity)
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();

    if (!profileFirstName.trim()) {
      toast.error("First Name is required to save your profile.");
      return;
    }

    const fullName = `${profileFirstName.trim()} ${profileLastName.trim()}`.trim();
    const fullLocation = profileAddress.trim()
      ? `${profileAddress.trim()}${profileCity.trim() ? `, ${profileCity.trim()}` : ""}`
      : profileCity.trim() || userLocation.label;

    const profilePayload = {
      firstName: profileFirstName.trim(),
      lastName: profileLastName.trim(),
      phoneNumber: profilePhone.trim(),
      address: profileAddress.trim(),
      city: profileCity.trim(),
      profileImage: profileImage.trim(),
      latitude: userLocation.lat,
      longitude: userLocation.lng,
      locationLabel: fullLocation,
    };

    try {
      // First try updating existing profile in user_db
      try {
        await userApi.updateProfile(profilePayload);
      } catch {
        // If profile doesn't exist yet, create it in user_db
        await userApi.createProfile(profilePayload);
      }

      // Re-fetch live profile from user-service database to ensure consistency
      const live = await userApi.getProfile().catch(() => null);

      const updated: AppUser = {
        id: live?.id || profileId,
        authUserId: live?.authUserId || profileAuthUserId,
        firstName: profileFirstName.trim(),
        lastName: profileLastName.trim(),
        username: fullName || profileEmail.split("@")[0] || currentUser?.username || "User",
        email: profileEmail.trim(),
        phoneNumber: profilePhone.trim(),
        phone: profilePhone.trim(),
        address: profileAddress.trim(),
        city: profileCity.trim(),
        location: fullLocation,
        profileImage: profileImage.trim(),
      };

      setCurrentUser(updated);
      setLocalUser(updated);
      setProfileSavedMsg(true);
      toast.success("Profile saved successfully!");
      setTimeout(() => setProfileSavedMsg(false), 4000);
    } catch (err: any) {
      console.error("Profile save error:", err);
      toast.error(err?.message || "Could not save profile. Please try again.");
    }
  };

  const handleAutofillLocationFromDevice = () => {
    if (!userLocation?.label) return;
    const parts = userLocation.label.split(",");
    if (parts.length >= 2) {
      setProfileAddress(parts[0].trim());
      setProfileCity(parts.slice(1).join(",").trim());
    } else {
      setProfileAddress(userLocation.label);
      setProfileCity("Bengaluru");
    }
  };

  // User Profile Photo Upload
  const avatarFileInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert("Please select an image smaller than 5MB");
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      if (dataUrl) {
        setProfileImage(dataUrl);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTriggerUpload = () => {
    avatarFileInputRef.current?.click();
  };

  const handleRemovePhoto = () => {
    setProfileImage("");
    if (avatarFileInputRef.current) {
      avatarFileInputRef.current.value = "";
    }
  };

  // Proper Full Name formatting
  const profileFullName = useMemo(() => {
    const f = profileFirstName.trim();
    const l = profileLastName.trim();
    if (!f && !l) return "Verified Patient";
    if (!l) return f;
    if (!f) return l;
    if (f.toLowerCase().includes(l.toLowerCase())) return f;
    return `${f} ${l}`;
  }, [profileFirstName, profileLastName]);

  // Quick pick medicines
  const popularPicks = ["Dolo 650", "Augmentin 625", "Azithral 500", "Humalog", "Asthalin", "Pan 40"];
  const reviewTagsList = [
    "Fast response",
    "Stock was ready",
    "Courteous pharmacist",
    "Fair pricing",
    "24x7 available",
    "Genuine medicines",
  ];

  // Time-based greeting
  const hour = new Date().getHours();
  const timeGreeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="flex min-h-screen bg-cream text-ink font-sans">
      {/* 1. LEFT SIDEBAR */}
      <UserSidebar
        currentTab={activeTab}
        onSelectTab={setActiveTab}
        currentUser={currentUser}
        userLocation={userLocation}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
        onOpenEmergencyModal={() => {
          setEmergencyPrefillMed("");
          setEmergencyTargetPharmacyId(undefined);
          setIsEmergencyModalOpen(true);
        }}
        activeEmergencyCount={emergencyRequests.filter((r) => r.status === "Pending" || r.status === "Accepted").length}
        onSignOut={handleSignOut}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* 2. MAIN CONTENT AREA */}
      <div className="flex flex-1 flex-col overflow-x-hidden">
        {/* Top Mobile Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-ink/10 bg-cream/90 px-4 backdrop-blur-md lg:hidden">
          <button
            type="button"
            onClick={() => setIsMobileSidebarOpen(true)}
            className="rounded-lg p-2 text-ink hover:bg-ink/5"
          >
            <Menu className="h-6 w-6" />
          </button>
          <span className="font-display font-extrabold text-brand">MediFind Patient</span>
          <button
            type="button"
            onClick={() => {
              setEmergencyPrefillMed("");
              setEmergencyTargetPharmacyId(undefined);
              setIsEmergencyModalOpen(true);
            }}
            className="rounded-full bg-red-600 px-3 py-1 text-xs font-extrabold text-white"
          >
            SOS
          </button>
        </header>

        {/* VIEW 1: DASHBOARD OVERVIEW */}
        {activeTab === "overview" && (
          <div className="mx-auto w-full max-w-[1240px] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
            {/* Greeting Header */}
            <div className="rounded-[28px] border border-ink/10 bg-white p-6 shadow-xs sm:p-8">
              <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime text-ink font-bold text-xs">
                      ✓
                    </span>
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                      Local Emergency Healthcare Network
                    </span>
                  </div>
                  <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                    {timeGreeting}, {currentUser?.firstName || currentUser?.username || "Patient"}
                  </h1>
                  <p className="mt-1 text-xs font-semibold text-ink/60 sm:text-sm">
                    Verified network is actively monitoring shelf stock and 24x7 readiness near{" "}
                    <strong className="text-ink">{userLocation.label}</strong>.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setActiveTab("search")}
                    className="inline-flex items-center gap-2 rounded-full bg-brand px-4 py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-brand/90"
                  >
                    <Search className="h-3.5 w-3.5 text-lime" />
                    Find Medicine
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmergencyPrefillMed("");
                      setEmergencyTargetPharmacyId(undefined);
                      setIsEmergencyModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-red-700"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Emergency SOS
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Meaningful Stats Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand/10 text-brand">
                  <Compass className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-2xl font-extrabold text-ink">
                  {filteredPharmacies.length}
                </p>
                <p className="text-xs font-semibold text-ink/55">Stores within {radiusKm} km</p>
              </div>

              <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-800">
                  <Moon className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-2xl font-extrabold text-ink">
                  {filteredPharmacies.filter((p) => p.isOpen24x7).length}
                </p>
                <p className="text-xs font-semibold text-ink/55">Open 24x7 Tonight</p>
              </div>

              <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
                  <Clock className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-2xl font-extrabold text-ink">
                  {emergencyRequests.filter((r) => r.status === "Pending" || r.status === "Accepted").length}
                </p>
                <p className="text-xs font-semibold text-ink/55">Active SOS Broadcasts</p>
              </div>

              <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-100 text-blue-800">
                  <Zap className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-2xl font-extrabold text-ink">~4 mins</p>
                <p className="text-xs font-semibold text-ink/55">Avg Response Time</p>
              </div>
            </div>

            {/* Active Emergency Alert Banner (if any requests active) */}
            {emergencyRequests.some((r) => r.status === "Pending" || r.status === "Accepted") && (
              <div className="rounded-[24px] border border-amber-300 bg-amber-50 p-5 text-amber-900 shadow-sm">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-200 text-amber-900 shrink-0">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <h4 className="font-display text-sm font-extrabold">
                        Active Emergency Request in Progress
                      </h4>
                      <p className="text-xs text-amber-800">
                        {emergencyRequests[0].medicineNeeded} ({emergencyRequests[0].urgency} Urgency) • Status:{" "}
                        <strong>{emergencyRequests[0].status}</strong>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("emergency")}
                    className="rounded-full bg-amber-900 px-4 py-2 text-xs font-extrabold text-cream shadow-sm hover:bg-black"
                  >
                    View Status Tracker &rarr;
                  </button>
                </div>
              </div>
            )}

            {/* Quick 24x7 Pharmacies Near You */}
            <div className="rounded-[28px] border border-ink/10 bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between border-b border-ink/5 pb-4">
                <div>
                  <h3 className="font-display text-lg font-extrabold text-ink">
                    Nearest 24x7 Open Pharmacies
                  </h3>
                  <p className="text-xs font-semibold text-ink/50">
                    Open right now for night-time & emergency walk-ins
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setOnly24x7(true);
                    setActiveTab("search");
                  }}
                  className="font-mono text-xs font-bold uppercase text-brand hover:underline"
                >
                  View All on Map &rarr;
                </button>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                {filteredPharmacies
                  .filter((p) => p.isOpen24x7)
                  .slice(0, 4)
                  .map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-[18px] border border-ink/10 bg-cream/30 p-4 transition-all hover:border-brand/30"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-display text-sm font-extrabold text-ink">{p.name}</h4>
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-mono text-[9px] font-extrabold text-emerald-800">
                            24x7
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-ink/50 truncate max-w-[240px]">{p.shopAddress}</p>
                        <span className="mt-1 inline-block font-mono text-[11px] font-bold text-brand">
                          📍 {formatDistance(p.distance)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-ink/10 text-brand shadow-xs hover:bg-brand hover:text-cream"
                            title="Call Pharmacy"
                          >
                            <Phone className="h-3.5 w-3.5" />
                          </a>
                        )}
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-white border border-ink/10 text-ink shadow-xs hover:bg-ink hover:text-cream"
                          title="Get Directions"
                        >
                          <Compass className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 2: MEDICINE SEARCH + DYNAMIC REACTIVE MAP */}
        {activeTab === "search" && (
          <div className="flex-1 flex flex-col p-4 sm:p-6 lg:p-8 space-y-4 animate-in fade-in duration-200">
            {/* Search and Filters Strip */}
            <div className="rounded-[24px] border border-ink/10 bg-white p-4 shadow-xs">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                {/* Autocomplete Input */}
                <div className="relative flex-1 max-w-[650px]">
                  <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => {
                      if (autocompleteSuggestions.length > 0) setShowSuggestions(true);
                    }}
                    placeholder="Search medicine name, active salt (e.g. Dolo 650, Augmentin, Insulin)..."
                    className="w-full rounded-[16px] border border-ink/15 bg-white py-3 pl-11 pr-10 text-xs font-bold text-ink shadow-xs outline-none placeholder:text-ink/35 focus:border-brand focus:ring-2 focus:ring-brand/10 sm:text-sm"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setShowSuggestions(false);
                      }}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-ink/40 hover:text-ink"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}

                  {/* Autocomplete Suggestions Dropdown */}
                  {showSuggestions && autocompleteSuggestions.length > 0 && (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-[18px] border border-ink/15 bg-white p-1.5 shadow-xl">
                      <p className="px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-ink/40">
                        Suggested Medicines:
                      </p>
                      {autocompleteSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setSearchQuery(item.name);
                            setShowSuggestions(false);
                          }}
                          className="flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-xs transition-colors hover:bg-cream"
                        >
                          <div>
                            <p className="font-extrabold text-ink">{item.name}</p>
                            <p className="text-[10px] text-ink/50">Active Salt: {item.genericName}</p>
                          </div>
                          <span className="rounded-md bg-ink/5 px-2 py-0.5 font-mono text-[9px] text-ink/60">
                            {item.dosageForm}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Filter Controls */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {/* Radius chips */}
                  <div className="flex items-center gap-1 rounded-full border border-ink/10 bg-white p-1 text-[11px] font-extrabold text-ink/70">
                    <span className="px-2 font-semibold text-ink/40">Radius:</span>
                    {[
                      { km: 3, label: "3 km" },
                      { km: 5, label: "5 km" },
                      { km: 10, label: "10 km" },
                      { km: 0, label: "All" },
                    ].map((item) => (
                      <button
                        key={item.km}
                        type="button"
                        onClick={() => setRadiusKm(item.km)}
                        className={`rounded-full px-2.5 py-0.5 transition-colors ${
                          radiusKm === item.km ? "bg-ink text-cream" : "hover:text-ink"
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setOnly24x7(!only24x7)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                      only24x7
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-ink/10 bg-white text-ink/60 hover:text-ink"
                    }`}
                  >
                    🌙 24x7 Open
                  </button>

                  <button
                    type="button"
                    onClick={() => setOnlyInStock(!onlyInStock)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition-colors ${
                      onlyInStock
                        ? "border-brand bg-brand/10 text-brand"
                        : "border-ink/10 bg-white text-ink/60 hover:text-ink"
                    }`}
                  >
                    ✓ In Stock Only
                  </button>
                </div>
              </div>

              {/* Quick Picks when idle */}
              {!searchQuery && (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-ink/60">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/40">
                    Popular Medicines:
                  </span>
                  {popularPicks.map((pick) => (
                    <button
                      key={pick}
                      type="button"
                      onClick={() => setSearchQuery(pick)}
                      className="rounded-full border border-ink/10 bg-white px-2.5 py-0.5 text-[11px] font-bold text-ink/75 hover:border-brand/40 hover:text-brand"
                    >
                      {pick}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Split Screen: List on Left (5 cols) + Reactive Map on Right (7 cols) */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 flex-1">
              {/* Left Column: Cards */}
              <div className="space-y-3 lg:col-span-5 max-h-[calc(100vh-230px)] overflow-y-auto pr-1">
                <div className="px-1 text-xs font-semibold text-ink/60">
                  {debouncedQuery
                    ? `Showing ${searchResults.length} medicine results`
                    : `Showing ${filteredPharmacies.length} nearby verified pharmacies`}
                </div>

                {debouncedQuery ? (
                  searchResults.length === 0 ? (
                    <div className="rounded-[22px] border border-ink/10 bg-white p-8 text-center">
                      <Pill className="mx-auto h-10 w-10 text-ink/30" />
                      <h4 className="mt-3 font-display text-base font-extrabold text-ink">
                        No store has "{debouncedQuery}" in this radius
                      </h4>
                      <p className="mt-1 text-xs text-ink/50">
                        Try expanding the radius or dispatch an emergency shelf broadcast to local pharmacists.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setEmergencyPrefillMed(debouncedQuery);
                          setIsEmergencyModalOpen(true);
                        }}
                        className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-700"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Raise Urgent Request for "{debouncedQuery}"
                      </button>
                    </div>
                  ) : (
                    searchResults.map((item) => {
                      const pharmacy = item.pharmacy;
                      const isSelected = selectedPharmacyId === pharmacy?.id;
                      const isInStock = item.status === "In Stock";
                      const isLowStock = item.status === "Low Stock";

                      return (
                        <div
                          key={`${item.id}-${pharmacy?.id}`}
                          id={`pharmacy-card-${pharmacy?.id}`}
                          onClick={() => handleCardClick(pharmacy?.id || "", pharmacy?.latitude, pharmacy?.longitude)}
                          className={`cursor-pointer rounded-[22px] border p-4 transition-all ${
                            isSelected
                              ? "border-brand bg-brand/[0.03] shadow-md ring-2 ring-brand/20"
                              : "border-ink/10 bg-white hover:border-brand/40 hover:shadow-xs"
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2 border-b border-ink/5 pb-2.5">
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-ink">{pharmacy?.name}</span>
                                {pharmacy?.isOpen24x7 && (
                                  <span className="rounded-full bg-emerald-100 px-2 py-0.2 text-[9px] font-extrabold text-emerald-800">
                                    24x7
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-ink/50 truncate max-w-[230px]">
                                {pharmacy?.shopAddress}
                              </p>
                            </div>
                            <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                              {formatDistance(item.distance)}
                            </span>
                          </div>

                          <div className="mt-2.5">
                            <div className="flex items-baseline justify-between">
                              <h4 className="font-display text-base font-extrabold text-ink">{item.name}</h4>
                              <span className="font-display text-base font-extrabold text-ink">
                                ₹{item.price.toFixed(2)}
                              </span>
                            </div>
                            <p className="text-[11px] font-semibold text-ink/60">
                              Salt: <strong className="text-ink/85">{item.genericName}</strong>
                            </p>
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            {isInStock ? (
                              <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                                🟢 In Stock ({item.stockQuantity} units)
                              </span>
                            ) : isLowStock ? (
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                                🟡 Low Stock ({item.stockQuantity} left)
                              </span>
                            ) : (
                              <span className="rounded-md bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
                                🔴 Out of Stock
                              </span>
                            )}

                            {item.alternatives && item.alternatives.length > 0 && (
                              <span className="rounded-md border border-ink/10 bg-cream/70 px-2 py-0.5 text-[10px] font-bold text-ink/70">
                                Alt: {item.alternatives[0].name}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex items-center justify-between border-t border-ink/5 pt-2.5 text-xs">
                            <div className="flex items-center gap-2">
                              {pharmacy?.id && (
                                <Link
                                  to={`/pharmacy/${pharmacy.id}`}
                                  state={{ from: "/dashboard" }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    recordPharmacyInteraction(pharmacy.id, "view");
                                  }}
                                  className="inline-flex items-center gap-1 rounded-[10px] bg-ink px-2.5 py-1 text-[11px] font-extrabold text-cream hover:bg-ink/80 transition-colors"
                                >
                                  View Store &rarr;
                                </Link>
                              )}
                              {pharmacy?.phone && (
                                <a
                                  href={`tel:${pharmacy.phone}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 rounded-[10px] border border-ink/10 bg-white px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink/5"
                                >
                                  <Phone className="h-3 w-3 text-brand" /> Call
                                </a>
                              )}
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${pharmacy?.latitude},${pharmacy?.longitude}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-[10px] border border-ink/10 bg-white px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink/5"
                              >
                                <Compass className="h-3 w-3 text-brand" /> Route
                              </a>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEmergencyPrefillMed(item.name);
                                setEmergencyTargetPharmacyId(pharmacy?.id);
                                setIsEmergencyModalOpen(true);
                              }}
                              className="rounded-[10px] bg-red-50 border border-red-200 px-2.5 py-1 text-[11px] font-extrabold text-red-700 hover:bg-red-100"
                            >
                              Urgent Request &rarr;
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )
                ) : (
                  filteredPharmacies.map((pharmacy) => {
                    const isSelected = selectedPharmacyId === pharmacy.id;
                    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;

                    return (
                      <div
                        key={pharmacy.id}
                        id={`pharmacy-card-${pharmacy.id}`}
                        onClick={() => handleCardClick(pharmacy.id, pharmacy.latitude, pharmacy.longitude)}
                        className={`cursor-pointer rounded-[22px] border p-4 transition-all ${
                          isSelected
                            ? "border-brand bg-brand/[0.03] shadow-md ring-2 ring-brand/20"
                            : "border-ink/10 bg-white hover:border-brand/40 hover:shadow-xs"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-display text-base font-extrabold text-ink">{pharmacy.name}</h4>
                              {pharmacy.isOpen24x7 && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-extrabold text-emerald-800">
                                  24x7 Open
                                </span>
                              )}
                            </div>
                            <p className="mt-0.5 text-xs font-semibold text-ink/55 line-clamp-1">
                              {pharmacy.shopAddress}
                            </p>
                          </div>
                          <span className="rounded-full bg-cream px-2.5 py-0.5 font-mono text-xs font-bold text-ink">
                            {formatDistance(pharmacy.distance)}
                          </span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[10px] font-bold text-ink/60">
                          <span className="rounded-md bg-cream px-2 py-0.5">Verified Partner</span>
                          <span className="rounded-md bg-cream px-2 py-0.5">Instant Shelf Check</span>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-ink/5 pt-2.5 text-xs">
                          <div className="flex items-center gap-2">
                            <Link
                              to={`/pharmacy/${pharmacy.id}`}
                              state={{ from: "/dashboard" }}
                              onClick={(e) => {
                                e.stopPropagation();
                                recordPharmacyInteraction(pharmacy.id, "view");
                              }}
                              className="inline-flex items-center gap-1 rounded-[10px] bg-ink px-2.5 py-1 text-[11px] font-extrabold text-cream hover:bg-ink/80 transition-colors"
                            >
                              View Store &rarr;
                            </Link>
                            {pharmacy.phone && (
                              <a
                                href={`tel:${pharmacy.phone}`}
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 rounded-[10px] border border-ink/10 bg-white px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink/5"
                              >
                                <Phone className="h-3 w-3 text-brand" /> Call
                              </a>
                            )}
                            <a
                              href={googleMapsUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-[10px] border border-ink/10 bg-white px-2.5 py-1 text-[11px] font-bold text-ink hover:bg-ink/5"
                            >
                              <Compass className="h-3 w-3 text-brand" /> Route
                            </a>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReviewTargetPharmacyId(pharmacy.id);
                              setActiveTab("reviews");
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-amber-800 hover:underline"
                          >
                            <Star className="h-3 w-3 text-amber-500 fill-amber-400" /> Rate Store
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Right Column: Reactive Leaflet Map */}
              <div className="lg:col-span-7">
                <div className="relative isolate z-0 h-[560px] lg:h-[calc(100vh-230px)] sticky top-[80px] overflow-hidden rounded-[26px] border border-ink/10 bg-white shadow-sm">
                  <div ref={mapContainerRef} className="h-full w-full" />

                  {/* Dynamic Map Legend Overlay */}
                  <div className="absolute bottom-4 left-4 z-10 rounded-[16px] border border-white/80 bg-white/95 p-3 shadow-md backdrop-blur-md hidden sm:block">
                    <p className="font-mono text-[9px] font-bold uppercase tracking-wider text-ink/40">
                      {debouncedQuery ? `Live Stock for "${debouncedQuery}"` : "Pharmacy Status"}
                    </p>
                    <div className="mt-1.5 space-y-1 text-[11px] font-bold text-ink/80">
                      {debouncedQuery ? (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-green-600" />
                            <span>In Stock at Store</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                            <span>Low Stock</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
                            <span>Out of Stock</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-emerald-700" />
                            <span>24x7 Open Pharmacy</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="h-2.5 w-2.5 rounded-full bg-[#10231F]" />
                            <span>Standard Hours</span>
                          </div>
                        </>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
                        <span>Your Location</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: EMERGENCY REQUESTS & ACCEPTANCE TRACKER */}
        {activeTab === "emergency" && (
          <div className="mx-auto w-full max-w-[1040px] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
            {/* Header with Broadcast Action */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
              <div>
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-100 text-red-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                  </span>
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-red-600">
                    Live Priority Dispatch
                  </span>
                </div>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">
                  Emergency Requests & Acceptance Tracker
                </h2>
                <p className="mt-0.5 text-xs text-ink/60">
                  Track which local pharmacy accepted your broadcast and confirmed medicine availability on the shelf.
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  setEmergencyPrefillMed("");
                  setEmergencyTargetPharmacyId(undefined);
                  setIsEmergencyModalOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-red-700 shrink-0"
              >
                + New Emergency Broadcast
              </button>
            </div>

            {/* Requests List */}
            {emergencyRequests.length === 0 ? (
              <div className="rounded-[24px] border border-ink/10 bg-white p-10 text-center">
                <Clock className="mx-auto h-12 w-12 text-ink/30" />
                <h3 className="mt-3 font-display text-lg font-extrabold text-ink">No Emergency Requests</h3>
                <p className="mt-1 text-xs text-ink/50 max-w-[360px] mx-auto">
                  When you raise an emergency request, local pharmacies are alerted in real time to verify shelf stock.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEmergencyPrefillMed("");
                    setIsEmergencyModalOpen(true);
                  }}
                  className="mt-4 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-700"
                >
                  Raise Emergency SOS
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {emergencyRequests.map((req) => {
                  const assignedPharmacy = pharmacyMap.get(req.pharmacyId);
                  const isPending = req.status === "Pending";
                  const isAccepted = req.status === "Accepted";
                  const isFulfilled = req.status === "Fulfilled";

                  return (
                    <div
                      key={req.id}
                      className="rounded-[24px] border border-ink/10 bg-white p-6 shadow-xs transition-all hover:border-brand/20"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/5 pb-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold uppercase text-ink/40">
                              ID: {req.id}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                                req.urgency === "Critical"
                                  ? "bg-red-100 text-red-800"
                                  : req.urgency === "Urgent"
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-blue-100 text-blue-800"
                              }`}
                            >
                              {req.urgency} Urgency
                            </span>
                          </div>
                          <h4 className="mt-1 font-display text-xl font-extrabold text-ink">
                            {req.medicineNeeded} ({req.quantity} quantity)
                          </h4>
                          <p className="text-xs font-semibold text-ink/50">Dosage: {req.dosage}</p>
                        </div>

                        <div className="text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-extrabold uppercase tracking-wider ${
                              isFulfilled
                                ? "bg-emerald-100 text-emerald-800"
                                : isAccepted
                                ? "bg-blue-100 text-blue-800"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            <span className="h-1.5 w-1.5 rounded-full bg-current animate-pulse" />
                            {req.status}
                          </span>
                          <p className="mt-1 text-[11px] font-semibold text-ink/40">
                            Requested at: {req.requestedAt}
                          </p>
                        </div>
                      </div>

                      {/* 3-Step Visual Tracker */}
                      <div className="my-5 grid grid-cols-3 gap-2 text-center text-[11px] font-extrabold">
                        <div className="rounded-[12px] bg-emerald-50 p-2.5 text-emerald-800">
                          <span className="block text-emerald-600">✓ Step 1</span>
                          Broadcast Sent
                        </div>
                        <div
                          className={`rounded-[12px] p-2.5 ${
                            isAccepted || isFulfilled
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-cream text-ink/40"
                          }`}
                        >
                          <span className="block">
                            {isAccepted || isFulfilled ? "✓" : "•"} Step 2
                          </span>
                          Accepted & Verified
                        </div>
                        <div
                          className={`rounded-[12px] p-2.5 ${
                            isFulfilled ? "bg-emerald-50 text-emerald-800" : "bg-cream text-ink/40"
                          }`}
                        >
                          <span className="block">{isFulfilled ? "✓" : "•"} Step 3</span>
                          Fulfilled & Picked Up
                        </div>
                      </div>

                      {/* Acceptance Banner & Contact */}
                      <div className="flex flex-col justify-between gap-3 rounded-[18px] bg-cream/50 p-4 sm:flex-row sm:items-center">
                        <div>
                          <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink/40">
                            Responding Pharmacy Status:
                          </p>
                          <p className="mt-0.5 text-sm font-extrabold text-ink">
                            {isAccepted || isFulfilled
                              ? `✓ Accepted by ${assignedPharmacy?.name || "Local Partner Store"}`
                              : "⚡ Awaiting pharmacist confirmation across local network"}
                          </p>
                          <p className="text-xs text-ink/60">
                            {assignedPharmacy?.shopAddress || "Nearest open stores notified"}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {assignedPharmacy?.phone && (
                            <a
                              href={`tel:${assignedPharmacy.phone}`}
                              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-extrabold text-cream shadow-sm hover:bg-ink/90"
                            >
                              <Phone className="h-3.5 w-3.5 text-lime" />
                              Call Pharmacist
                            </a>
                          )}

                          {assignedPharmacy && (
                            <button
                              type="button"
                              onClick={() => {
                                setReviewTargetPharmacyId(assignedPharmacy.id);
                                setActiveTab("reviews");
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-white px-3.5 py-2 text-xs font-bold text-ink hover:bg-ink/5"
                            >
                              <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                              Rate Store
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 4: RATE & REVIEW PHARMACIES */}
        {activeTab === "reviews" && (
          <div className="mx-auto w-full max-w-[1040px] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
            <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-amber-500 fill-amber-400" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                  Community Feedback
                </span>
              </div>
              <h2 className="mt-1 font-display text-2xl font-extrabold text-ink">Rate & Review Pharmacies</h2>
              <p className="mt-0.5 text-xs text-ink/60">
                Help other patients in your neighborhood by rating pharmacy stock accuracy, speed, and night service.
              </p>

              {reviewSuccessMsg && (
                <div className="mt-4 flex items-center gap-2 rounded-[14px] bg-emerald-50 p-3 text-xs font-extrabold text-emerald-800 border border-emerald-200">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {reviewSuccessMsg}
                </div>
              )}

              {/* Review Submission Form */}
              <form onSubmit={handleSubmitReview} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-ink">Select Pharmacy *</label>
                  <select
                    value={reviewTargetPharmacyId}
                    onChange={(e) => setReviewTargetPharmacyId(e.target.value)}
                    className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none focus:border-brand"
                  >
                    {pharmacies.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.location} {p.isOpen24x7 ? "(24x7)" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Star Rating */}
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-ink">Your Rating *</label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="rounded-lg p-1 text-2xl transition-transform hover:scale-110"
                      >
                        <Star
                          className={`h-7 w-7 ${
                            star <= reviewRating
                              ? "text-amber-500 fill-amber-400"
                              : "text-ink/20"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 font-mono text-xs font-extrabold text-ink">
                      {reviewRating} of 5 Stars
                    </span>
                  </div>
                </div>

                {/* Quick Tags */}
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold text-ink">
                    What stood out? (Optional tags)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {reviewTagsList.map((tag) => {
                      const isSelected = reviewSelectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            if (isSelected) {
                              setReviewSelectedTags(reviewSelectedTags.filter((t) => t !== tag));
                            } else {
                              setReviewSelectedTags([...reviewSelectedTags, tag]);
                            }
                          }}
                          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
                            isSelected
                              ? "bg-brand text-cream"
                              : "border border-ink/10 bg-white text-ink/70 hover:bg-ink/5"
                          }`}
                        >
                          {isSelected ? `✓ ${tag}` : `+ ${tag}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Comment */}
                <div>
                  <label className="mb-1 block text-xs font-extrabold text-ink">Review Comment *</label>
                  <textarea
                    required
                    rows={3}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your experience (e.g. Pharmacist had insulin in stock at midnight, fast billing)..."
                    className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none placeholder:text-ink/30 focus:border-brand"
                  />
                </div>

                <button
                  type="submit"
                  className="rounded-full bg-brand px-5 py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-brand/90"
                >
                  Publish Verified Rating &rarr;
                </button>
              </form>
            </div>

            {/* Existing Customer Reviews */}
            <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
              <h3 className="font-display text-lg font-extrabold text-ink">Recent Patient Reviews</h3>
              <p className="text-xs text-ink/50">Verified ratings for local pharmacies</p>

              <div className="mt-4 space-y-3">
                {customerReviews.slice(0, 6).map((rev) => {
                  const pharmacy = pharmacyMap.get(rev.pharmacyId);
                  return (
                    <div key={rev.id} className="rounded-[18px] border border-ink/5 bg-cream/30 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-extrabold text-xs text-ink">{rev.customerName}</span>
                          <span className="ml-2 text-[10px] text-ink/40">for {pharmacy?.name || "Pharmacy"}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-3 w-3 ${
                                i < rev.rating ? "text-amber-500 fill-amber-400" : "text-ink/15"
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-xs text-ink/75">{rev.comment}</p>
                      {rev.pharmacistReply && (
                        <div className="mt-2 rounded-[10px] bg-white p-2.5 text-[11px] text-ink/70 border-l-2 border-brand">
                          <strong className="text-brand">Pharmacist response:</strong> {rev.pharmacistReply}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 5: USER PROFILE & SETTINGS */}
        {activeTab === "profile" && (
          <div className="mx-auto w-full max-w-[840px] p-5 sm:p-8 space-y-6 animate-in fade-in duration-200">
            {/* Header Hero Card */}
            <div className="relative overflow-hidden rounded-[28px] border border-ink/10 bg-white p-6 sm:p-8 shadow-xs">
              <input
                ref={avatarFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleAvatarFileChange}
              />

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  {/* Clickable Avatar with Camera Overlay */}
                  <div
                    onClick={handleTriggerUpload}
                    className="relative group cursor-pointer"
                    title="Click to choose a new profile photo"
                  >
                    {profileImage ? (
                      <img
                        src={profileImage}
                        alt={profileFullName}
                        className="h-20 w-20 rounded-full object-cover border-2 border-brand/20 shadow-md ring-4 ring-cream transition group-hover:opacity-85"
                      />
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-lime border-2 border-ink/10 font-display text-2xl font-black text-ink shadow-md ring-4 ring-cream transition group-hover:scale-105">
                        {(profileFirstName || "P").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-brand text-cream shadow-sm transition group-hover:bg-brand/90 group-hover:scale-110">
                      <Camera className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
                        {profileFullName}
                      </h2>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 border border-emerald-200">
                        <ShieldCheck className="h-3 w-3" />
                        Verified Patient
                      </span>
                    </div>

                    <p className="mt-1 text-xs font-semibold text-ink/60">{profileEmail}</p>
                    <p className="mt-0.5 text-xs text-ink/50">
                      Primary Location: <strong className="text-ink/80">{profileCity || "Bengaluru"}</strong>
                    </p>
                  </div>
                </div>

                {/* Photo Upload & Remove Controls */}
                <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-start sm:justify-end border-t sm:border-t-0 pt-3 sm:pt-0 border-ink/10">
                  <button
                    type="button"
                    onClick={handleTriggerUpload}
                    className="inline-flex items-center gap-2 rounded-full bg-cream border border-ink/15 px-4 py-2 text-xs font-extrabold text-ink shadow-xs transition hover:bg-white hover:border-brand/40"
                  >
                    <Upload className="h-3.5 w-3.5 text-brand" />
                    Choose Photo
                  </button>

                  {profileImage && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50/50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100/70"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-ink/5 text-[11px] text-ink/40">
                <span>Click photo or "Choose Photo" to upload an image from your device (JPG, PNG, or WEBP up to 5MB).</span>
              </div>
            </div>

            {/* Profile Saved Alert Feedback */}
            {profileSavedMsg && (
              <div className="flex items-center gap-3 rounded-[20px] bg-emerald-50 p-4 text-xs font-extrabold text-emerald-800 border border-emerald-200 shadow-xs animate-in slide-in-from-top-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <div className="flex-1">
                  <p className="font-extrabold">Profile updated successfully!</p>
                  <p className="font-semibold text-emerald-700/80 text-[11px]">
                    Your address and contact number are active for prescription deliveries and emergency dispatch.
                  </p>
                </div>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {/* Section 1: Personal Details */}
              <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <User className="h-4 w-4 text-brand" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                    Personal Details
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-ink">Personal Information</h3>
                <p className="text-xs text-ink/60">
                  Your legal name as it appears on official prescriptions and medical documents.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      First Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Palak"
                      value={profileFirstName}
                      onChange={(e) => setProfileFirstName(e.target.value)}
                      className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      Last Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Singla"
                      value={profileLastName}
                      onChange={(e) => setProfileLastName(e.target.value)}
                      className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Contact & Communication */}
              <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
                <div className="flex items-center gap-2 mb-1">
                  <PhoneCall className="h-4 w-4 text-brand" />
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                    Contact & Communication
                  </span>
                </div>
                <h3 className="font-display text-lg font-extrabold text-ink">Contact Details</h3>
                <p className="text-xs text-ink/60">
                  Used by pharmacists for order confirmations and rapid courier communication during emergencies.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      Phone Number <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-ink/40" />
                      <input
                        type="tel"
                        required
                        placeholder="+91 98450 12345"
                        value={profilePhone}
                        onChange={(e) => setProfilePhone(e.target.value)}
                        className="w-full rounded-[14px] border border-ink/15 bg-white py-3 pl-10 pr-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-ink/40" />
                      <input
                        type="email"
                        required
                        value={profileEmail}
                        onChange={(e) => setProfileEmail(e.target.value)}
                        className="w-full rounded-[14px] border border-ink/15 bg-white py-3 pl-10 pr-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Delivery Address & City */}
              <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-brand" />
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-brand">
                      Delivery Location
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleAutofillLocationFromDevice}
                    className="inline-flex items-center gap-1.5 rounded-full border border-brand/20 bg-brand/5 px-3 py-1 text-[11px] font-extrabold text-brand hover:bg-brand/10 transition"
                  >
                    <LocateFixed className="h-3 w-3" />
                    Use Current Map Location
                  </button>
                </div>

                <h3 className="font-display text-lg font-extrabold text-ink">Residential Address</h3>
                <p className="text-xs text-ink/60">
                  Your default doorstep delivery location for medicine orders and urgent courier dispatches.
                </p>

                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      Street Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. 14th Main, 4th Block, Koramangala"
                      value={profileAddress}
                      onChange={(e) => setProfileAddress(e.target.value)}
                      className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-extrabold text-ink">
                      City <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Bengaluru"
                      value={profileCity}
                      onChange={(e) => setProfileCity(e.target.value)}
                      className="w-full rounded-[14px] border border-ink/15 bg-white p-3 text-xs font-bold text-ink outline-none transition focus:border-brand focus:ring-1 focus:ring-brand"
                    />
                  </div>
                </div>
              </div>

              {/* Form Action Controls */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-ink/10 pt-4">
                <button
                  type="submit"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-brand px-7 py-3 text-xs font-black text-cream shadow-md transition hover:bg-brand/90 hover:scale-[1.01] active:scale-[0.99]"
                >
                  <Save className="h-4 w-4" />
                  Save Changes
                </button>

                <button
                  type="button"
                  onClick={handleSignOut}
                  className="text-xs font-extrabold text-red-600 hover:text-red-700 hover:underline transition"
                >
                  Log Out of MediFind
                </button>
              </div>
            </form>

            {/* Emergency Helplines Widget */}
            <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-brand" />
                <h3 className="font-display text-base font-extrabold text-ink">Verified Emergency Numbers</h3>
              </div>
              <p className="mt-0.5 text-xs text-ink/50">
                National medical response helplines active 24 hours a day
              </p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
                <div className="rounded-[16px] bg-cream/70 p-3.5 border border-ink/5">
                  <p className="font-bold text-ink">National Emergency</p>
                  <a href="tel:112" className="mt-1 block font-mono font-extrabold text-brand text-base hover:underline">
                    112
                  </a>
                  <span className="text-[10px] text-ink/50">All-in-one Police, Fire & Medical</span>
                </div>
                <div className="rounded-[16px] bg-cream/70 p-3.5 border border-ink/5">
                  <p className="font-bold text-ink">Ambulance Service</p>
                  <a href="tel:108" className="mt-1 block font-mono font-extrabold text-brand text-base hover:underline">
                    108
                  </a>
                  <span className="text-[10px] text-ink/50">Direct Emergency Medical Response</span>
                </div>
                <div className="rounded-[16px] bg-cream/70 p-3.5 border border-ink/5">
                  <p className="font-bold text-ink">Poison Helpline</p>
                  <a href="tel:1800116117" className="mt-1 block font-mono font-extrabold text-brand text-base hover:underline">
                    1800-116-117
                  </a>
                  <span className="text-[10px] text-ink/50">Toxicological & Drug Overdose Emergency</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      {/* 1. Location Selector Modal */}
      <UserLocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentLocation={userLocation}
        onSelectLocation={handleLocationChange}
        isMandatoryPrompt={!getSavedUserLocation()}
      />

      {/* 2. Emergency Request Modal (No prescription upload) */}
      <EmergencyRequestModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        prefilledMedicineName={emergencyPrefillMed}
        preselectedPharmacyId={emergencyTargetPharmacyId}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
          setActiveTab("emergency");
        }}
      />
    </div>
  );
}
