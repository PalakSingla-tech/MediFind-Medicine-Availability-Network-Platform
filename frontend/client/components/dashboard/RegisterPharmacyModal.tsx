import { useState, type FormEvent } from "react";
import {
  Building2,
  FileCheck,
  FileText,
  MapPin,
  Phone,
  ShieldCheck,
  Upload,
  User,
  X,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";
import {
  addRegisteredPharmacy,
  INDIAN_STATES,
  STATE_COUNCILS,
  getCouncilForState,
  type PharmacyType,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { pharmacyApi } from "@/lib/api";
import { getAuthUserId } from "@/lib/gateway-client";
import LocationMapPicker from "./LocationMapPicker";

interface RegisterPharmacyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRegistered: (pharmacy: RegisteredPharmacy) => void;
  ownerEmail?: string;
  defaultContactName?: string;
  defaultPhone?: string;
}

export default function RegisterPharmacyModal({
  isOpen,
  onClose,
  onRegistered,
  ownerEmail,
  defaultContactName = "",
  defaultPhone = "",
}: RegisterPharmacyModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Basic Information & Licensing
  const [name, setName] = useState("");
  const [pharmacyType, setPharmacyType] = useState<PharmacyType>("Retail Pharmacy");
  const [drugLicenceNumber, setDrugLicenceNumber] = useState("");
  const [licenceDocName, setLicenceDocName] = useState("");
  const [licenceExpiryDate, setLicenceExpiryDate] = useState("");
  const [gstin, setGstin] = useState("");

  // Step 2: Contact & Pharmacist Details
  const [contactPersonName, setContactPersonName] = useState(defaultContactName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(ownerEmail || "");
  const [responsiblePersonName, setResponsiblePersonName] = useState("");
  const [pharmacistRegNumber, setPharmacistRegNumber] = useState("");
  const [stateCouncil, setStateCouncil] = useState("");
  const [description, setDescription] = useState("");

  // Step 3: Address & Exact Geo-Location
  const [shopAddress, setShopAddress] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [pincode, setPincode] = useState("");
  const [latitude, setLatitude] = useState(12.9716);
  const [longitude, setLongitude] = useState(77.5946);

  const [formError, setFormError] = useState("");

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLicenceDocName(file.name);
    }
  };

  const handleNextStep = (e: FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (step === 1) {
      if (!name.trim()) {
        setFormError("Please enter the Pharmacy / Medical Shop Name.");
        return;
      }
      if (!drugLicenceNumber.trim()) {
        setFormError("Please enter the Drug Licence Number.");
        return;
      }
      if (!licenceDocName) {
        setFormError("Please upload your Drug Licence Document (PDF or Image).");
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!contactPersonName.trim()) {
        setFormError("Please enter the Contact Person Name.");
        return;
      }
      if (!phone.trim()) {
        setFormError("Please enter the Phone Number.");
        return;
      }
      if (!stateCouncil.trim()) {
        setFormError("Please select your State Pharmacy Council.");
        return;
      }
      setStep(3);
    }
  };

  const handleFinalSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError("");

    if (!shopAddress.trim()) {
      setFormError("Please enter the Shop Address.");
      return;
    }
    if (!city.trim() || !state.trim() || !pincode.trim()) {
      setFormError("Please enter City, State, and Pincode.");
      return;
    }
    if (!latitude || !longitude) {
      setFormError("Please select the Pharmacy Location on the map or use device location.");
      return;
    }

    // Call Gateway pharmacy-service registration directly to database
    try {
      const currentUserId = getAuthUserId();
      const typeMap: Record<string, string> = {
        "Retail Pharmacy": "RETAIL",
        "Hospital Pharmacy": "RETAIL",
        "Chain Pharmacy": "RETAIL_AND_WHOLESALE",
        "Wholesale Pharmacy": "WHOLESALE",
      };
      const backendPharmacyType = typeMap[pharmacyType] || "RETAIL";

      await pharmacyApi.registerPharmacy({
        name: name.trim(),
        pharmacyType: backendPharmacyType,
        licenseNumber: drugLicenceNumber.trim(),
        licenseExpiryDate: licenceExpiryDate.trim() || "2028-12-31",
        licenseDocumentUrl: licenceDocName.trim() || undefined,
        gstin: gstin.trim() || undefined,
        contactPersonName: contactPersonName.trim() || name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        pharmacistName: responsiblePersonName.trim() || contactPersonName.trim() || name.trim(),
        pharmacistRegistrationNumber: pharmacistRegNumber.trim() || "PHARM-" + Math.floor(1000 + Math.random() * 9000),
        description: description.trim() || "Licensed medical store providing genuine medications.",
        address: shopAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim() || "560034",
        latitude: Number(latitude) || 12.9716,
        longitude: Number(longitude) || 77.5946,
        ownerId: currentUserId || undefined,
      });

      onRegistered({
        id: "",
        name: name.trim(),
        pharmacyType,
        drugLicenceNumber: drugLicenceNumber.trim(),
        drugLicenceDocName: licenceDocName,
        licenceExpiryDate: licenceExpiryDate.trim(),
        gstin: gstin.trim(),
        contactPersonName: contactPersonName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        responsiblePersonName: responsiblePersonName.trim(),
        pharmacistRegNumber: pharmacistRegNumber.trim(),
        stateCouncil,
        description: description.trim(),
        shopAddress: shopAddress.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        latitude,
        longitude,
        location: `${city.trim()}, ${state.trim()}`,
        registrationNumber: drugLicenceNumber.trim(),
        ownerEmail,
        isVerified: false,
        status: "Under verification",
        registeredAt: "Recently",
      } as RegisteredPharmacy);
      onClose();
    } catch (e: any) {
      console.error("Could not register pharmacy in database:", e);
      setFormError(e?.message || "Could not register pharmacy in database. Please verify your connection.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative my-6 w-full max-w-2xl rounded-[30px] border border-ink/10 bg-white p-6 sm:p-9 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-ink/10 pb-5">
          <div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-brand">
              New Pharmacy Onboarding
            </span>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.05em]">
              Register your pharmacy
            </h2>
            <p className="mt-1 text-xs font-semibold text-ink/50">
              Complete these 3 simple steps to connect your medicine inventory with nearby patients.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-ink/40 transition-colors hover:bg-ink/5 hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Step Progression Tabs */}
        <div className="mt-6 flex items-center justify-between gap-2 border-b border-ink/10 pb-4">
          {[
            { num: 1, title: "1. Licence & Type" },
            { num: 2, title: "2. Contact & Staff" },
            { num: 3, title: "3. Address & Map" },
          ].map((item) => (
            <div
              key={item.num}
              className={`flex items-center gap-2 text-xs font-extrabold ${
                step === item.num
                  ? "text-brand"
                  : step > item.num
                  ? "text-ink"
                  : "text-ink/35"
              }`}
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
                  step === item.num
                    ? "bg-brand text-cream"
                    : step > item.num
                    ? "bg-lime text-ink"
                    : "bg-cream text-ink/40"
                }`}
              >
                {step > item.num ? "✓" : item.num}
              </span>
              <span className="hidden sm:inline">{item.title}</span>
            </div>
          ))}
        </div>

        {formError ? (
          <div className="mt-4 rounded-[12px] bg-red-50 p-3 text-xs font-bold text-red-600">
            {formError}
          </div>
        ) : null}

        {/* Multi-Step Forms */}
        {step === 1 && (
          <form onSubmit={handleNextStep} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                Pharmacy / Medical Shop Name *
              </span>
              <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                <Building2 className="h-4 w-4 shrink-0 text-ink/35" />
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Sahyadri Pharmacy & Medicos"
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                />
              </span>
            </label>

            <div>
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                Pharmacy Type *
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(["Retail Pharmacy", "Wholesale Pharmacy", "Retail + Wholesale"] as PharmacyType[]).map(
                  (type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setPharmacyType(type)}
                      className={`flex items-center justify-center rounded-[13px] border p-3 text-xs font-extrabold transition-all ${
                        pharmacyType === type
                          ? "border-brand bg-brand text-cream shadow-sm"
                          : "border-ink/10 bg-cream/40 text-ink/65 hover:border-ink/25"
                      }`}
                    >
                      {type}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Drug Licence Number *
                </span>
                <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-ink/35" />
                  <input
                    required
                    type="text"
                    value={drugLicenceNumber}
                    onChange={(e) => setDrugLicenceNumber(e.target.value)}
                    placeholder="e.g. 20B/21B KA-BNG-8912"
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm font-mono font-semibold outline-none placeholder:text-ink/30"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Licence Expiry Date
                </span>
                <input
                  type="date"
                  value={licenceExpiryDate}
                  onChange={(e) => setLicenceExpiryDate(e.target.value)}
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {/* Document upload */}
              <div>
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Drug Licence Document * (PDF / Image)
                </span>
                <label className="flex h-12 cursor-pointer items-center justify-between rounded-[13px] border border-dashed border-ink/20 bg-cream/30 px-3.5 transition-colors hover:border-brand">
                  <div className="flex items-center gap-2 truncate text-xs font-bold text-ink/65">
                    {licenceDocName ? (
                      <>
                        <FileCheck className="h-4 w-4 text-brand shrink-0" />
                        <span className="truncate text-brand">{licenceDocName}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 text-ink/40 shrink-0" />
                        <span>Upload licence (PDF, JPG, PNG)</span>
                      </>
                    )}
                  </div>
                  <input
                    type="file"
                    accept=".pdf,image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <span className="rounded-md bg-ink/5 px-2 py-1 text-[10px] font-extrabold text-ink/60">
                    Browse
                  </span>
                </label>
              </div>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  GSTIN (Optional)
                </span>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 29AAAAA0000A1Z5"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-mono font-semibold outline-none focus:border-brand placeholder:text-ink/30"
                />
              </label>
            </div>

            <div className="flex justify-end pt-4">
              <button
                type="submit"
                className="group flex h-12 items-center gap-2 rounded-[13px] bg-brand px-6 text-sm font-extrabold text-cream shadow-sm transition-all hover:bg-brand-dark"
              >
                Continue to Contact Details
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleNextStep} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Contact Person Name *
                </span>
                <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                  <User className="h-4 w-4 shrink-0 text-ink/35" />
                  <input
                    required
                    type="text"
                    value={contactPersonName}
                    onChange={(e) => setContactPersonName(e.target.value)}
                    placeholder="e.g. Rajesh Sharma"
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                  />
                </span>
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Phone Number *
                </span>
                <span className="flex items-center gap-3 rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 transition-colors focus-within:border-brand">
                  <Phone className="h-4 w-4 shrink-0 text-ink/35" />
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-12 min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-ink/30"
                  />
                </span>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Email Address
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="pharmacy@example.com"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand placeholder:text-ink/30"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  State Pharmacy Council *
                </span>
                <select
                  required
                  value={stateCouncil}
                  onChange={(e) => {
                    const selected = e.target.value;
                    setStateCouncil(selected);
                    const matchedState = INDIAN_STATES.find((st) => selected.toLowerCase().includes(st.toLowerCase()));
                    if (matchedState) {
                      setState(matchedState);
                    }
                  }}
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand"
                >
                  <option value="" disabled>
                    Select State Pharmacy Council...
                  </option>
                  {STATE_COUNCILS.map((council) => (
                    <option key={council} value={council}>
                      {council}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Pharmacist / Responsible Person Name (Optional)
                </span>
                <input
                  type="text"
                  value={responsiblePersonName}
                  onChange={(e) => setResponsiblePersonName(e.target.value)}
                  placeholder="e.g. Dr. Priya Nair, B.Pharm"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand placeholder:text-ink/30"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Pharmacist Registration Number (Optional)
                </span>
                <input
                  type="text"
                  value={pharmacistRegNumber}
                  onChange={(e) => setPharmacistRegNumber(e.target.value)}
                  placeholder="e.g. KA-PH-2024-9182"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-mono font-semibold outline-none focus:border-brand placeholder:text-ink/30"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                Pharmacy Description (Optional)
              </span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. 24x7 emergency medicine availability, home delivery in 2 km, chronic disease management stock..."
                className="w-full rounded-[13px] border border-ink/10 bg-cream/40 p-3.5 text-sm font-semibold outline-none focus:border-brand placeholder:text-ink/30"
              />
            </label>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex h-12 items-center gap-2 rounded-[13px] border border-ink/10 px-5 text-sm font-extrabold text-ink transition-colors hover:bg-cream"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="submit"
                className="group flex h-12 items-center gap-2 rounded-[13px] bg-brand px-6 text-sm font-extrabold text-cream shadow-sm transition-all hover:bg-brand-dark"
              >
                Continue to Address & Map
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </button>
            </div>
          </form>
        )}

        {step === 3 && (
          <form onSubmit={handleFinalSubmit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                Shop Address *
              </span>
              <input
                required
                type="text"
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="e.g. #42, 100 Feet Road, 2nd Stage, Indiranagar"
                className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand placeholder:text-ink/30"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  City *
                </span>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Bengaluru"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  State *
                </span>
                <select
                  required
                  value={state}
                  onChange={(e) => {
                    const chosenState = e.target.value;
                    setState(chosenState);
                    setStateCouncil(getCouncilForState(chosenState));
                  }}
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3 text-sm font-semibold outline-none focus:border-brand"
                >
                  <option value="" disabled>
                    Select State...
                  </option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                  Pincode *
                </span>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="e.g. 560038"
                  className="h-12 w-full rounded-[13px] border border-ink/10 bg-cream/40 px-3.5 text-sm font-mono font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            {/* Interactive Map Picker */}
            <div className="pt-2">
              <span className="mb-2 block text-[11px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
                Pharmacy Location * (Latitude & Longitude)
              </span>
              <LocationMapPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                addressQuery={`${shopAddress} ${city} ${state}`}
              />
            </div>

            <div className="flex justify-between pt-4">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex h-12 items-center gap-2 rounded-[13px] border border-ink/10 px-5 text-sm font-extrabold text-ink transition-colors hover:bg-cream"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="submit"
                className="group flex h-12 items-center gap-2 rounded-[13px] bg-brand px-7 text-sm font-extrabold text-cream shadow-md transition-all hover:bg-brand-dark"
              >
                Complete Registration
                <CheckCircle2 className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
