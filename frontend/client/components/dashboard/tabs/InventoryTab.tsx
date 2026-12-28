import { useState } from "react";
import {
  Boxes,
  CheckCircle2,
  ChevronRight,
  Filter,
  Layers,
  Loader2,
  Pill,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  removeInventoryItem,
  updateInventoryItem,
  type InventoryAlternative,
  type InventoryItem,
} from "@/lib/pharmacy-storage";
import { pharmacyApi, medicineApi } from "@/lib/api";
import AddMedicineModal from "../AddMedicineModal";

interface InventoryTabProps {
  inventory: InventoryItem[];
  selectedPharmacyId: string;
  onRefresh: () => void;
}

const CATEGORIES = [
  "All Categories",
  "Analgesics & Antipyretics",
  "Antibiotics",
  "Cardiac & Hypertension",
  "Gastrointestinal",
  "Diabetes Care",
  "Respiratory",
];

export default function InventoryTab({
  inventory,
  selectedPharmacyId,
  onRefresh,
}: InventoryTabProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [selectedItemForAlternatives, setSelectedItemForAlternatives] =
    useState<InventoryItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [loadingAlternatives, setLoadingAlternatives] = useState(false);
  const [fetchedAlternatives, setFetchedAlternatives] = useState<
    Record<string, InventoryAlternative[]>
  >({});

  const handleOpenAlternatives = async (item: InventoryItem) => {
    setSelectedItemForAlternatives(item);
    if (
      (item.alternatives && item.alternatives.length > 0) ||
      fetchedAlternatives[item.medicineId]
    ) {
      return;
    }

    if (item.medicineId) {
      setLoadingAlternatives(true);
      try {
        const alts = await medicineApi.getGenericAlternatives(item.medicineId);
        if (Array.isArray(alts)) {
          const mapped: InventoryAlternative[] = alts.map((a: any) => ({
            id: String(a.medId || a.id || Math.random()),
            name: a.name || "Alternative Medicine",
            genericName: a.genericName || item.genericName,
            manufacturer: a.manufacturer || "Licensed Pharma",
            price: Number(a.price) || Number(item.price) || 50,
            inStock: true,
          }));
          setFetchedAlternatives((prev) => ({
            ...prev,
            [item.medicineId]: mapped,
          }));
        }
      } catch (err) {
        console.warn("Could not fetch generic alternatives:", err);
      } finally {
        setLoadingAlternatives(false);
      }
    }
  };

  const filtered = inventory.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.genericName.toLowerCase().includes(search.toLowerCase());
    const matchesCat =
      selectedCategory === "All Categories" || item.category === selectedCategory;
    return matchesSearch && matchesCat;
  });

  const handleQuickStock = async (item: InventoryItem, delta: number) => {
    const nextQty = Math.max(0, item.stockQuantity + delta);
    updateInventoryItem({ ...item, stockQuantity: nextQty });
    try {
      await pharmacyApi.updateInventory(item.id, { stockQuantity: nextQty });
    } catch {
      // offline fallback
    }
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    removeInventoryItem(id);
    try {
      await pharmacyApi.deleteInventory(id);
    } catch {
      // offline fallback
    }
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
            Catalogue & Stock
          </span>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
            Medicine Inventory
          </h1>
          <p className="mt-1 text-xs font-semibold text-ink/50">
            Keep medicine stocks accurate, monitor low inventory, and recommend patient alternatives.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
        >
          <Plus className="h-4 w-4" />
          Add medicine
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-ink/10 bg-white p-4 sm:flex-row sm:items-center sm:justify-between shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicine brand or generic composition..."
            className="h-11 w-full rounded-[13px] border border-ink/10 bg-cream/30 pl-10 pr-3 text-xs font-semibold outline-none focus:border-brand"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-ink/40" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-11 rounded-[13px] border border-ink/10 bg-cream/40 px-3 text-xs font-bold text-ink outline-none focus:border-brand"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table of Medicines */}
      <div className="overflow-hidden rounded-[24px] border border-ink/10 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ink/10 bg-cream/40 text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/45">
              <tr>
                <th className="px-5 py-3.5">Medicine & Generic</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Price</th>
                <th className="px-5 py-3.5">Stock Level</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Alternatives / Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10 font-semibold text-ink">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs font-bold text-ink/40">
                    No medicines match your search.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr key={item.id} className="transition-colors hover:bg-cream/20">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-[11px] bg-lime text-ink">
                          <Pill className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="font-extrabold text-ink">{item.name}</p>
                          <p className="text-[11px] font-medium text-ink/45">{item.genericName}</p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span className="rounded-md bg-cream px-2.5 py-1 text-[11px] font-bold text-ink/65">
                        {item.category}
                      </span>
                    </td>

                    <td className="px-5 py-4 font-mono font-bold">
                      ₹{item.price.toFixed(2)}
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleQuickStock(item, -10)}
                          className="h-6 w-6 rounded-md bg-cream text-xs font-bold hover:bg-ink/10"
                          title="Reduce 10"
                        >
                          -
                        </button>
                        <span className="min-w-[32px] text-center font-mono font-bold">
                          {item.stockQuantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleQuickStock(item, 10)}
                          className="h-6 w-6 rounded-md bg-cream text-xs font-bold hover:bg-ink/10"
                          title="Add 10"
                        >
                          +
                        </button>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                          item.status === "In Stock"
                            ? "bg-[#EAF8D6] text-brand"
                            : item.status === "Low Stock"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.status === "In Stock"
                              ? "bg-brand"
                              : item.status === "Low Stock"
                              ? "bg-amber-600"
                              : "bg-red-600"
                          }`}
                        />
                        {item.status}
                      </span>
                    </td>

                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenAlternatives(item)}
                          className="inline-flex items-center gap-1.5 rounded-[10px] border border-ink/10 bg-cream/40 px-2.5 py-1.5 text-[11px] font-extrabold text-ink transition-colors hover:border-brand/30 hover:bg-cream"
                        >
                          <Layers className="h-3.5 w-3.5 text-brand" />
                          <span>
                            Alternatives (
                            {(item.alternatives && item.alternatives.length > 0)
                              ? item.alternatives.length
                              : (fetchedAlternatives[item.medicineId]?.length ?? 0)}
                            )
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="rounded-full p-1.5 text-ink/35 hover:bg-red-50 hover:text-red-600"
                          title="Remove medicine"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alternatives Modal */}
      {selectedItemForAlternatives ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/50 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-[26px] bg-white p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between border-b border-ink/10 pb-4">
              <div>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-brand">
                  Therapeutic & Generic Substitutes
                </span>
                <h3 className="mt-1 font-display text-xl font-extrabold text-ink">
                  Alternatives for {selectedItemForAlternatives.name}
                </h3>
                <p className="text-xs font-semibold text-ink/45">
                  Salt: {selectedItemForAlternatives.genericName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItemForAlternatives(null)}
                className="rounded-full p-1.5 text-ink/40 hover:bg-ink/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 max-h-[380px] space-y-3 overflow-y-auto pr-1">
              {loadingAlternatives ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-brand" />
                  <p className="mt-3 text-xs font-semibold text-ink/60">
                    Finding substitutes matching salt composition "{selectedItemForAlternatives.genericName}"...
                  </p>
                </div>
              ) : (() => {
                const activeAlts =
                  selectedItemForAlternatives.alternatives &&
                  selectedItemForAlternatives.alternatives.length > 0
                    ? selectedItemForAlternatives.alternatives
                    : fetchedAlternatives[selectedItemForAlternatives.medicineId] || [];

                if (activeAlts.length === 0) {
                  return (
                    <div className="rounded-[16px] border border-dashed border-ink/15 p-8 text-center">
                      <p className="text-xs font-semibold text-ink/50">
                        No additional substitute medicines found with the salt composition "
                        {selectedItemForAlternatives.genericName}" in the master medicine database.
                      </p>
                    </div>
                  );
                }

                return activeAlts.map((alt, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-[16px] border border-ink/10 bg-cream/30 p-3.5 transition-colors hover:border-brand/30"
                  >
                    <div>
                      <p className="text-xs font-extrabold text-ink">{alt.name}</p>
                      <p className="text-[10px] font-semibold text-ink/45">
                        Salt: {alt.genericName || selectedItemForAlternatives.genericName} • Mfr: {alt.manufacturer}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-xs font-extrabold text-ink">₹{Number(alt.price).toFixed(2)}</p>
                      <span
                        className={`text-[10px] font-bold ${
                          alt.inStock ? "text-brand" : "text-ink/40"
                        }`}
                      >
                        {alt.inStock ? "✓ In Stock" : "Out of Stock"}
                      </span>
                    </div>
                  </div>
                ));
              })()}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedItemForAlternatives(null)}
                className="rounded-[12px] bg-ink px-5 py-2.5 text-xs font-extrabold text-cream"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Add Medicine to Inventory Modal (Centralized Medicine Service) */}
      <AddMedicineModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        pharmacyId={selectedPharmacyId}
        onAdded={onRefresh}
      />
    </div>
  );
}

