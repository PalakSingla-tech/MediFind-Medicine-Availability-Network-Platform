import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  FileCheck,
  MapPin,
  Phone,
  X,
} from "lucide-react";
import {
  updateEmergencyStatus,
  type EmergencyRequest,
} from "@/lib/pharmacy-storage";
import { emergencyApi } from "@/lib/api";

interface EmergencyRequestsTabProps {
  emergencyRequests: EmergencyRequest[];
  onRefresh: () => void;
}

export default function EmergencyRequestsTab({
  emergencyRequests,
  onRefresh,
}: EmergencyRequestsTabProps) {
  const [filter, setFilter] = useState<"All" | "Pending" | "Accepted" | "Fulfilled">("All");

  const filtered = emergencyRequests.filter((req) => {
    if (filter === "All") return true;
    return req.status === filter;
  });

  const handleStatusChange = async (id: string, nextStatus: EmergencyRequest["status"]) => {
    if (nextStatus === "Accepted") {
      try {
        await emergencyApi.respondToRequest(id, {
          pharmacyId: "current",
          availableQuantity: 1,
          price: 100,
          estimatedDeliveryMinutes: 20,
        });
      } catch (err) {
        console.warn("Could not send emergency response to Gateway, updating local state:", err);
      }
    }
    updateEmergencyStatus(id, nextStatus);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-red-600">
            Rapid Response Feed
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
            Emergency Requests
          </h1>
          <p className="mt-1 text-xs font-semibold text-ink/50">
            Urgent medicine inquiries from patients and caregivers within your delivery radius.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex rounded-[14px] bg-white p-1 border border-ink/10 shadow-xs">
          {(["All", "Pending", "Accepted", "Fulfilled"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`rounded-[10px] px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
                filter === status
                  ? "bg-ink text-cream"
                  : "text-ink/50 hover:text-ink"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[24px] border border-dashed border-ink/20 bg-white/60 py-16 text-center">
          <AlertTriangle className="mx-auto h-10 w-10 text-ink/30" />
          <h3 className="mt-4 font-display text-xl font-extrabold text-ink">
            No emergency requests found
          </h3>
          <p className="mt-1 text-xs font-semibold text-ink/45">
            You are all caught up! New requests within your area will appear here in real-time.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((req) => (
            <div
              key={req.id}
              className={`relative rounded-[24px] border bg-white p-6 shadow-sm transition-all ${
                req.status === "Pending"
                  ? "border-red-200 shadow-[0_8px_25px_rgba(239,68,68,0.08)]"
                  : "border-ink/10"
              }`}
            >
              {/* Top Row: Urgency & Time */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                      req.urgency === "Critical"
                        ? "bg-red-100 text-red-700 animate-pulse"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {req.urgency} Request
                  </span>
                  <span className="flex items-center gap-1 text-[11px] font-bold text-ink/40">
                    <Clock3 className="h-3 w-3" /> {req.requestedAt}
                  </span>
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                    req.status === "Pending"
                      ? "bg-red-50 text-red-600 font-black"
                      : req.status === "Accepted"
                      ? "bg-blue-50 text-blue-700"
                      : req.status === "Fulfilled"
                      ? "bg-[#EAF8D6] text-brand"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {req.status}
                </span>
              </div>

              {/* Medicine Highlight */}
              <div className="mt-4">
                <h3 className="font-display text-xl font-extrabold tracking-tight text-ink">
                  {req.medicineNeeded}
                </h3>
                <p className="mt-0.5 text-xs font-semibold text-ink/55">
                  Dosage: {req.dosage} • Quantity needed: {req.quantity}
                </p>
              </div>

              {/* Patient & Location info */}
              <div className="mt-4 space-y-2 rounded-[16px] bg-cream/40 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-ink/70">Patient: {req.patientName}</span>
                  <a
                    href={`tel:${req.patientPhone}`}
                    className="inline-flex items-center gap-1 rounded-full bg-lime px-2.5 py-1 text-[11px] font-black text-ink hover:bg-lime/80"
                  >
                    <Phone className="h-3 w-3" /> Call: {req.patientPhone}
                  </a>
                </div>

                <div className="flex items-center gap-1.5 text-ink/60">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                  <span className="truncate">{req.address} ({req.distance})</span>
                </div>

                {req.prescriptionAttached && (
                  <div className="flex items-center gap-1.5 text-brand font-bold text-[11px]">
                    <FileCheck className="h-3.5 w-3.5" />
                    <span>Doctor prescription verified & attached</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="mt-5 flex gap-2">
                {req.status === "Pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(req.id, "Accepted")}
                      className="flex-1 rounded-[12px] bg-brand py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-brand-dark transition-all"
                    >
                      Accept & Hold Medicine
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusChange(req.id, "Declined")}
                      className="rounded-[12px] border border-ink/10 px-3 py-2.5 text-xs font-extrabold text-ink/50 hover:bg-ink/5"
                    >
                      Decline
                    </button>
                  </>
                )}

                {req.status === "Accepted" && (
                  <button
                    type="button"
                    onClick={() => handleStatusChange(req.id, "Fulfilled")}
                    className="w-full rounded-[12px] bg-brand py-2.5 text-xs font-extrabold text-cream shadow-sm hover:bg-brand-dark transition-all flex items-center justify-center gap-1.5"
                  >
                    <Check className="h-4 w-4" /> Mark Dispatched / Fulfilled
                  </button>
                )}

                {req.status === "Fulfilled" && (
                  <div className="flex w-full items-center justify-center gap-1.5 rounded-[12px] bg-[#EAF8D6] py-2 text-xs font-extrabold text-brand">
                    <CheckCircle2 className="h-4 w-4" /> Fulfilled successfully
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
