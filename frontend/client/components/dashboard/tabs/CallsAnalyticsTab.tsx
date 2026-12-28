import { useState, useEffect, useMemo, useCallback } from "react";
import {
  ArrowUpRight,
  BarChart3,
  Calendar,
  Eye,
  Navigation,
  PhoneCall,
  Pill,
  TrendingUp,
  Search,
  RefreshCw,
  Boxes,
  Star,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ShieldCheck,
  Clock,
  Sparkles,
} from "lucide-react";
import type {
  RegisteredPharmacy,
  InventoryItem,
  EmergencyRequest,
  CustomerReview,
} from "@/lib/pharmacy-storage";
import { getPharmacyInteractions } from "@/lib/pharmacy-storage";
import { medicineApi } from "@/lib/api";
import { normalizeCentralMedicine, CentralMedicine } from "@/lib/medicine-service";
import type { TabKey } from "../DashboardSidebar";
import { toast } from "sonner";

interface CallsAnalyticsTabProps {
  pharmacy?: RegisteredPharmacy;
  inventory?: InventoryItem[];
  emergencyRequests?: EmergencyRequest[];
  reviews?: CustomerReview[];
  onNavigateTab?: (tab: TabKey) => void;
  onRefresh?: () => void;
}

export default function CallsAnalyticsTab({
  pharmacy,
  inventory = [],
  emergencyRequests = [],
  reviews = [],
  onNavigateTab,
  onRefresh,
}: CallsAnalyticsTabProps) {
  const [centralMedicines, setCentralMedicines] = useState<CentralMedicine[]>([]);
  const [isLoadingMedicines, setIsLoadingMedicines] = useState(false);
  const [medicineSearchQuery, setMedicineSearchQuery] = useState("");
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  // 1. Fetch real medicines from centralized database via API Gateway
  const fetchCentralMedicines = useCallback(async (query: string = "") => {
    setIsLoadingMedicines(true);
    try {
      const results = await medicineApi.searchMedicines(query);
      if (Array.isArray(results)) {
        setCentralMedicines(results.map(normalizeCentralMedicine));
      } else {
        setCentralMedicines([]);
      }
    } catch (err) {
      console.warn("Could not load central medicines catalog:", err);
      setCentralMedicines([]);
    } finally {
      setIsLoadingMedicines(false);
    }
  }, []);

  useEffect(() => {
    fetchCentralMedicines(medicineSearchQuery);
  }, [medicineSearchQuery, fetchCentralMedicines]);

  // 2. Real pharmacy interaction stats (calls, views, directions)
  const pharmacyId = pharmacy?.id || "";
  const interactions = useMemo(() => {
    return getPharmacyInteractions(pharmacyId);
  }, [pharmacyId, lastRefreshedAt]);

  const handleRefresh = () => {
    setLastRefreshedAt(new Date());
    fetchCentralMedicines(medicineSearchQuery);
    if (onRefresh) {
      onRefresh();
    }
    toast.success("Analytics refreshed with latest store data");
  };

  // 3. Derived real metrics
  const totalDirectCalls = interactions.calls + emergencyRequests.filter((e) => e.status === "Accepted" || e.status === "Fulfilled").length;
  const totalViews = interactions.views;
  const totalDirections = interactions.directions;

  const totalStockedMedicines = inventory.length;
  const totalStockUnits = inventory.reduce((sum, item) => sum + (Number(item.stockQuantity) || 0), 0);
  const totalInventoryValue = inventory.reduce(
    (sum, item) => sum + (Number(item.stockQuantity) || 0) * (Number(item.price) || 0),
    0
  );
  const lowStockCount = inventory.filter(
    (i) => i.status === "Low Stock" || Number(i.stockQuantity) <= Number(i.minThreshold || 10)
  ).length;

  const averageRating = useMemo(() => {
    if (reviews.length > 0) {
      const sum = reviews.reduce((acc, r) => acc + (Number(r.rating) || 0), 0);
      return (sum / reviews.length).toFixed(1);
    }
    if (pharmacy?.averageRating) {
      return Number(pharmacy.averageRating).toFixed(1);
    }
    return "5.0";
  }, [reviews, pharmacy]);

  // 4. Dynamic 7-day activity data calculated from actual interactions and emergency logs
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weeklyData = useMemo(() => {
    const list = [];
    const now = new Date();

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(now.getDate() - i);
      const dateKey = d.toDateString();
      const dayLabel = daysOfWeek[d.getDay()];

      const viewsForDay = interactions.history.filter(
        (h) => h.type === "view" && new Date(h.timestamp).toDateString() === dateKey
      ).length;

      const callsForDay =
        interactions.history.filter(
          (h) => h.type === "call" && new Date(h.timestamp).toDateString() === dateKey
        ).length +
        emergencyRequests.filter((e) => {
          if (!e.requestedAt) return false;
          const reqDate = new Date(e.requestedAt);
          return !isNaN(reqDate.getTime()) && reqDate.toDateString() === dateKey;
        }).length;

      list.push({
        day: dayLabel,
        fullDate: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        views: viewsForDay,
        calls: callsForDay,
      });
    }

    return list;
  }, [interactions, emergencyRequests]);

  const maxVal = Math.max(
    ...weeklyData.map((d) => Math.max(d.views, d.calls)),
    10
  );

  return (
    <div className="space-y-6">
      {/* Header with store info and live refresh */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
              Store Intelligence
            </span>
            {pharmacy?.name && (
              <span className="rounded-full bg-lime/40 px-2.5 py-0.5 text-[10px] font-extrabold text-ink">
                {pharmacy.name}
              </span>
            )}
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
            Calls & Analytics
          </h1>
          <p className="mt-1 text-xs font-semibold text-ink/50">
            Real-time patient phone inquiries, digital store visits, and medicine demand.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-4 py-2 text-xs font-extrabold text-ink transition-colors hover:bg-ink hover:text-cream shadow-sm"
          >
            <RefreshCw className="h-3.5 w-3.5 text-brand" />
            Refresh Data
          </button>
        </div>
      </div>

      {/* Primary Metric Cards - Generated strictly from real database items */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Direct Calls */}
        <div className="rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm transition-all hover:border-brand/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Total Direct Calls
            </span>
            <span className="rounded-full bg-lime p-2 text-ink">
              <PhoneCall className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">
            {totalDirectCalls}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-ink/50">
            <PhoneCall className="h-3 w-3 text-brand" /> Verified direct calls & inquiries
          </p>
        </div>

        {/* Store Profile Views */}
        <div className="rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm transition-all hover:border-brand/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Store Profile Views
            </span>
            <span className="rounded-full bg-brand/10 p-2 text-brand">
              <Eye className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">
            {totalViews}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-bold text-brand">
            <TrendingUp className="h-3.5 w-3.5" /> Patient digital impressions
          </p>
        </div>

        {/* Navigation & Map Requests */}
        <div className="rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm transition-all hover:border-brand/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Map Directions
            </span>
            <span className="rounded-full bg-cream p-2 text-ink">
              <Navigation className="h-4 w-4 text-brand" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">
            {totalDirections}
          </p>
          <p className="mt-1 text-[11px] font-bold text-ink/45">
            Patients routed to your counter
          </p>
        </div>

        {/* Live Inventory Value */}
        <div className="rounded-[24px] border border-ink/10 bg-white p-5 shadow-sm transition-all hover:border-brand/30">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Live Stock Units
            </span>
            <span className="rounded-full bg-emerald-50 p-2 text-emerald-700">
              <Boxes className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink">
            {totalStockUnits}
          </p>
          <p className="mt-1 text-[11px] font-bold text-ink/50">
            Across {totalStockedMedicines} stocked medicines
          </p>
        </div>
      </div>

      {/* Two Column Layout: Weekly Chart + Central Catalog Demand */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Weekly Chart (7 Days Dynamic) */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm lg:col-span-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-ink/10 pb-4">
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">Weekly Activity Trend</h3>
                <p className="text-[11px] font-semibold text-ink/45">
                  Store impressions & direct calls over the last 7 days
                </p>
              </div>
              <div className="flex items-center gap-3 text-[10px] font-extrabold">
                <span className="flex items-center gap-1.5 text-brand">
                  <span className="h-2.5 w-2.5 rounded-full bg-brand" /> Views
                </span>
                <span className="flex items-center gap-1.5 text-lime-700">
                  <span className="h-2.5 w-2.5 rounded-full bg-lime" /> Calls
                </span>
              </div>
            </div>

            <div className="mt-6 flex h-52 items-end justify-between gap-2 sm:gap-4 pt-4">
              {weeklyData.map((d) => {
                const heightPercent = Math.max((d.views / maxVal) * 100, 6);
                const callHeightPercent = Math.max((d.calls / maxVal) * 100, 6);

                return (
                  <div key={d.day} className="flex flex-1 flex-col items-center gap-2">
                    <div className="relative flex h-40 w-full items-end justify-center gap-1">
                      {/* View Bar */}
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className={`w-full max-w-[16px] rounded-t-[6px] transition-all ${
                          d.views > 0 ? "bg-brand/80 hover:bg-brand" : "bg-ink/5"
                        }`}
                        title={`${d.fullDate}: ${d.views} views`}
                      />
                      {/* Call Bar */}
                      <div
                        style={{ height: `${callHeightPercent}%` }}
                        className={`w-full max-w-[16px] rounded-t-[6px] transition-all ${
                          d.calls > 0 ? "bg-lime hover:bg-lime/80" : "bg-ink/10"
                        }`}
                        title={`${d.fullDate}: ${d.calls} calls`}
                      />
                    </div>
                    <span className="text-[10px] font-extrabold text-ink/50">{d.day}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 rounded-xl bg-ink/5 p-3 text-[11px] font-medium text-ink/60 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-ink/40" />
              Activity updates live as patients search and call
            </span>
            <span className="font-extrabold text-ink">
              {weeklyData.reduce((sum, d) => sum + d.views, 0)} views • {weeklyData.reduce((sum, d) => sum + d.calls, 0)} calls
            </span>
          </div>
        </div>

        {/* Central Medicine Catalog & In-Stock Status */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm lg:col-span-6 flex flex-col">
          <div className="border-b border-ink/10 pb-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  Central Catalog & Local Stock
                </h3>
                <p className="text-[11px] font-semibold text-ink/45">
                  Verified formulations and whether they are currently in your inventory
                </p>
              </div>
              {onNavigateTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab("inventory")}
                  className="inline-flex items-center gap-1 text-[11px] font-extrabold text-brand hover:underline"
                >
                  Manage Stock <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Quick search input */}
            <div className="relative mt-3">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-ink/40" />
              <input
                type="text"
                placeholder="Search central medicines catalog..."
                value={medicineSearchQuery}
                onChange={(e) => setMedicineSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-ink/10 bg-cream/30 py-2 pl-9 pr-4 text-xs font-semibold text-ink outline-none transition-colors focus:border-brand"
              />
            </div>
          </div>

          <div className="mt-4 flex-1 overflow-y-auto max-h-[340px] divide-y divide-ink/5 pr-1">
            {isLoadingMedicines ? (
              <div className="flex flex-col items-center justify-center py-12 text-ink/40">
                <RefreshCw className="h-6 w-6 animate-spin text-brand" />
                <p className="mt-2 text-xs font-bold">Loading verified medicines...</p>
              </div>
            ) : centralMedicines.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-ink/45">
                {medicineSearchQuery ? (
                  <>No central medicines matching &quot;{medicineSearchQuery}&quot;</>
                ) : (
                  <>No catalog medicines available at this moment.</>
                )}
              </div>
            ) : (
              centralMedicines.slice(0, 10).map((med) => {
                const inStockItem = inventory.find(
                  (i) =>
                    String(i.medicineId) === String(med.id) ||
                    i.name.toLowerCase().trim() === med.name.toLowerCase().trim()
                );

                return (
                  <div
                    key={med.id}
                    className="flex items-center justify-between py-3 hover:bg-cream/40 rounded-xl px-2 transition-colors"
                  >
                    <div className="min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-xs font-extrabold text-ink">{med.name}</p>
                        <span className="rounded bg-ink/5 px-1.5 py-0.5 text-[9px] font-bold text-ink/50">
                          {med.dosageForm}
                        </span>
                      </div>
                      <p className="truncate text-[10px] font-medium text-ink/50">
                        {med.genericName} • {med.manufacturer}
                      </p>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {inStockItem ? (
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8D6] px-2.5 py-0.5 text-[10px] font-extrabold text-brand">
                            <CheckCircle2 className="h-3 w-3" /> In Stock
                          </span>
                          <p className="mt-0.5 text-[9px] font-bold text-ink/40">
                            {inStockItem.stockQuantity} units • ₹{inStockItem.price}
                          </p>
                        </div>
                      ) : (
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-extrabold text-red-600">
                            Not Stocked
                          </span>
                          {onNavigateTab && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab("inventory")}
                              className="mt-0.5 block text-[9px] font-extrabold text-brand hover:underline"
                            >
                              + Add to stock
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Bottom Row: Store Performance Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        {/* Rating Breakdown */}
        <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Customer Reputation
            </span>
            <span className="rounded-full bg-amber-50 p-1.5 text-amber-600">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-ink">{averageRating}</span>
            <span className="text-xs font-extrabold text-ink/40">/ 5.0</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-ink/50">
            {reviews.length > 0
              ? `Based on ${reviews.length} patient reviews in database`
              : "No reviews submitted yet"}
          </p>
        </div>

        {/* Emergency Response Stats */}
        <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Emergency Response
            </span>
            <span className="rounded-full bg-red-50 p-1.5 text-red-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-ink">
              {emergencyRequests.length}
            </span>
            <span className="text-xs font-extrabold text-ink/40">requests</span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-ink/50">
            {emergencyRequests.filter((e) => e.status === "Pending").length} pending alerts in your area
          </p>
        </div>

        {/* Inventory Health */}
        <div className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Inventory Health
            </span>
            <span className="rounded-full bg-lime/30 p-1.5 text-ink">
              <ShieldCheck className="h-4 w-4 text-brand" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-3xl font-extrabold text-ink">
              ₹{totalInventoryValue.toLocaleString()}
            </span>
          </div>
          <p className="mt-1 text-[11px] font-semibold text-ink/50">
            {lowStockCount > 0 ? (
              <span className="font-bold text-amber-700">{lowStockCount} items require restock</span>
            ) : (
              <span className="text-brand font-bold">All medicine stocks healthy</span>
            )}
          </p>
        </div>
      </div>
    </div>
  );
}
