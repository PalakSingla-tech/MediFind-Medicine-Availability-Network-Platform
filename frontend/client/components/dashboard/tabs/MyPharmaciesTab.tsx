import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  CheckCircle2,
  Clock3,
  Edit2,
  ExternalLink,
  FileCheck,
  MapPin,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import {
  INDIAN_STATES,
  STATE_COUNCILS,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";
import EditPharmacyModal from "../EditPharmacyModal";

interface MyPharmaciesTabProps {
  pharmacies: RegisteredPharmacy[];
  onOpenRegisterModal: () => void;
  onRefresh: () => void;
  onDeletePharmacy: (id: string) => void;
}

export default function MyPharmaciesTab({
  pharmacies,
  onOpenRegisterModal,
  onRefresh,
  onDeletePharmacy,
}: MyPharmaciesTabProps) {
  const [editingPharmacy, setEditingPharmacy] = useState<RegisteredPharmacy | null>(null);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
            Stores & Licences
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
            My Pharmacies
          </h1>
          <p className="mt-1 text-xs font-semibold text-ink/50">
            Manage your registered medical shops, verify licence credentials, and configure shop locations.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenRegisterModal}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" />
          Register new pharmacy
        </button>
      </div>

      {pharmacies.length === 0 ? (
        <section className="rounded-[28px] border border-dashed border-ink/20 bg-white/60 px-6 py-20 text-center sm:px-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[18px] bg-lime text-ink">
            <Building2 className="h-6 w-6" />
          </span>
          <h2 className="mt-6 font-display text-2xl font-extrabold tracking-[-0.06em]">
            No pharmacies registered yet.
          </h2>
          <p className="mx-auto mt-2 max-w-[420px] text-xs font-semibold leading-6 text-ink/50">
            Add your first pharmacy with drug licence and GPS location to list your store on MediFind.
          </p>
          <button
            type="button"
            onClick={onOpenRegisterModal}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand px-6 py-3 text-xs font-extrabold text-cream shadow-md transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" />
            Register pharmacy
          </button>
        </section>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {pharmacies.map((pharmacy) => (
            <article
              key={pharmacy.id}
              className="relative rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm transition-all hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 items-center justify-center rounded-[16px] bg-lime text-ink">
                    <Building2 className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-display text-xl font-extrabold tracking-[-0.05em] text-ink">
                      {pharmacy.name}
                    </h3>
                    <p className="mt-0.5 flex items-center gap-1 text-xs font-bold text-ink/50">
                      <MapPin className="h-3 w-3 text-ink/35" />
                      {pharmacy.shopAddress || pharmacy.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingPharmacy(pharmacy)}
                    className="rounded-full p-2 text-ink/40 transition-colors hover:bg-ink/5 hover:text-ink"
                    title="Edit Pharmacy Details"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePharmacy(pharmacy.id)}
                    className="rounded-full p-2 text-ink/40 transition-colors hover:bg-red-50 hover:text-red-600"
                    title="Remove Pharmacy"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Badges */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-extrabold ${
                    pharmacy.status === "Active"
                      ? "bg-[#EAF8D6] text-brand"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {pharmacy.status === "Active" ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <Clock3 className="h-3 w-3" />
                  )}
                  {pharmacy.status}
                </span>

                {pharmacy.pharmacyType ? (
                  <span className="rounded-full bg-cream px-2.5 py-1 text-[10px] font-extrabold text-ink/65">
                    {pharmacy.pharmacyType}
                  </span>
                ) : null}

                {pharmacy.latitude && pharmacy.longitude ? (
                  <span className="rounded-full bg-brand/10 px-2.5 py-1 text-[10px] font-mono font-bold text-brand">
                    GPS: {pharmacy.latitude.toFixed(4)}, {pharmacy.longitude.toFixed(4)}
                  </span>
                ) : null}
              </div>

              {/* Details Grid */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-ink/10 pt-4 text-xs">
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
                    Drug Licence No.
                  </p>
                  <p className="mt-0.5 font-mono font-bold text-ink">
                    {pharmacy.drugLicenceNumber || pharmacy.registrationNumber}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
                    State Council
                  </p>
                  <p className="mt-0.5 font-bold text-ink truncate">{pharmacy.stateCouncil}</p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
                    Contact Person
                  </p>
                  <p className="mt-0.5 font-bold text-ink">
                    {pharmacy.contactPersonName || "Store Manager"}
                  </p>
                </div>
                <div>
                  <p className="text-[9px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
                    Phone
                  </p>
                  <p className="mt-0.5 font-bold text-ink">{pharmacy.phone}</p>
                </div>
              </div>

              {/* Licence Doc Upload Tag */}
              {pharmacy.drugLicenceDocName && (
                <div className="mt-4 flex items-center gap-2 rounded-[12px] bg-cream/40 px-3 py-2 text-[11px] font-semibold text-ink/60">
                  <FileCheck className="h-3.5 w-3.5 text-brand" />
                  <span>Document verified: {pharmacy.drugLicenceDocName}</span>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* Edit Pharmacy Modal */}
      <EditPharmacyModal
        pharmacy={editingPharmacy}
        isOpen={!!editingPharmacy}
        onClose={() => setEditingPharmacy(null)}
        onSaved={onRefresh}
      />
    </div>
  );
}
