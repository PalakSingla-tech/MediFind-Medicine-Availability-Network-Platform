import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Pill,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import EmergencyRequestModal from "@/components/user/EmergencyRequestModal";
import {
  getEmergencyRequests,
  getRegisteredPharmacies,
  type EmergencyRequest,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { userApi, emergencyApi } from "@/lib/api";
import { getAuthToken } from "@/lib/gateway-client";

export default function MyEmergencyRequests() {
  const [phoneFilter, setPhoneFilter] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [liveRequests, setLiveRequests] = useState<EmergencyRequest[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Fetch live emergencies via API Gateway when logged in
  useEffect(() => {
    async function loadLiveEmergencies() {
      if (!getAuthToken()) return;
      setIsLoading(true);
      try {
        const remote = await userApi.getMyEmergencies();
        if (Array.isArray(remote) && remote.length > 0) {
          const mapped: EmergencyRequest[] = remote.map((r: any) => ({
            id: r.requestId || r.id || String(Math.random()),
            pharmacyId: r.responses?.[0]?.pharmacyId || "central",
            patientName: r.patientName || "Current Patient",
            patientPhone: r.contactPhone || r.patientPhone || "",
            medicineNeeded: r.medicineName || "Prescribed Medicine",
            dosage: r.dosage || "Standard Dose",
            quantity: r.quantity || 1,
            urgency: (r.urgency === "HIGH" || r.urgency === "CRITICAL" ? "Critical" : r.urgency === "MEDIUM" ? "Urgent" : "High") as any,
            distance: r.distance || "1.5 km",
            address: r.deliveryAddress || "Patient Address",
            requestedAt: r.createdAt ? new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "Just now",
            status: (r.status === "COMPLETED" || r.status === "FULFILLED" ? "Fulfilled" : r.status === "ACCEPTED" ? "Accepted" : "Pending") as any,
            prescriptionAttached: !!r.prescriptionUrl,
          }));
          setLiveRequests(mapped);
        }
      } catch (err) {
        console.warn("Could not fetch remote emergencies from Gateway, using local cache:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadLiveEmergencies();
  }, [refreshKey]);

  const rawRequests = useMemo(() => {
    const local = getEmergencyRequests();
    // Merge live requests with local requests, avoiding duplicates by id
    const ids = new Set(liveRequests.map(r => r.id));
    const merged = [...liveRequests, ...local.filter(l => !ids.has(l.id))];
    return merged;
  }, [liveRequests, refreshKey]);

  const handleAcceptBid = async (requestId: string, responseId: string) => {
    try {
      await userApi.acceptEmergency(requestId, responseId);
      setActionMessage("Pharmacy offer accepted successfully!");
      setRefreshKey(k => k + 1);
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      setActionMessage("Failed to accept response via Gateway. " + (err.message || ""));
      setTimeout(() => setActionMessage(null), 4000);
    }
  };

  const pharmacies = useMemo(() => {
    return getRegisteredPharmacies();
  }, []);

  const pharmacyMap = useMemo(() => {
    const map = new Map<string, RegisteredPharmacy>();
    pharmacies.forEach((p) => map.set(p.id, p));
    return map;
  }, [pharmacies]);

  const filteredRequests = useMemo(() => {
    const q = phoneFilter.trim().replace(/\D/g, "");
    if (!q) return rawRequests;
    return rawRequests.filter((r) => r.patientPhone.replace(/\D/g, "").includes(q));
  }, [rawRequests, phoneFilter]);

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-[1100px] px-5 py-8 sm:px-8 lg:px-10">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/search"
            className="group inline-flex items-center gap-2 text-xs font-extrabold text-ink/60 transition-colors hover:text-ink"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back to Search
          </Link>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-red-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Raise New Emergency Request
          </button>
        </div>

        {/* Banner */}
        <div className="rounded-[28px] border border-ink/10 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-100 text-red-600">
                  <Clock className="h-4 w-4" />
                </span>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Live Emergency Request Tracker
                </h1>
              </div>
              <p className="mt-1 text-xs font-semibold text-ink/50">
                Track status updates from pharmacists in real time as they review and confirm stock
              </p>
            </div>

            {/* Filter by phone number */}
            <div className="flex items-center gap-2 rounded-[16px] border border-ink/10 bg-cream/60 px-3.5 py-2">
              <Phone className="h-4 w-4 text-ink/35" />
              <input
                type="text"
                value={phoneFilter}
                onChange={(e) => setPhoneFilter(e.target.value)}
                placeholder="Filter by phone number..."
                className="w-44 bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/30 sm:w-56"
              />
              {phoneFilter && (
                <button
                  type="button"
                  onClick={() => setPhoneFilter("")}
                  className="text-[10px] font-bold text-ink/40 hover:text-ink"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        {actionMessage && (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-bold text-emerald-800 flex items-center justify-between">
            <span>{actionMessage}</span>
            <button type="button" onClick={() => setActionMessage(null)} className="text-emerald-600 hover:text-emerald-900">×</button>
          </div>
        )}

        {/* Requests List Header */}
        <div className="mt-6 flex items-center justify-between">
          <span className="text-xs font-bold text-ink/50">
            {isLoading ? "Syncing with live emergency gateway..." : `Showing ${filteredRequests.length} emergency request(s)`}
          </span>
          <button
            type="button"
            onClick={() => setRefreshKey(k => k + 1)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-white px-3 py-1 text-xs font-extrabold text-ink/70 hover:bg-cream"
          >
            <RefreshCw className={`h-3 w-3 ${isLoading ? "animate-spin text-brand" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Requests List */}
        <div className="mt-3 space-y-4">
          {filteredRequests.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-ink/20 bg-white/70 p-12 text-center">
              <Clock className="mx-auto h-12 w-12 text-ink/30" />
              <h3 className="mt-3 font-display text-xl font-extrabold text-ink">No requests found</h3>
              <p className="mx-auto mt-1 max-w-[380px] text-xs font-semibold text-ink/50">
                You haven&apos;t raised any emergency requests matching this filter. Need life-saving medicine right now?
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-5 rounded-full bg-red-600 px-6 py-2.5 text-xs font-extrabold text-white"
              >
                Raise Emergency Request Now
              </button>
            </div>
          ) : (
            filteredRequests.map((req) => {
              const pharmacy = pharmacyMap.get(req.pharmacyId) || pharmacies[0];
              const isPending = req.status === "Pending";
              const isAccepted = req.status === "Accepted";
              const isFulfilled = req.status === "Fulfilled";

              return (
                <div
                  key={req.id}
                  className="rounded-[24px] border border-ink/10 bg-white p-6 shadow-sm transition-all hover:border-brand/30"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-brand">#{req.id}</span>
                        <span className="h-1 w-1 rounded-full bg-ink/20" />
                        <span className="font-mono text-xs font-semibold text-ink/40">
                          {req.requestedAt}
                        </span>

                        {req.urgency === "Critical" ? (
                          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-[10px] font-extrabold text-red-700">
                            Critical Priority
                          </span>
                        ) : req.urgency === "Urgent" ? (
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                            Urgent Priority
                          </span>
                        ) : (
                          <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-[10px] font-extrabold text-brand">
                            High Priority
                          </span>
                        )}
                      </div>

                      <h2 className="mt-2 font-display text-2xl font-extrabold text-ink">
                        {req.medicineNeeded}
                      </h2>
                      <p className="text-xs font-semibold text-ink/50">
                        {req.dosage} • Quantity: <strong className="text-ink">{req.quantity} unit(s)</strong>
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink/65">
                        <span className="flex items-center gap-1 font-bold">
                          <User className="h-3.5 w-3.5 text-ink/40" />
                          {req.patientName} ({req.patientPhone})
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-ink/40" />
                          {req.address}
                        </span>
                      </div>
                    </div>

                    {/* Status Stepper Pill */}
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <div className="flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold shadow-xs">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-amber-800">
                            <Clock className="h-3.5 w-3.5 animate-spin" />
                            Pending Pharmacist Shelf-Check
                          </span>
                        ) : isAccepted ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-blue-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Accepted by Pharmacy
                          </span>
                        ) : isFulfilled ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Fulfilled / Ready for Pickup
                          </span>
                        ) : (
                          <span className="rounded-full bg-ink/10 px-3 py-1 text-ink/60">
                            {req.status}
                          </span>
                        )}
                      </div>

                      {/* Status timeline bar */}
                      <div className="mt-2 flex items-center gap-2 text-[10px] font-bold">
                        <span className={`h-2 w-2 rounded-full ${isPending || isAccepted || isFulfilled ? "bg-amber-500" : "bg-ink/20"}`} />
                        <span className="text-ink/60">Sent</span>
                        <span className="h-0.5 w-4 bg-ink/10" />
                        <span className={`h-2 w-2 rounded-full ${isAccepted || isFulfilled ? "bg-blue-600" : "bg-ink/20"}`} />
                        <span className={isAccepted || isFulfilled ? "text-blue-700" : "text-ink/30"}>Confirmed</span>
                        <span className="h-0.5 w-4 bg-ink/10" />
                        <span className={`h-2 w-2 rounded-full ${isFulfilled ? "bg-emerald-600" : "bg-ink/20"}`} />
                        <span className={isFulfilled ? "text-emerald-700" : "text-ink/30"}>Fulfilled</span>
                      </div>
                    </div>
                  </div>

                  {/* Responding Pharmacy Details Box */}
                  {pharmacy && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[16px] bg-cream/70 p-3.5 text-xs">
                      <div>
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-ink/40">
                          Assigned Local Store
                        </span>
                        <p className="font-extrabold text-ink">{pharmacy.name}</p>
                        <p className="text-[11px] text-ink/50">{pharmacy.shopAddress}</p>
                      </div>

                      <div className="flex items-center gap-2">
                        {pharmacy.phone && (
                          <a
                            href={`tel:${pharmacy.phone}`}
                            className="inline-flex items-center gap-1.5 rounded-[10px] bg-brand px-3 py-1.5 font-extrabold text-cream shadow-xs hover:bg-brand-dark"
                          >
                            <Phone className="h-3 w-3" />
                            Call Pharmacy
                          </a>
                        )}
                        <Link
                          to={`/pharmacy/${pharmacy.id}`}
                          className="inline-flex items-center gap-1 rounded-[10px] border border-ink/15 bg-white px-3 py-1.5 font-extrabold text-ink hover:bg-ink/5"
                        >
                          View Store
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>

      {/* Emergency Request Modal */}
      <EmergencyRequestModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />

      <SiteFooter />
    </div>
  );
}
