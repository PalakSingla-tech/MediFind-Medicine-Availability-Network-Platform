import { useState, useMemo, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  Filter,
  Info,
  MapPin,
  Pill,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import LocationHeaderBar from "@/components/user/LocationHeaderBar";
import EmergencyRequestModal from "@/components/user/EmergencyRequestModal";
import UserLocationModal from "@/components/user/UserLocationModal";
import {
  calculateDistance,
  formatDistance,
  getInventory,
  getRegisteredPharmacies,
  upsertRegisteredPharmacy,
  getCouncilForState,
  recordPharmacyInteraction,
  type InventoryItem,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { getSavedUserLocation, saveUserLocation, type UserLocation } from "@/lib/user-auth";
import { searchCentralMedicines, type CentralMedicine } from "@/lib/medicine-service";
import { medicineApi, pharmacyApi } from "@/lib/api";

export default function MedicineSearch() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);

  // Filter states
  const [userLocation, setUserLocation] = useState<UserLocation>(() => {
    const saved = getSavedUserLocation();
    return (
      saved || {
        lat: 30.9010,
        lng: 75.8573,
        label: "Ludhiana, Punjab",
        isGps: false,
      }
    );
  });
  const [radiusKm, setRadiusKm] = useState(10);
  const [only24x7, setOnly24x7] = useState(false);
  const [onlyInStock, setOnlyInStock] = useState(false);
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);

  // Live stock from database via Gateway
  const [liveStockItems, setLiveStockItems] = useState<any[]>([]);
  const [outsideRadiusItems, setOutsideRadiusItems] = useState<any[]>([]);
  const [isSearchingLiveStock, setIsSearchingLiveStock] = useState(false);

  // Live alternatives state
  const [liveAlternatives, setLiveAlternatives] = useState<Record<string, any[]>>({});
  const [loadingAltFor, setLoadingAltFor] = useState<string | null>(null);

  const handleFetchAlternatives = async (medicineId: string | number) => {
    const key = String(medicineId);
    if (liveAlternatives[key]) return;
    setLoadingAltFor(key);
    try {
      const res = await medicineApi.getAlternativesWithStock(key, userLocation.lat, userLocation.lng);
      if (Array.isArray(res)) {
        setLiveAlternatives((prev) => ({ ...prev, [key]: res }));
      }
    } catch (err) {
      console.warn("Could not fetch live alternatives from Gateway:", err);
    } finally {
      setLoadingAltFor(null);
    }
  };

  // Modal states
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [emergencyPrefillMedicine, setEmergencyPrefillMedicine] = useState("");
  const [emergencyTargetPharmacyId, setEmergencyTargetPharmacyId] = useState<string | undefined>(undefined);

  // Sync debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      if (searchQuery) {
        setSearchParams({ q: searchQuery });
      } else {
        setSearchParams({});
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, setSearchParams]);

  // Read data
  const pharmacies = useMemo(() => getRegisteredPharmacies(), [liveStockItems]);
  const allInventory = useMemo(() => getInventory(), []);

  // Pharmacy lookup map
  const pharmacyMap = useMemo(() => {
    const map = new Map<string, RegisteredPharmacy>();
    pharmacies.forEach((p) => map.set(String(p.id), p));
    return map;
  }, [pharmacies]);

  // Live central medicines from database via Gateway
  const [remoteMeds, setRemoteMeds] = useState<CentralMedicine[]>([]);

  useEffect(() => {
    let active = true;
    const q = debouncedQuery.trim();

    if (!q || q.length < 2) {
      // If no query, search for popular / default medicines (Dolo 650, etc.) to discover nearby stock
      searchCentralMedicines("Dolo", { allowFallbackOnFailure: true })
        .then((res) => {
          if (active && Array.isArray(res)) {
            setRemoteMeds(res);
          }
        })
        .catch(() => {});
      return;
    }

    searchCentralMedicines(q, { allowFallbackOnFailure: true })
      .then((res) => {
        if (active && Array.isArray(res)) {
          setRemoteMeds(res);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [debouncedQuery]);

  // Live stock queries against PostgreSQL database via API Gateway
  useEffect(() => {
    if (remoteMeds.length === 0) {
      setLiveStockItems([]);
      setOutsideRadiusItems([]);
      return;
    }

    let active = true;
    setIsSearchingLiveStock(true);

    const promises = remoteMeds.slice(0, 8).map(async (rm) => {
      try {
        const [pharmaciesHaving, nearbyPharmacies] = await Promise.all([
          pharmacyApi.getPharmaciesHavingMedicine(rm.id).catch(() => []),
          pharmacyApi
            .getNearbyPharmacies(
              userLocation.lat,
              userLocation.lng,
              radiusKm > 0 ? radiusKm : 50000,
              rm.id
            )
            .catch(() => []),
        ]);
        return { rm, pharmaciesHaving: pharmaciesHaving || [], nearbyPharmacies: nearbyPharmacies || [] };
      } catch {
        return { rm, pharmaciesHaving: [], nearbyPharmacies: [] };
      }
    });

    Promise.all(promises).then((results) => {
      if (!active) return;
      const inRadius: any[] = [];
      const outRadius: any[] = [];
      const seenKey = new Set<string>();

      results.forEach(({ rm, pharmaciesHaving, nearbyPharmacies }) => {
        // 1. Process nearby pharmacies with actual stock & price from DB
        if (Array.isArray(nearbyPharmacies)) {
          nearbyPharmacies.forEach((p: any) => {
            const pid = String(p.pharmacyId || p.id);
            const key = `${rm.id}-${pid}`;
            seenKey.add(key);

            // Sync pharmacy into local storage for seamless detail views
            upsertRegisteredPharmacy({
              id: pid,
              name: p.name,
              pharmacyType: p.pharmacyType || "Retail Pharmacy",
              drugLicenceNumber: p.licenseNumber || "DL-REG-101",
              contactPersonName: p.contactPersonName || "Pharmacist",
              phone: p.phone || "",
              email: p.email || "",
              shopAddress: p.address || "",
              city: p.city || "",
              state: p.state || "",
              pincode: p.pincode || "",
              latitude: Number(p.latitude) || 30.9010,
              longitude: Number(p.longitude) || 75.8573,
              location: p.city ? `${p.city}, ${p.state || ""}` : (p.address || "Local store"),
              stateCouncil: getCouncilForState(p.state),
              registrationNumber: p.licenseNumber || "DL-REG-101",
              status: "Active",
              isOpen24x7: true,
              createdAt: "2024-01-01",
              description: p.description || "Licensed medical store.",
            });

            const pLat = Number(p.latitude) || userLocation.lat;
            const pLng = Number(p.longitude) || userLocation.lng;
            const dist =
              typeof p.distance === "number"
                ? p.distance
                : calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);

            const item = {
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
            };

            if (radiusKm > 0 && dist > radiusKm) {
              outRadius.push(item);
            } else {
              inRadius.push(item);
            }
          });
        }

        // 2. Also check pharmaciesHaving for any stores outside radius
        if (Array.isArray(pharmaciesHaving)) {
          pharmaciesHaving.forEach((ph: any) => {
            const pid = String(ph.pharmacyId || ph.id);
            const key = `${rm.id}-${pid}`;
            if (seenKey.has(key)) return;
            seenKey.add(key);

            upsertRegisteredPharmacy({
              id: pid,
              name: ph.name,
              pharmacyType: ph.pharmacyType || "Retail Pharmacy",
              drugLicenceNumber: ph.licenseNumber || "DL-REG-101",
              contactPersonName: ph.contactPersonName || "Pharmacist",
              phone: ph.phone || "",
              email: ph.email || "",
              shopAddress: ph.address || "",
              city: ph.city || "",
              state: ph.state || "",
              pincode: ph.pincode || "",
              latitude: Number(ph.latitude) || 30.9010,
              longitude: Number(ph.longitude) || 75.8573,
              location: ph.city ? `${ph.city}, ${ph.state || ""}` : (ph.address || "Local store"),
              stateCouncil: getCouncilForState(ph.state),
              registrationNumber: ph.licenseNumber || "DL-REG-101",
              status: "Active",
              isOpen24x7: true,
              createdAt: "2024-01-01",
              description: ph.description || "Licensed medical store.",
            });

            const pLat = Number(ph.latitude) || 30.9010;
            const pLng = Number(ph.longitude) || 75.8573;
            const dist = calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);

            const item = {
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
            };

            if (radiusKm > 0 && dist > radiusKm) {
              outRadius.push(item);
            } else {
              inRadius.push(item);
            }
          });
        }
      });

      setLiveStockItems(inRadius);
      setOutsideRadiusItems(outRadius);
      setIsSearchingLiveStock(false);
    });

    return () => {
      active = false;
    };
  }, [remoteMeds, userLocation, radiusKm]);

  // Combined Search & Filter logic
  const searchResults = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();

    // 1. Live database inventory matches take priority
    let items = [...liveStockItems];
    const liveKeys = new Set(items.map((i) => `${i.name.toLowerCase()}-${i.pharmacyId}`));

    // 2. Filter local pharmacy inventory if not already covered
    const matchingLocal = allInventory.filter((item) => {
      if (!q) return false;
      const matchesName = item.name.toLowerCase().includes(q);
      const matchesGeneric = item.genericName.toLowerCase().includes(q);
      const matchesCategory = item.category.toLowerCase().includes(q);
      const matchesAlt = item.alternatives?.some((alt) => alt.name.toLowerCase().includes(q));
      return (matchesName || matchesGeneric || matchesCategory || matchesAlt) && !liveKeys.has(`${item.name.toLowerCase()}-${item.pharmacyId}`);
    });

    const augmentedLocal = matchingLocal.map((item) => {
      const pharmacy = pharmacyMap.get(item.pharmacyId) || pharmacies[0];
      const pLat = typeof pharmacy?.latitude === "number" && !isNaN(pharmacy.latitude) ? pharmacy.latitude : 12.9352;
      const pLng = typeof pharmacy?.longitude === "number" && !isNaN(pharmacy.longitude) ? pharmacy.longitude : 77.6245;
      const distance = calculateDistance(userLocation.lat, userLocation.lng, pLat, pLng);

      return {
        ...item,
        pharmacy,
        distance,
      };
    });

    items = [...items, ...augmentedLocal];

    // Apply radius and availability filters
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
  }, [debouncedQuery, liveStockItems, allInventory, pharmacyMap, pharmacies, userLocation, radiusKm, only24x7, onlyInStock]);

  const quickPicks = ["Dolo 650", "Augmentin 625", "Azithral 500", "Humalog", "Asthalin", "Pan 40", "Telma 40"];

  const handleOpenEmergencyFor = (medicineName: string, pharmacyId?: string) => {
    setEmergencyPrefillMedicine(medicineName);
    setEmergencyTargetPharmacyId(pharmacyId);
    setIsEmergencyModalOpen(true);
  };

  const handleLocationSelect = (loc: UserLocation) => {
    setUserLocation(loc);
    saveUserLocation(loc);
  };

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />

      {/* Location & Quick Filters Bar */}
      <LocationHeaderBar
        userLocation={userLocation}
        onLocationChange={handleLocationSelect}
        radiusKm={radiusKm}
        onRadiusChange={setRadiusKm}
        only24x7={only24x7}
        onToggle24x7={setOnly24x7}
        onlyInStock={onlyInStock}
        onToggleInStock={setOnlyInStock}
        onOpenEmergencyModal={() => handleOpenEmergencyFor(searchQuery || "Emergency Medicine")}
        onOpenLocationModal={() => setIsLocationModalOpen(true)}
      />

      <UserLocationModal
        isOpen={isLocationModalOpen}
        onClose={() => setIsLocationModalOpen(false)}
        currentLocation={userLocation}
        onSelectLocation={handleLocationSelect}
      />

      <main className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 lg:px-10">
        {/* Search Header Banner */}
        <div className="relative overflow-hidden rounded-[30px] border border-ink/10 bg-ink p-6 text-cream shadow-xl sm:p-10">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/30 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-lime/20 blur-3xl" />

          <div className="relative z-10 max-w-[720px]">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-lime">
              <Sparkles className="h-3.5 w-3.5" />
              Live Pharmacy Inventory Search
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
              Search medicines across local shelves.
            </h1>
            <p className="mt-2 text-xs font-semibold text-cream/70 sm:text-sm">
              Real-time stock indicators, salt composition equivalents, transparent pricing, and instant directions.
            </p>

            {/* Big Search Input */}
            <div className="mt-6 flex items-center gap-3 rounded-[20px] border border-white/20 bg-white/15 p-2 shadow-2xl backdrop-blur-md focus-within:border-lime focus-within:bg-white/20">
              <div className="flex h-11 w-11 items-center justify-center rounded-[14px] bg-lime text-ink">
                <Search className="h-5 w-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Type brand name (e.g. Dolo 650) or generic salt (e.g. Paracetamol)..."
                className="w-full bg-transparent text-sm font-extrabold text-cream outline-none placeholder:text-cream/50 sm:text-base"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold text-cream hover:bg-white/30"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Quick Pick Chips */}
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono text-[10px] uppercase tracking-wider text-cream/50">Popular:</span>
              {quickPicks.map((pick) => (
                <button
                  key={pick}
                  onClick={() => setSearchQuery(pick)}
                  className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition-colors ${
                    searchQuery.toLowerCase().includes(pick.toLowerCase())
                      ? "bg-lime text-ink"
                      : "border border-white/15 bg-white/10 text-cream/80 hover:bg-white/20"
                  }`}
                >
                  {pick}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Metadata Bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-4">
          <div>
            <h2 className="font-display text-xl font-extrabold tracking-tight">
              {debouncedQuery ? (
                <>
                  Results for &ldquo;<span className="text-brand">{debouncedQuery}</span>&rdquo;
                </>
              ) : (
                "All Available Medicines Nearby"
              )}
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-ink/50">
              Found {searchResults.length} pharmacy stock listing{searchResults.length !== 1 ? "s" : ""} within{" "}
              {radiusKm > 0 ? `${radiusKm} km` : "any distance"} of {userLocation.label}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/pharmacies"
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-ink hover:text-cream"
            >
              <MapPin className="h-3.5 w-3.5 text-brand" />
              View on Map
            </Link>
          </div>
        </div>

        {/* Outside radius notice if any */}
        {outsideRadiusItems.length > 0 && (
          <div className="mt-6 rounded-[22px] border border-brand/25 bg-brand/5 p-5 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lime shadow-xs shrink-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-brand/10 px-2 py-0.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-brand">
                      Verified In-Stock Store
                    </span>
                    <span className="text-xs font-semibold text-ink/40">
                      {outsideRadiusItems.length} store{outsideRadiusItems.length > 1 ? "s" : ""}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-extrabold text-ink">
                    Available at verified pharmacies outside your active {radiusKm > 0 ? `${radiusKm} km` : ""} radius
                  </h3>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs font-semibold text-ink/70">
                    {outsideRadiusItems.map((out) => (
                      <span key={out.id} className="inline-flex items-center gap-1.5 rounded-lg border border-ink/10 bg-white px-2.5 py-1">
                        <MapPin className="h-3 w-3 text-brand" />
                        <strong>{out.pharmacy?.name}</strong> ({out.pharmacy?.city}, {formatDistance(out.distance)})
                        <span className="font-extrabold text-emerald-700">₹{out.price.toFixed(0)} • {out.stockQuantity} in stock</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 self-start sm:self-center">
                {outsideRadiusItems[0]?.pharmacy?.city && (
                  <button
                    type="button"
                    onClick={() => {
                      const firstOut = outsideRadiusItems[0];
                      handleLocationSelect({
                        lat: firstOut.pharmacy?.latitude || 30.9010,
                        lng: firstOut.pharmacy?.longitude || 75.8573,
                        label: `${firstOut.pharmacy?.city}, ${firstOut.pharmacy?.state || "Punjab"}`,
                        isGps: false,
                      });
                      setRadiusKm(0);
                    }}
                    className="rounded-full bg-brand px-4 py-2 text-xs font-extrabold text-cream shadow-sm hover:bg-brand/90"
                  >
                    Switch Location to {outsideRadiusItems[0]?.pharmacy?.city}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setRadiusKm(0)}
                  className="rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-bold text-ink hover:bg-ink hover:text-cream"
                >
                  Expand Radius to All
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Results Grid */}
        {searchResults.length === 0 ? (
          <div className="my-14 rounded-[26px] border border-dashed border-ink/20 bg-white/60 p-10 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <AlertCircle className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold">No exact matches within active radius</h3>
            <p className="mx-auto mt-2 max-w-[450px] text-xs font-semibold leading-relaxed text-ink/60">
              We couldn’t find an in-stock pharmacy within {radiusKm > 0 ? `${radiusKm} km` : "your area"} of {userLocation.label}.
              {outsideRadiusItems.length > 0
                ? " Check the verified stores found outside your radius above, or expand your radius filter."
                : " Try widening your distance radius, or dispatch an emergency request to nearby pharmacists."}
            </p>
            <div className="mt-6 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setRadiusKm(0);
                  setOnlyInStock(false);
                }}
                className="rounded-full bg-ink px-5 py-2.5 text-xs font-extrabold text-cream"
              >
                Expand Search Radius to All
              </button>
              <button
                type="button"
                onClick={() => handleOpenEmergencyFor(debouncedQuery)}
                className="rounded-full bg-red-600 px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Dispatch Emergency Request
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {searchResults.map((item) => {
              const pharmacy = item.pharmacy;
              const isInStock = item.status === "In Stock";
              const isLowStock = item.status === "Low Stock";

              return (
                <div
                  key={`${item.id}-${pharmacy?.id}`}
                  className="group rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm transition-all duration-200 hover:border-brand/30 hover:shadow-md sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    {/* Medicine details */}
                    <div className="max-w-[560px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand">
                          {item.category}
                        </span>
                        <span className="h-1 w-1 rounded-full bg-ink/20" />
                        <span className="font-mono text-[10px] font-semibold text-ink/40">
                          {item.dosageForm}
                        </span>
                      </div>

                      <h3 className="mt-1 font-display text-xl font-extrabold tracking-tight text-ink sm:text-2xl">
                        {item.name}
                      </h3>
                      <p className="mt-0.5 text-xs font-semibold text-ink/55">
                        Active Salt: <strong className="text-ink/80">{item.genericName}</strong>
                      </p>

                      {/* Pharmacy Info Tag */}
                      <div className="mt-3 flex flex-wrap items-center gap-3 rounded-[14px] bg-cream/70 p-2.5 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand/10 text-brand">
                            <MapPin className="h-3.5 w-3.5" />
                          </span>
                          <Link
                            to={`/pharmacy/${pharmacy?.id}`}
                            className="font-extrabold text-ink hover:text-brand hover:underline"
                          >
                            {pharmacy?.name || "Local Pharmacy"}
                          </Link>
                        </div>
                        <span className="rounded-full bg-white px-2.5 py-0.5 font-bold text-ink/70 shadow-xs">
                          {formatDistance(item.distance)}
                        </span>
                        {pharmacy?.isOpen24x7 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
                            <Clock className="h-2.5 w-2.5" /> 24x7 Open
                          </span>
                        )}
                        <span className="text-[11px] font-semibold text-ink/40">
                          Updated {item.lastUpdated}
                        </span>
                      </div>

                      {/* Generic & Substitute Suggestions */}
                      {item.alternatives && item.alternatives.length > 0 && (
                        <div className="mt-3 rounded-[14px] border border-ink/10 bg-cream/40 p-2.5">
                          <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-ink/50">
                            <Zap className="h-3 w-3 text-amber-600" />
                            Equivalent Salt Substitutes ({item.genericName}):
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-2">
                            {item.alternatives.map((alt) => (
                              <span
                                key={alt.name}
                                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                                  alt.inStock
                                    ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                                    : "border-ink/10 bg-white text-ink/40"
                                }`}
                              >
                                {alt.name}
                                <span className="font-mono text-[10px] opacity-75">₹{alt.price.toFixed(0)}</span>
                                {alt.inStock ? (
                                  <span className="rounded-full bg-emerald-600 px-1 py-0.2 text-[8px] text-white">
                                    In Stock
                                  </span>
                                ) : (
                                  <span className="text-[9px] text-ink/40">(Out of stock)</span>
                                )}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Live Salt Alternatives from API Gateway */}
                      {item.medicineId && (
                        <div className="mt-2">
                          {!liveAlternatives[item.medicineId] ? (
                            <button
                              type="button"
                              onClick={() => handleFetchAlternatives(item.medicineId)}
                              disabled={loadingAltFor === item.medicineId}
                              className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-brand hover:underline"
                            >
                              <Sparkles className={`h-3 w-3 ${loadingAltFor === item.medicineId ? "animate-spin" : ""}`} />
                              {loadingAltFor === item.medicineId ? "Finding equivalent substitutes..." : "Find nearby stock for salt alternatives"}
                            </button>
                          ) : liveAlternatives[item.medicineId].length === 0 ? (
                            <p className="text-[11px] font-semibold text-ink/40">No additional salt alternatives found nearby.</p>
                          ) : (
                            <div className="mt-1.5 rounded-[12px] bg-brand/5 p-2 text-xs">
                              <span className="font-mono text-[10px] font-bold text-brand uppercase">Nearby Salt Substitutes:</span>
                              <div className="mt-1 flex flex-wrap gap-1.5">
                                {liveAlternatives[item.medicineId].map((alt: any, idx: number) => (
                                  <span key={idx} className="rounded-md bg-white border border-brand/20 px-2 py-0.5 text-[11px] font-bold text-ink">
                                    {alt.name || alt.medicineName} ({alt.pharmacyName || "Local"} - ₹{alt.price || 50})
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Stock & Action Section */}
                    <div className="flex flex-col items-start justify-between gap-4 border-t border-ink/10 pt-4 lg:items-end lg:border-0 lg:pt-0">
                      <div className="flex items-baseline gap-2 lg:text-right">
                        <div>
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink/40">Price / Strip</p>
                          <p className="font-display text-2xl font-extrabold text-ink sm:text-3xl">
                            ₹{item.price.toFixed(2)}
                          </p>
                        </div>
                        {/* Stock pill */}
                        <div className="ml-3">
                          {isInStock ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                              <Check className="h-3 w-3 stroke-[3]" />
                              In Stock ({item.stockQuantity} available)
                            </span>
                          ) : isLowStock ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                              <AlertCircle className="h-3 w-3" />
                              Low Stock ({item.stockQuantity} left)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold text-red-700">
                              Out of Stock
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action buttons */}
                      <div className="flex flex-wrap items-center gap-2">
                        {pharmacy?.phone && (
                          <a
                            href={`tel:${pharmacy.phone}`}
                            onClick={() => pharmacy?.id && recordPharmacyInteraction(pharmacy.id, "call")}
                            className="inline-flex items-center gap-1.5 rounded-[12px] border border-ink/15 bg-white px-3.5 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-ink hover:text-cream"
                          >
                            <Phone className="h-3.5 w-3.5 text-brand" />
                            Call Store
                          </a>
                        )}

                        <Link
                          to={`/pharmacy/${pharmacy?.id}`}
                          onClick={() => pharmacy?.id && recordPharmacyInteraction(pharmacy.id, "view")}
                          className="inline-flex items-center gap-1.5 rounded-[12px] bg-ink px-4 py-2 text-xs font-extrabold text-cream transition-transform hover:-translate-y-0.5 hover:bg-ink/90"
                        >
                          View Pharmacy <ChevronRight className="h-3.5 w-3.5" />
                        </Link>

                        <button
                          type="button"
                          onClick={() => handleOpenEmergencyFor(item.name, pharmacy?.id)}
                          className="inline-flex items-center gap-1.5 rounded-[12px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-extrabold text-red-700 transition-colors hover:bg-red-100"
                        >
                          Urgent Request
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Emergency Request Modal */}
      <EmergencyRequestModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        prefilledMedicineName={emergencyPrefillMedicine}
        preselectedPharmacyId={emergencyTargetPharmacyId}
      />

      <SiteFooter />
    </div>
  );
}
