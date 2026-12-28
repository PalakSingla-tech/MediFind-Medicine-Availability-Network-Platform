import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  Boxes,
  Building2,
  CheckCircle2,
  Clock3,
  Eye,
  PhoneCall,
  Plus,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type {
  EmergencyRequest,
  InventoryItem,
  PharmacyOwner,
  RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { getPharmacyInteractions } from "@/lib/pharmacy-storage";
import type { TabKey } from "../DashboardSidebar";

interface OverviewTabProps {
  owner: PharmacyOwner | null;
  pharmacy: RegisteredPharmacy | undefined;
  pharmaciesCount: number;
  inventory: InventoryItem[];
  emergencyRequests: EmergencyRequest[];
  onNavigateTab: (tab: TabKey) => void;
  onOpenRegisterModal: () => void;
  onAcceptEmergency: (id: string) => void;
}

export default function OverviewTab({
  owner,
  pharmacy,
  pharmaciesCount,
  inventory,
  emergencyRequests,
  onNavigateTab,
  onOpenRegisterModal,
  onAcceptEmergency,
}: OverviewTabProps) {
  const lowStockItems = inventory.filter((i) => i.status === "Low Stock" || i.status === "Out of Stock");
  const pendingEmergency = emergencyRequests.filter((e) => e.status === "Pending");

  const interactions = useMemo(() => {
    return getPharmacyInteractions(pharmacy?.id || "");
  }, [pharmacy?.id]);

  const totalCalls = interactions.calls + emergencyRequests.length;
  const totalViews = interactions.views;

  return (
    <div className="space-y-8">
      {/* Top Banner Greeting */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
              Overview Dashboard
            </span>
            {pharmacy ? (
              <span className="rounded-full bg-lime/30 px-2.5 py-0.5 text-[10px] font-extrabold text-ink">
                {pharmacy.name}
              </span>
            ) : null}
          </div>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
            Welcome back, {owner?.fullName || "Pharmacy Owner"}.
          </h1>
          <p className="mt-1 text-xs font-semibold text-ink/50">
            Real-time status of your store, medicine availability, calls, and community requests.
          </p>
        </div>

        {pharmacy ? (
          <button
            type="button"
            onClick={onOpenRegisterModal}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Register new pharmacy
          </button>
        ) : null}
      </div>

      {/* Onboarding Callout for New Owners without a registered pharmacy */}
      {!pharmacy && (
        <div className="flex flex-col justify-between gap-4 rounded-[22px] border-2 border-dashed border-brand/20 bg-brand/5 p-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-ink">
                No pharmacy registered yet
              </h3>
              <p className="mt-0.5 text-xs font-medium text-ink/60">
                Register your store to manage inventory, track low stock, and receive emergency medicine requests.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenRegisterModal}
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
          >
            <Plus className="h-4 w-4" />
            Register Pharmacy
          </button>
        </div>
      )}

      {/* Verification Notice if Under Verification */}
      {pharmacy && pharmacy.status === "Under verification" && (
        <div className="flex flex-col justify-between gap-3 rounded-[20px] border border-amber-200 bg-amber-50/80 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-800">
              <Clock3 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-extrabold text-amber-950">
                Licence & Store profile under state council verification
              </p>
              <p className="text-[11px] font-semibold text-amber-800/80">
                Licence #{pharmacy.drugLicenceNumber || pharmacy.registrationNumber} ({pharmacy.stateCouncil}). Local patients can still discover your in-stock essentials.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("pharmacies")}
            className="text-xs font-extrabold text-amber-900 underline hover:text-amber-950"
          >
            View details
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-[22px] border border-ink/10 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Today&apos;s Views
            </p>
            <span className="rounded-full bg-brand/10 p-1.5 text-brand">
              <Eye className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.06em] text-ink">
            {totalViews}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[10px] font-extrabold text-brand">
            <TrendingUp className="h-3 w-3" /> Real-time active views
          </p>
        </div>

        <div className="rounded-[22px] border border-ink/10 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Calls Received
            </p>
            <span className="rounded-full bg-lime p-1.5 text-ink">
              <PhoneCall className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.06em] text-ink">
            {totalCalls}
          </p>
          <p className="mt-1 text-[10px] font-bold text-ink/45">
            Direct patient inquiries
          </p>
        </div>

        <div className="rounded-[22px] border border-ink/10 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Inventory Alerts
            </p>
            <span className="rounded-full bg-amber-100 p-1.5 text-amber-800">
              <Boxes className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.06em] text-ink">
            {lowStockItems.length}
          </p>
          <p className="mt-1 text-[10px] font-extrabold text-amber-700">
            {lowStockItems.length > 0 ? "Items need restock" : "All stocks healthy"}
          </p>
        </div>

        <div className="rounded-[22px] border border-ink/10 bg-white p-4 sm:p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
              Emergency Calls
            </p>
            <span className="rounded-full bg-red-100 p-1.5 text-red-700">
              <AlertTriangle className="h-3.5 w-3.5" />
            </span>
          </div>
          <p className="mt-2 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.06em] text-ink">
            {pendingEmergency.length}
          </p>
          <p className="mt-1 text-[10px] font-extrabold text-red-600 animate-pulse">
            {pendingEmergency.length > 0 ? "Pending response" : "All requests answered"}
          </p>
        </div>
      </div>

      {/* Two Column Layout: Urgent Requests & Low Stock Alerts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Urgent Emergency Requests Section */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-ink/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100 text-red-700">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  Nearby Emergency Requests
                </h3>
                <p className="text-[11px] font-semibold text-ink/45">
                  Critical prescriptions within 3 km
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("emergency")}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-brand hover:underline"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {pendingEmergency.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-ink/40">
                No pending emergency requests right now.
              </div>
            ) : (
              pendingEmergency.slice(0, 3).map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between rounded-[16px] border border-red-100 bg-red-50/40 p-3.5"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-red-100 px-2 py-0.5 text-[9px] font-black uppercase text-red-700">
                        {req.urgency}
                      </span>
                      <span className="text-xs font-extrabold text-ink">{req.medicineNeeded}</span>
                    </div>
                    <p className="mt-1 text-[11px] font-semibold text-ink/50">
                      {req.patientName} • {req.distance} • {req.requestedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onAcceptEmergency(req.id)}
                    className="rounded-[11px] bg-red-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm transition-all hover:bg-red-700"
                  >
                    Accept
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Inventory Stock Alerts */}
        <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-ink/10 pb-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-100 text-amber-800">
                <Boxes className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold text-ink">
                  Stock Alerts
                </h3>
                <p className="text-[11px] font-semibold text-ink/45">
                  Medicines running low or out of stock
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("inventory")}
              className="inline-flex items-center gap-1 text-xs font-extrabold text-brand hover:underline"
            >
              Manage inventory <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {lowStockItems.length === 0 ? (
              <div className="py-8 text-center text-xs font-semibold text-ink/40">
                All medicine stocks are within healthy thresholds.
              </div>
            ) : (
              lowStockItems.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-[16px] border border-ink/10 bg-cream/30 p-3.5"
                >
                  <div>
                    <p className="text-xs font-extrabold text-ink">{item.name}</p>
                    <p className="mt-0.5 text-[11px] font-semibold text-ink/45">
                      {item.dosageForm} • ₹{item.price}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                        item.status === "Out of Stock"
                          ? "bg-red-100 text-red-700"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {item.stockQuantity} in stock
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
