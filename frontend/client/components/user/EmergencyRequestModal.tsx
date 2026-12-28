import { useState, useEffect, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  MapPin,
  Pill,
  Phone,
  Send,
  User,
  X,
} from "lucide-react";
import {
  addEmergencyRequest,
  getRegisteredPharmacies,
  type EmergencyRequest,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { searchCentralMedicines, type CentralMedicine } from "@/lib/medicine-service";
import { getCurrentUser, getNormalizedUserProfile } from "@/lib/user-auth";
import { userApi } from "@/lib/api";

interface EmergencyRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedPharmacyId?: string;
  prefilledMedicineName?: string;
  onSuccess?: (request: EmergencyRequest) => void;
}

export default function EmergencyRequestModal({
  isOpen,
  onClose,
  preselectedPharmacyId,
  prefilledMedicineName = "",
  onSuccess,
}: EmergencyRequestModalProps) {
  const [patientName, setPatientName] = useState("");
  const [patientPhone, setPatientPhone] = useState("");
  const [medicineNeeded, setMedicineNeeded] = useState(prefilledMedicineName);
  const [dosage, setDosage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [urgency, setUrgency] = useState<"Critical" | "Urgent" | "High">("Urgent");
  const [targetPharmacyId, setTargetPharmacyId] = useState<string>(preselectedPharmacyId || "all");
  const [address, setAddress] = useState("Koramangala 4th Block, Bengaluru");

  // Autocomplete state
  const [medSuggestions, setMedSuggestions] = useState<CentralMedicine[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Success state
  const [submittedRequest, setSubmittedRequest] = useState<EmergencyRequest | null>(null);

  // Auto-fill from UserProfile entity (user-service)
  useEffect(() => {
    if (isOpen) {
      const user = getCurrentUser();
      if (user) {
        const norm = getNormalizedUserProfile(user);
        const name = `${norm.firstName} ${norm.lastName}`.trim();
        if (name) setPatientName(name);
        if (norm.phoneNumber) setPatientPhone(norm.phoneNumber);
        if (norm.address) {
          setAddress(norm.city ? `${norm.address}, ${norm.city}` : norm.address);
        }
      }
    }
  }, [isOpen]);

  const pharmacies: RegisteredPharmacy[] = getRegisteredPharmacies();

  if (!isOpen) return null;

  const handleMedicineChange = async (val: string) => {
    setMedicineNeeded(val);
    if (val.trim().length >= 2) {
      try {
        const results = await searchCentralMedicines(val, { allowFallbackOnFailure: true });
        setMedSuggestions(results.slice(0, 5));
        setShowSuggestions(true);
      } catch {
        setMedSuggestions([]);
      }
    } else {
      setShowSuggestions(false);
    }
  };

  const handleSelectMedicine = (med: CentralMedicine) => {
    setMedicineNeeded(med.name);
    setDosage(med.dosageForm);
    setShowSuggestions(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!patientName || !patientPhone || !medicineNeeded) return;

    const assignedPharmacyId = targetPharmacyId === "all" ? (pharmacies[0]?.id || "default") : targetPharmacyId;
    const selectedPharmacy = pharmacies.find((p) => p.id === assignedPharmacyId);

    const newReq = addEmergencyRequest({
      pharmacyId: assignedPharmacyId,
      patientName,
      patientPhone,
      medicineNeeded,
      dosage: dosage || "Standard Dosage",
      quantity: Number(quantity) || 1,
      urgency,
      distance: selectedPharmacy ? `${selectedPharmacy.location}` : "0.8 km away",
      address,
      prescriptionAttached: false,
    });

    // Also dispatch to emergency-service via user-service on API Gateway
    userApi
      .createEmergency({
        medicineId: 1,
        quantity: Number(quantity) || 1,
        urgency: urgency === "Critical" ? "CRITICAL" : "EMERGENCY",
        notes: `${medicineNeeded} (${dosage || "Standard"}) - Patient: ${patientName}, Phone: ${patientPhone}, Address: ${address}`,
      })
      .catch((err) => {
        console.warn("Gateway emergency dispatch fallback:", err);
      });

    setSubmittedRequest(newReq);
    if (onSuccess) onSuccess(newReq);
  };

  const handleResetAndClose = () => {
    setSubmittedRequest(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        className="relative max-h-[92vh] w-full max-w-[620px] overflow-y-auto rounded-[28px] border border-ink/10 bg-cream p-6 text-ink shadow-[0_25px_70px_rgba(16,35,31,0.25)] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={handleResetAndClose}
          aria-label="Close emergency modal"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-ink/5 text-ink/60 transition-colors hover:bg-ink/10 hover:text-ink"
        >
          <X className="h-5 w-5" />
        </button>

        {submittedRequest ? (
          <div className="py-6 text-center animate-in zoom-in-95 duration-200">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <span className="mt-4 inline-block rounded-full bg-emerald-500/10 px-3 py-1 font-mono text-xs font-bold uppercase tracking-wider text-emerald-700">
              Dispatched to Network
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight">
              Emergency Request Raised!
            </h2>
            <p className="mx-auto mt-2 max-w-[420px] text-sm font-semibold text-ink/60">
              Your request for <strong className="text-ink">{submittedRequest.medicineNeeded}</strong> has
              been broadcast to partner pharmacies. Pharmacists are alerted and will verify stock right away.
            </p>

            <div className="mt-6 rounded-[20px] border border-ink/10 bg-white p-5 text-left shadow-sm">
              <div className="flex items-center justify-between border-b border-ink/10 pb-3">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink/40">Request ID</p>
                  <p className="font-mono text-sm font-extrabold text-brand">{submittedRequest.id}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-800">
                  <Clock className="h-3 w-3 animate-spin" />
                  Status: {submittedRequest.status}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-ink/40">Patient:</span>
                  <p className="font-bold text-ink">{submittedRequest.patientName}</p>
                </div>
                <div>
                  <span className="text-ink/40">Contact:</span>
                  <p className="font-bold text-ink">{submittedRequest.patientPhone}</p>
                </div>
                <div>
                  <span className="text-ink/40">Urgency Level:</span>
                  <p className="font-bold text-red-600">{submittedRequest.urgency}</p>
                </div>
                <div>
                  <span className="text-ink/40">Quantity:</span>
                  <p className="font-bold text-ink">{submittedRequest.quantity} units</p>
                </div>
              </div>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link
                to="/my-requests"
                onClick={handleResetAndClose}
                className="flex-1 rounded-[14px] bg-brand py-3.5 text-center text-xs font-extrabold text-cream shadow-md transition-transform hover:-translate-y-0.5"
              >
                Track Live on My Requests <ArrowRight className="ml-1 inline h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleResetAndClose}
                className="rounded-[14px] border border-ink/10 bg-white px-5 py-3.5 text-xs font-extrabold text-ink transition-colors hover:bg-ink/5"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-red-100 text-red-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-red-600">
                  Priority Action
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
                  Emergency Medicine Request
                </h2>
              </div>
            </div>
            <p className="mt-2 text-xs font-semibold text-ink/55 sm:text-sm">
              Need medicine urgently? Broadcast your requirement to licensed local pharmacies for instant shelf-check and priority handling.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {/* Urgency Level Selector */}
              <div>
                <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                  Urgency Level *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: "Critical", label: "Critical", sub: "Life Saving (< 1 hr)", color: "border-red-500 bg-red-50 text-red-700" },
                    { id: "Urgent", label: "Urgent", sub: "Same Day (< 3 hrs)", color: "border-amber-500 bg-amber-50 text-amber-800" },
                    { id: "High", label: "High", sub: "Within 6-12 hrs", color: "border-brand bg-brand/5 text-brand" },
                  ].map((level) => {
                    const isSelected = urgency === level.id;
                    return (
                      <button
                        key={level.id}
                        type="button"
                        onClick={() => setUrgency(level.id as any)}
                        className={`flex flex-col items-center justify-center rounded-[14px] border-2 p-2.5 text-center transition-all ${
                          isSelected ? `${level.color} shadow-sm ring-1 ring-offset-1` : "border-ink/10 bg-white text-ink/60 hover:border-ink/20"
                        }`}
                      >
                        <span className="text-xs font-extrabold">{level.label}</span>
                        <span className="mt-0.5 text-[9px] font-semibold opacity-75">{level.sub}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Medicine Name & Autocomplete */}
              <div className="relative">
                <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                  Medicine Name & Strength *
                </label>
                <div className="flex items-center gap-2 rounded-[14px] border border-ink/15 bg-white px-3.5 py-2.5 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/10">
                  <Pill className="h-4 w-4 text-ink/35" />
                  <input
                    type="text"
                    required
                    value={medicineNeeded}
                    onChange={(e) => handleMedicineChange(e.target.value)}
                    placeholder="e.g. Humalog KwikPen, Dolo 650, Augmentin"
                    className="w-full bg-transparent text-sm font-bold text-ink outline-none placeholder:text-ink/30"
                  />
                </div>

                {/* Autocomplete Dropdown */}
                {showSuggestions && medSuggestions.length > 0 && (
                  <div className="absolute left-0 right-0 top-full z-20 mt-1 max-h-48 overflow-y-auto rounded-[16px] border border-ink/15 bg-white p-1.5 shadow-xl">
                    <p className="px-3 py-1 font-mono text-[9px] font-bold uppercase tracking-wider text-ink/40">
                      Suggestions from Centralized Catalog
                    </p>
                    {medSuggestions.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectMedicine(item)}
                        className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-xs transition-colors hover:bg-cream"
                      >
                        <div>
                          <span className="font-extrabold text-ink">{item.name}</span>
                          <span className="ml-2 text-[10px] font-semibold text-ink/40">({item.genericName})</span>
                        </div>
                        <span className="rounded-md bg-ink/5 px-2 py-0.5 font-mono text-[10px] text-ink/60">
                          {item.dosageForm}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Dosage & Quantity */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                    Dosage / Form
                  </label>
                  <input
                    type="text"
                    value={dosage}
                    onChange={(e) => setDosage(e.target.value)}
                    placeholder="e.g. 650mg Tablet or 3ml Pen"
                    className="h-11 w-full rounded-[14px] border border-ink/15 bg-white px-3.5 text-xs font-bold text-ink outline-none focus:border-brand"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                    Quantity Needed *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className="h-11 w-full rounded-[14px] border border-ink/15 bg-white px-3.5 text-xs font-bold text-ink outline-none focus:border-brand"
                  />
                </div>
              </div>

              {/* Patient Name & Phone */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                    Patient Name *
                  </label>
                  <div className="flex items-center gap-2 rounded-[14px] border border-ink/15 bg-white px-3.5 py-2.5 focus-within:border-brand">
                    <User className="h-4 w-4 text-ink/35" />
                    <input
                      type="text"
                      required
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      placeholder="e.g. Sunita Deshmukh"
                      className="w-full bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                    Patient Contact Number *
                  </label>
                  <div className="flex items-center gap-2 rounded-[14px] border border-ink/15 bg-white px-3.5 py-2.5 focus-within:border-brand">
                    <Phone className="h-4 w-4 text-ink/35" />
                    <input
                      type="tel"
                      required
                      value={patientPhone}
                      onChange={(e) => setPatientPhone(e.target.value)}
                      placeholder="+91 98450 12345"
                      className="w-full bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/30"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery / Locality Address */}
              <div>
                <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                  Delivery / Pickup Area Address *
                </label>
                <div className="flex items-center gap-2 rounded-[14px] border border-ink/15 bg-white px-3.5 py-2.5 focus-within:border-brand">
                  <MapPin className="h-4 w-4 text-ink/35" />
                  <input
                    type="text"
                    required
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. 14th Main, 4th Block, Koramangala, Bengaluru"
                    className="w-full bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/30"
                  />
                </div>
              </div>

              {/* Target Pharmacy Broadcast Selection */}
              <div>
                <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                  Target Pharmacy
                </label>
                <select
                  value={targetPharmacyId}
                  onChange={(e) => setTargetPharmacyId(e.target.value)}
                  className="h-11 w-full rounded-[14px] border border-ink/15 bg-white px-3.5 text-xs font-bold text-ink outline-none focus:border-brand"
                >
                  <option value="all">⚡ Broadcast to all nearby open pharmacies (Fastest response)</option>
                  {pharmacies.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.location} {p.isOpen24x7 ? "(24x7)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-red-600 text-sm font-extrabold text-white shadow-[0_8px_25px_rgba(220,38,38,0.25)] transition-transform hover:-translate-y-0.5 hover:bg-red-700"
                >
                  <Send className="h-4 w-4" />
                  Dispatch Emergency Request
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
