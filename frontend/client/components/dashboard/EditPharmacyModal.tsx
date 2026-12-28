import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  Building2,
  FileCheck,
  FileText,
  MapPin,
  Phone,
  RefreshCw,
  ShieldAlert,
  Upload,
  User,
  X,
  Save,
  Mail,
} from "lucide-react";
import {
  INDIAN_STATES,
  updateRegisteredPharmacy,
  type PharmacyType,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import { pharmacyApi } from "@/lib/api";
import { toast } from "sonner";
import LocationMapPicker from "./LocationMapPicker";

interface EditPharmacyModalProps {
  pharmacy: RegisteredPharmacy | null;
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function EditPharmacyModal({
  pharmacy,
  isOpen,
  onClose,
  onSaved,
}: EditPharmacyModalProps) {
  if (!isOpen || !pharmacy) return null;

  // Editable general fields
  const [name, setName] = useState(pharmacy.name || "");
  const [pharmacyType, setPharmacyType] = useState<PharmacyType>(
    pharmacy.pharmacyType || "Retail Pharmacy"
  );
  const [contactPersonName, setContactPersonName] = useState(
    pharmacy.contactPersonName || ""
  );
  const [phone, setPhone] = useState(pharmacy.phone || "");
  const [email, setEmail] = useState(pharmacy.email || "");
  const [shopAddress, setShopAddress] = useState(
    pharmacy.shopAddress || pharmacy.location || ""
  );
  const [city, setCity] = useState(pharmacy.city || "");
  const [state, setState] = useState(pharmacy.state || "");
  const [pincode, setPincode] = useState(pharmacy.pincode || "");
  const [latitude, setLatitude] = useState(pharmacy.latitude || 12.9716);
  const [longitude, setLongitude] = useState(pharmacy.longitude || 77.5946);
  const [gstin, setGstin] = useState(pharmacy.gstin || "");
  const [responsiblePersonName, setResponsiblePersonName] = useState(
    pharmacy.responsiblePersonName || ""
  );
  const [pharmacistRegNumber, setPharmacistRegNumber] = useState(
    pharmacy.pharmacistRegNumber || ""
  );
  const [description, setDescription] = useState(pharmacy.description || "");

  // License fields
  const [drugLicenceNumber, setDrugLicenceNumber] = useState(
    pharmacy.drugLicenceNumber || pharmacy.registrationNumber || ""
  );
  const [licenceExpiryDate, setLicenceExpiryDate] = useState(
    pharmacy.licenceExpiryDate || ""
  );
  const [licenceDocName, setLicenceDocName] = useState(
    pharmacy.drugLicenceDocName || "drug_licence_verified.pdf"
  );
  const [isReplacingDoc, setIsReplacingDoc] = useState(false);

  // Status tracking
  const initialLicenceNumber = pharmacy.drugLicenceNumber || pharmacy.registrationNumber || "";
  const initialDocName = pharmacy.drugLicenceDocName || "drug_licence_verified.pdf";
  const initialExpiry = pharmacy.licenceExpiryDate || "";

  const isLicenceModified =
    drugLicenceNumber.trim() !== initialLicenceNumber.trim() ||
    licenceDocName !== initialDocName ||
    licenceExpiryDate !== initialExpiry;

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLicenceDocName(file.name);
      setIsReplacingDoc(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // If licence info was changed, mark status under verification for safety/re-verification
    const nextStatus = isLicenceModified ? "Under verification" : pharmacy.status;

    const updatedPharmacy: RegisteredPharmacy = {
      ...pharmacy,
      name: name.trim(),
      pharmacyType,
      contactPersonName: contactPersonName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      shopAddress: shopAddress.trim(),
      city: city.trim(),
      state: state.trim(),
      pincode: pincode.trim(),
      latitude,
      longitude,
      location: city.trim() ? `${city.trim()}, ${state.trim()}` : shopAddress.trim(),
      gstin: gstin.trim(),
      responsiblePersonName: responsiblePersonName.trim(),
      pharmacistRegNumber: pharmacistRegNumber.trim(),
      description: description.trim(),
      drugLicenceNumber: drugLicenceNumber.trim(),
      registrationNumber: drugLicenceNumber.trim(),
      drugLicenceDocName: licenceDocName,
      licenceExpiryDate: licenceExpiryDate.trim(),
      status: nextStatus,
    };

    const typeMap: Record<string, string> = {
      "Retail Pharmacy": "RETAIL",
      "Hospital Pharmacy": "RETAIL",
      "Chain Pharmacy": "RETAIL_AND_WHOLESALE",
      "Wholesale Pharmacy": "WHOLESALE",
      "Retail + Wholesale": "RETAIL_AND_WHOLESALE",
    };
    const backendPharmacyType = typeMap[pharmacyType] || "RETAIL";

    const targetId = pharmacy.id || (pharmacy as any).pharmacyId;
    const latNum = Number(latitude);
    const validLat = !isNaN(latNum) && latNum !== 0 ? latNum : (Number(pharmacy.latitude) || 12.9716);
    const lngNum = Number(longitude);
    const validLng = !isNaN(lngNum) && lngNum !== 0 ? lngNum : (Number(pharmacy.longitude) || 77.5946);
    const validExpiry = licenceExpiryDate && /^\d{4}-\d{2}-\d{2}$/.test(licenceExpiryDate.trim())
      ? licenceExpiryDate.trim()
      : undefined;

    try {
      if (targetId) {
        await pharmacyApi.updatePharmacy(targetId, {
          name: name.trim(),
          pharmacyType: backendPharmacyType,
          contactPersonName: contactPersonName.trim(),
          phone: phone.trim(),
          email: email.trim(),
          address: shopAddress.trim(),
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          latitude: validLat,
          longitude: validLng,
          gstin: gstin.trim() || undefined,
          pharmacistName: responsiblePersonName.trim() || undefined,
          pharmacistRegistrationNumber: pharmacistRegNumber.trim() || undefined,
          description: description.trim() || undefined,
          licenseExpiryDate: validExpiry,
          licenseDocumentUrl: licenceDocName.trim() || undefined,
        });
      }
      updateRegisteredPharmacy(updatedPharmacy);
      toast.success("Pharmacy details updated successfully!");
      onSaved();
      onClose();
    } catch (err: any) {
      console.error("Failed to update pharmacy in database:", err);
      toast.error(err?.message || "Failed to update pharmacy.");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-3 sm:p-5 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative my-6 max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[30px] border border-ink/10 bg-white p-6 sm:p-9 shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 -mt-2 flex items-start justify-between border-b border-ink/10 bg-white pb-4 pt-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-brand">
                Pharmacy Configuration
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[9px] font-extrabold ${
                  pharmacy.status === "Active"
                    ? "bg-[#EAF8D6] text-brand"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {pharmacy.status}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-[-0.05em]">
              Edit Pharmacy Details
            </h2>
            <p className="mt-0.5 text-xs font-semibold text-ink/50">
              Update store info, licence documents, and pinpoint GPS location on the map.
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-7 text-xs">
          {/* Section 1: Basic Information */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-ink">
              <Building2 className="h-4 w-4 text-brand" />
              Store Information
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">
                  Pharmacy / Medical Shop Name *
                </span>
                <input
                  required
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>

              <div>
                <span className="mb-1.5 block font-bold text-ink/60">Pharmacy Type *</span>
                <select
                  value={pharmacyType}
                  onChange={(e) => setPharmacyType(e.target.value as PharmacyType)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                >
                  <option value="Retail Pharmacy">Retail Pharmacy</option>
                  <option value="Wholesale Pharmacy">Wholesale Pharmacy</option>
                  <option value="Retail + Wholesale">Retail + Wholesale</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">GSTIN (Optional)</span>
                <input
                  type="text"
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="e.g. 29AAAAA0000A1Z5"
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 font-mono font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">
                  Pharmacy Description (Optional)
                </span>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. 24x7 emergency medicine, home delivery in 2 km"
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>
          </div>

          {/* Section 2: Licence & Documentation (Highlighted Notice) */}
          <div className="space-y-4 rounded-[22px] border border-amber-200 bg-amber-50/40 p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0" />
                <h3 className="font-display text-sm font-extrabold uppercase tracking-wide text-amber-950">
                  Licence Information & Documentation
                </h3>
              </div>
              {isLicenceModified && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800 animate-pulse">
                  Requires Re-Verification
                </span>
              )}
            </div>

            {/* Re-verification Warning Alert */}
            <div className="rounded-[14px] border border-amber-200 bg-white/90 p-3.5 text-[11px] font-semibold text-amber-900 leading-relaxed">
              <span className="font-extrabold">Notice:</span> Changing your Drug Licence Number,
              Licence Expiry Date, or Document may require admin & state council re-verification
              before newly updated credentials reflect publicly on search.
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/70">
                  Drug Licence Number *
                </span>
                <input
                  required
                  type="text"
                  value={drugLicenceNumber}
                  onChange={(e) => setDrugLicenceNumber(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-white px-3 font-mono font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/70">
                  Licence Expiry Date
                </span>
                <input
                  type="date"
                  value={licenceExpiryDate}
                  onChange={(e) => setLicenceExpiryDate(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-white px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            {/* Document Details & Replace Document Option */}
            <div className="rounded-[16px] border border-ink/10 bg-white p-3.5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-ink/40">
                    Uploaded Drug Licence Document
                  </span>
                  <div className="mt-1 flex items-center gap-2">
                    <FileCheck className="h-4 w-4 text-brand" />
                    <span className="font-bold text-ink">{licenceDocName}</span>
                    <span className="rounded bg-brand/10 px-1.5 py-0.5 text-[9px] font-black text-brand">
                      PDF / Image
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsReplacingDoc(!isReplacingDoc)}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-ink/15 bg-cream/40 px-3 py-1.5 text-[11px] font-extrabold text-ink hover:bg-cream active:scale-95 transition-all"
                >
                  <RefreshCw className="h-3.5 w-3.5 text-brand" />
                  {isReplacingDoc ? "Cancel" : "Replace Document"}
                </button>
              </div>

              {/* Upload Input for Replace Document */}
              {isReplacingDoc && (
                <div className="mt-3.5 border-t border-ink/10 pt-3">
                  <label className="flex h-14 cursor-pointer items-center justify-between rounded-[12px] border border-dashed border-brand/50 bg-brand/5 px-4 hover:bg-brand/10 transition-colors">
                    <div className="flex items-center gap-2.5 text-xs font-bold text-brand">
                      <Upload className="h-4 w-4 shrink-0" />
                      <span>Choose new licence file (PDF, JPG, PNG)</span>
                    </div>
                    <input
                      type="file"
                      accept=".pdf,image/*"
                      onChange={handleDocUpload}
                      className="hidden"
                    />
                    <span className="rounded-[8px] bg-brand px-3 py-1 text-[11px] font-black text-white shadow-xs">
                      Browse File
                    </span>
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Section 3: Contact & Responsible Pharmacist */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-ink">
              <User className="h-4 w-4 text-brand" />
              Contact & Staff Details
            </h3>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">Contact Person Name *</span>
                <input
                  required
                  type="text"
                  value={contactPersonName}
                  onChange={(e) => setContactPersonName(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">Phone Number *</span>
                <input
                  required
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">Email Address</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">
                  Pharmacist / Responsible Person Name (Optional)
                </span>
                <input
                  type="text"
                  value={responsiblePersonName}
                  onChange={(e) => setResponsiblePersonName(e.target.value)}
                  placeholder="e.g. Dr. Priya Nair, B.Pharm"
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">
                  Pharmacist Registration Number (Optional)
                </span>
                <input
                  type="text"
                  value={pharmacistRegNumber}
                  onChange={(e) => setPharmacistRegNumber(e.target.value)}
                  placeholder="e.g. KA-PH-2024-9182"
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 font-mono font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>
          </div>

          {/* Section 4: Address & Interactive Location Map */}
          <div className="space-y-4">
            <h3 className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide text-ink">
              <MapPin className="h-4 w-4 text-brand" />
              Shop Address & Location
            </h3>

            <label className="block">
              <span className="mb-1.5 block font-bold text-ink/60">Shop Address *</span>
              <input
                required
                type="text"
                value={shopAddress}
                onChange={(e) => setShopAddress(e.target.value)}
                placeholder="e.g. #42, 100 Feet Road, 2nd Stage, Indiranagar"
                className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
              />
            </label>

            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">City *</span>
                <input
                  required
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                />
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">State *</span>
                <select
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 text-xs font-semibold outline-none focus:border-brand"
                >
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block font-bold text-ink/60">Pincode *</span>
                <input
                  required
                  type="text"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  className="h-11 w-full rounded-[12px] border border-ink/10 bg-cream/30 px-3 font-mono font-semibold outline-none focus:border-brand"
                />
              </label>
            </div>

            {/* Interactive Location Map - Automatic lat/lng without manual typing */}
            <div className="rounded-[20px] border border-ink/10 bg-cream/20 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-extrabold text-ink text-xs">
                  Pinpoint Pharmacy Location on Map
                </span>
                <span className="text-[10px] font-semibold text-ink/40">
                  Click map or drag marker to update GPS
                </span>
              </div>

              <LocationMapPicker
                latitude={latitude}
                longitude={longitude}
                onChange={(lat, lng) => {
                  setLatitude(lat);
                  setLongitude(lng);
                }}
                addressQuery={`${shopAddress} ${city} ${state}`}
                hideManualInputs={true}
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="sticky bottom-0 -mb-2 flex items-center justify-end gap-3 border-t border-ink/10 bg-white pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] border border-ink/10 px-5 py-2.5 font-extrabold text-ink hover:bg-cream transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-[12px] bg-brand px-6 py-2.5 font-extrabold text-cream shadow-sm hover:bg-brand-dark active:scale-95 transition-all"
            >
              <Save className="h-4 w-4" />
              Save Pharmacy Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
