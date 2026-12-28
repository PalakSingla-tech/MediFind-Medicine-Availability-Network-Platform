import { CheckCircle2, Clock, MapPin, Phone, ShieldCheck, X, AlertTriangle } from "lucide-react";
import { type EmergencyRequest, type RegisteredPharmacy, getRegisteredPharmacies } from "@/lib/pharmacy-storage";

interface EmergencyTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  requests: EmergencyRequest[];
  onNewEmergencyClick: () => void;
}

export default function EmergencyTrackerModal({
  isOpen,
  onClose,
  requests,
  onNewEmergencyClick,
}: EmergencyTrackerModalProps) {
  if (!isOpen) return null;

  const pharmacies = getRegisteredPharmacies();
  const pharmacyMap = new Map<string, RegisteredPharmacy>();
  pharmacies.forEach((p) => pharmacyMap.set(p.id, p));

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[88vh] w-full max-w-[620px] overflow-y-auto rounded-[28px] border border-ink/10 bg-cream p-6 text-ink shadow-[0_25px_70px_rgba(16,35,31,0.25)] sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          aria-label="Close emergency tracker"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-ink/5 text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-600 shadow-sm">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <span className="font-mono text-[10px] font-extrabold uppercase tracking-wider text-red-600">
              Live Priority Dispatch
            </span>
            <h2 className="font-display text-2xl font-extrabold text-ink">Emergency Requests Tracker</h2>
          </div>
        </div>

        <p className="mt-2 text-xs font-semibold text-ink/60">
          Track the real-time shelf-check status of your urgent medicine broadcast across partner pharmacies.
        </p>

        {requests.length === 0 ? (
          <div className="my-8 rounded-[22px] border border-ink/10 bg-white p-8 text-center">
            <Clock className="mx-auto h-10 w-10 text-ink/30" />
            <h3 className="mt-3 font-display text-base font-extrabold text-ink">No Active Emergency Requests</h3>
            <p className="mt-1 text-xs text-ink/50">
              If you or a family member need urgent or life-saving medicines, raise an SOS request.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onNewEmergencyClick();
              }}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-700"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Raise Emergency Request
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-4">
            {requests.map((req) => {
              const pharmacy = pharmacyMap.get(req.pharmacyId);
              const isPending = req.status === "Pending";
              const isAccepted = req.status === "Accepted";
              const isFulfilled = req.status === "Fulfilled";

              return (
                <div
                  key={req.id}
                  className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-ink/5 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase text-ink/40">ID: {req.id}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                            req.urgency === "Critical"
                              ? "bg-red-100 text-red-800"
                              : req.urgency === "Urgent"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-blue-100 text-blue-800"
                          }`}
                        >
                          {req.urgency}
                        </span>
                      </div>
                      <h4 className="mt-1 font-display text-lg font-extrabold text-ink">
                        {req.medicineNeeded} ({req.quantity} qty)
                      </h4>
                      <p className="text-xs font-semibold text-ink/50">Dosage: {req.dosage}</p>
                    </div>

                    <div className="text-right">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider ${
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
                      <p className="mt-1 text-[10px] font-semibold text-ink/40">{req.requestedAt}</p>
                    </div>
                  </div>

                  {/* 3-Step Visual Progression */}
                  <div className="my-4 grid grid-cols-3 gap-2 text-center text-[10px] font-extrabold">
                    <div className="rounded-[10px] bg-emerald-50 p-2 text-emerald-800">
                      <span className="block text-emerald-600">✓ Step 1</span>
                      Broadcast Sent
                    </div>
                    <div
                      className={`rounded-[10px] p-2 ${
                        isAccepted || isFulfilled ? "bg-emerald-50 text-emerald-800" : "bg-cream text-ink/40"
                      }`}
                    >
                      <span className="block">{isAccepted || isFulfilled ? "✓" : "•"} Step 2</span>
                      Shelf Verified
                    </div>
                    <div
                      className={`rounded-[10px] p-2 ${
                        isFulfilled ? "bg-emerald-50 text-emerald-800" : "bg-cream text-ink/40"
                      }`}
                    >
                      <span className="block">{isFulfilled ? "✓" : "•"} Step 3</span>
                      Ready / Fulfilled
                    </div>
                  </div>

                  {/* Assigned Pharmacy & Contact */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-cream/60 p-3 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-ink/40">Responding Store</p>
                      <p className="font-extrabold text-ink">{pharmacy?.name || "Local Partner Network"}</p>
                      <p className="text-[11px] text-ink/60">{req.address}</p>
                    </div>

                    {pharmacy?.phone && (
                      <a
                        href={`tel:${pharmacy.phone}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-xs font-extrabold text-cream shadow-sm hover:bg-ink/90"
                      >
                        <Phone className="h-3 w-3 text-lime" />
                        Call Pharmacist
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-ink/10 pt-4">
          <span className="text-xs font-semibold text-ink/50">Need another medicine?</span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNewEmergencyClick();
            }}
            className="rounded-full bg-red-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-red-700"
          >
            + New Emergency Request
          </button>
        </div>
      </div>
    </div>
  );
}
