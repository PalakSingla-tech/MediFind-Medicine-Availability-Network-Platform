import React, { useState, useEffect, useRef } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Info,
  Loader2,
  Lock,
  Pill,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  searchCentralMedicines,
  type CentralMedicine,
} from "@/lib/medicine-service";
import { addInventoryItem } from "@/lib/pharmacy-storage";
import { pharmacyApi, medicineApi } from "@/lib/api";

interface AddMedicineModalProps {
  isOpen: boolean;
  onClose: () => void;
  pharmacyId: string;
  onAdded: () => void;
}

export default function AddMedicineModal({
  isOpen,
  onClose,
  pharmacyId,
  onAdded,
}: AddMedicineModalProps) {
  // Centralized search states
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CentralMedicine[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Selected centralized medicine
  const [selectedMedicine, setSelectedMedicine] = useState<CentralMedicine | null>(null);

  // Pharmacy-specific editable fields
  const [sellingPrice, setSellingPrice] = useState<string>("50");
  const [stockQuantity, setStockQuantity] = useState<string>("100");
  const [minThreshold, setMinThreshold] = useState<string>("20");

  // Submission & validation state
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Reset form when modal opens or closes
  useEffect(() => {
    if (isOpen) {
      setSearchQuery("");
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(null);
      setHasSearched(false);
      setIsDropdownOpen(false);
      setSelectedMedicine(null);
      setSellingPrice("50");
      setStockQuantity("100");
      setMinThreshold("20");
      setValidationErrors({});
      setIsSubmitting(false);
      setSubmitSuccess(false);
      setSubmitError(null);
    }
  }, [isOpen]);

  // Click outside listener for search dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Debounced API search when query has at least 2 characters
  useEffect(() => {
    const trimmed = searchQuery.trim();

    if (selectedMedicine && trimmed === selectedMedicine.name) {
      // Input matches currently selected medicine, don't re-trigger search
      return;
    }

    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      setSearchError(null);
      setHasSearched(false);
      setIsDropdownOpen(false);
      return;
    }

    // Cancel any previous pending request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsSearching(true);
    setSearchError(null);
    setIsDropdownOpen(true);

    const timer = setTimeout(async () => {
      try {
        const results = await searchCentralMedicines(trimmed, {
          signal: controller.signal,
          allowFallbackOnFailure: true,
        });
        setSearchResults(results);
        setHasSearched(true);
        setSearchError(null);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          setSearchError(
            err.message ||
              "Failed to fetch medicine results from centralized medicine-service."
          );
          setSearchResults([]);
          setHasSearched(true);
        }
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, selectedMedicine]);

  const handleSelectMedicine = (med: CentralMedicine) => {
    setSelectedMedicine(med);
    setSearchQuery(med.name);
    setIsDropdownOpen(false);
    setSearchError(null);
    // Clear any previous selection validation error
    setValidationErrors((prev) => {
      const copy = { ...prev };
      delete copy.medicine;
      return copy;
    });
  };

  const handleClearSelectedMedicine = () => {
    setSelectedMedicine(null);
    setSearchQuery("");
    setSearchResults([]);
    setHasSearched(false);
    setIsDropdownOpen(false);
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!selectedMedicine || !selectedMedicine.id) {
      errors.medicine = "Please search and select a medicine from the centralized catalog.";
    }

    // Selling Price validation: positive number
    const numPrice = Number(sellingPrice);
    if (!sellingPrice.trim() || isNaN(numPrice) || numPrice <= 0) {
      errors.price = "Selling price is required and must be greater than ₹0.";
    }

    // Stock Quantity validation: non-negative integer
    const numStock = Number(stockQuantity);
    if (
      !stockQuantity.trim() ||
      isNaN(numStock) ||
      numStock < 0 ||
      !Number.isInteger(numStock)
    ) {
      errors.stock = "Stock quantity is required and must be a non-negative integer (0, 1, 2, ...).";
    }

    // Minimum Alert Threshold validation: non-negative integer
    const numThreshold = Number(minThreshold);
    if (
      !minThreshold.trim() ||
      isNaN(numThreshold) ||
      numThreshold < 0 ||
      !Number.isInteger(numThreshold)
    ) {
      errors.minThreshold =
        "Minimum alert threshold is required and must be a non-negative integer.";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!validateForm()) {
      return;
    }

    if (!selectedMedicine) return;

    setIsSubmitting(true);

    try {
      // Simulate small async submission delay for visual feedback
      await new Promise((resolve) => setTimeout(resolve, 350));

      // Attempt Gateway call to pharmacy-service
      try {
        await pharmacyApi.addInventory({
          medicineId: Number(selectedMedicine.id),
          medicineName: selectedMedicine.name,
          quantity: Number(stockQuantity),
          price: Number(sellingPrice),
          minAlertThreshold: Number(minThreshold),
        });
      } catch (gatewayErr: any) {
        console.error("Failed to post inventory to Gateway:", gatewayErr);
        setSubmitError(
          gatewayErr.message ||
            "Failed to save medicine to database. Please ensure your pharmacy is registered and active."
        );
        setIsSubmitting(false);
        return;
      }

      // Fetch matching generic alternatives for this medicine so cache and local storage have them
      let fetchedAlts: any[] = [];
      try {
        const alts = await medicineApi.getGenericAlternatives(selectedMedicine.id);
        if (Array.isArray(alts)) {
          fetchedAlts = alts.map((a: any) => ({
            id: String(a.medId || a.id || Math.random()),
            name: a.name,
            genericName: a.genericName,
            manufacturer: a.manufacturer,
            price: Number(a.price) || Number(sellingPrice),
            inStock: true,
          }));
        }
      } catch {
        // non-blocking
      }

      addInventoryItem({
        pharmacyId: pharmacyId || "default",
        medicineId: selectedMedicine.id,
        name: selectedMedicine.name,
        genericName: selectedMedicine.genericName,
        category: selectedMedicine.category,
        dosageForm: selectedMedicine.dosageForm || "Tablet",
        manufacturer: selectedMedicine.manufacturer,
        price: Number(sellingPrice),
        stockQuantity: Number(stockQuantity),
        minThreshold: Number(minThreshold),
        alternatives: fetchedAlts,
      });

      setSubmitSuccess(true);
      onAdded();

      // Auto close after showing success message briefly
      setTimeout(() => {
        onClose();
      }, 1100);
    } catch (err: any) {
      setSubmitError(
        err.message || "Failed to save medicine to inventory. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl rounded-[28px] bg-white p-6 sm:p-8 shadow-2xl transition-all">
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-ink/10 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-lime text-ink">
                <Pill className="h-4 w-4" />
              </span>
              <h3 className="font-display text-xl font-extrabold text-ink">
                Add Medicine to Inventory
              </h3>
            </div>
            <p className="mt-1 text-xs font-semibold text-ink/50">
              Select verified drug specifications from your centralized medicine service.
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

        {/* Success Banner */}
        {submitSuccess && (
          <div className="mt-4 flex items-center gap-2.5 rounded-[14px] bg-[#EAF8D6] px-4 py-3 text-xs font-bold text-brand shadow-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
            <span>
              <strong>{selectedMedicine?.name}</strong> successfully added to your inventory!
            </span>
          </div>
        )}

        {/* Submit Error Banner */}
        {submitError && (
          <div className="mt-4 flex items-center gap-2.5 rounded-[14px] bg-red-50 px-4 py-3 text-xs font-bold text-red-700 shadow-sm">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{submitError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4 text-xs">
          {/* 1. MEDICINE SEARCH SECTION */}
          <div ref={searchContainerRef} className="relative">
            <label className="block">
              <div className="flex items-center justify-between pb-1">
                <span className="font-bold text-ink/70">
                  Search Centralized Medicine <span className="text-red-500">*</span>
                </span>
                {selectedMedicine && (
                  <button
                    type="button"
                    onClick={handleClearSelectedMedicine}
                    className="text-[11px] font-extrabold text-brand hover:underline"
                  >
                    Change Medicine
                  </button>
                )}
              </div>

              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (selectedMedicine && e.target.value !== selectedMedicine.name) {
                      setSelectedMedicine(null);
                    }
                  }}
                  onFocus={() => {
                    if (searchQuery.trim().length >= 2) {
                      setIsDropdownOpen(true);
                    }
                  }}
                  placeholder="Type at least 2 characters (e.g. Dolo, Paracetamol, Augmentin)..."
                  className={`h-11 w-full rounded-[13px] border bg-cream/30 pl-10 pr-10 text-xs font-semibold outline-none transition-colors ${
                    validationErrors.medicine
                      ? "border-red-400 focus:border-red-500"
                      : selectedMedicine
                      ? "border-brand/40 bg-brand/5 focus:border-brand"
                      : "border-ink/10 focus:border-brand"
                  }`}
                  disabled={isSubmitting || submitSuccess}
                />

                {/* Right Indicator (Spinner / Clear / Selected badge) */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                  {isSearching ? (
                    <Loader2 className="h-4 w-4 animate-spin text-brand" />
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={handleClearSelectedMedicine}
                      className="rounded-full p-1 text-ink/40 hover:bg-ink/10 hover:text-ink"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  ) : null}
                </div>
              </div>
            </label>

            {validationErrors.medicine && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] font-bold text-red-600">
                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                {validationErrors.medicine}
              </p>
            )}

            {/* Dropdown Results List */}
            {isDropdownOpen && searchQuery.trim().length >= 2 && !selectedMedicine && (
              <div className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-64 overflow-y-auto rounded-[16px] border border-ink/10 bg-white p-2 shadow-xl ring-1 ring-ink/5">
                {isSearching ? (
                  <div className="flex items-center justify-center gap-2.5 py-6 text-ink/50">
                    <Loader2 className="h-4 w-4 animate-spin text-brand" />
                    <span className="text-xs font-bold">
                      Fetching from centralized medicine service...
                    </span>
                  </div>
                ) : searchError ? (
                  <div className="rounded-[12px] bg-red-50 p-3 text-red-700">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                      <div>
                        <p className="text-[11px] font-extrabold">API Connection Notice</p>
                        <p className="mt-0.5 text-[10px] font-medium leading-relaxed opacity-90">
                          {searchError}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : searchResults.length === 0 && hasSearched ? (
                  <div className="py-6 text-center text-ink/40">
                    <p className="text-xs font-bold">No centralized medicines found</p>
                    <p className="mt-0.5 text-[10px]">
                      No results matching "{searchQuery}". Try generic salt name or alternative spelling.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <div className="px-2 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/40">
                      Central Registry Matches ({searchResults.length})
                    </div>
                    {searchResults.map((med) => (
                      <button
                        key={med.id}
                        type="button"
                        onClick={() => handleSelectMedicine(med)}
                        className="group w-full rounded-[12px] p-2.5 text-left transition-all hover:bg-cream/60 focus:bg-cream/70 focus:outline-none"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-extrabold text-ink group-hover:text-brand">
                              {med.name}
                            </p>
                            <p className="mt-0.5 text-[11px] font-medium text-ink/60">
                              <span className="font-bold text-ink/40">Salt: </span>
                              {med.genericName}
                            </p>
                            <p className="mt-0.5 text-[10px] font-semibold text-ink/45">
                              <span className="font-bold text-ink/35">Mfr: </span>
                              {med.manufacturer}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {med.dosageForm && (
                              <span className="rounded-[8px] bg-brand/10 px-2 py-0.5 text-[10px] font-extrabold text-brand">
                                {med.dosageForm}
                              </span>
                            )}
                            <span className="text-[9px] font-bold text-ink/40">
                              {med.category}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. SELECTED MEDICINE DETAILS (READ-ONLY) */}
          {selectedMedicine && (
            <div className="rounded-[20px] border border-brand/20 bg-brand/[0.03] p-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-brand/10 pb-2.5">
                <div className="flex items-center gap-1.5 text-brand">
                  <Lock className="h-3.5 w-3.5" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.08em]">
                    Centralized Medicine Details (Read-Only)
                  </span>
                </div>
                <span className="rounded-full bg-[#EAF8D6] px-2.5 py-0.5 text-[10px] font-extrabold text-brand">
                  Verified by Central Service
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                    Medicine Name
                  </span>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={selectedMedicine.name}
                    className="mt-1 h-9 w-full rounded-[10px] border border-ink/10 bg-white/70 px-2.5 text-xs font-extrabold text-ink cursor-not-allowed opacity-90 shadow-none"
                  />
                </div>

                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                    Generic / Salt Composition
                  </span>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={selectedMedicine.genericName}
                    className="mt-1 h-9 w-full rounded-[10px] border border-ink/10 bg-white/70 px-2.5 text-xs font-semibold text-ink cursor-not-allowed opacity-90 shadow-none"
                  />
                </div>

                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                    Category
                  </span>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={selectedMedicine.category}
                    className="mt-1 h-9 w-full rounded-[10px] border border-ink/10 bg-white/70 px-2.5 text-xs font-semibold text-ink cursor-not-allowed opacity-90 shadow-none"
                  />
                </div>

                <div>
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                    Manufacturer
                  </span>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={selectedMedicine.manufacturer}
                    className="mt-1 h-9 w-full rounded-[10px] border border-ink/10 bg-white/70 px-2.5 text-xs font-semibold text-ink cursor-not-allowed opacity-90 shadow-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <span className="block text-[10px] font-extrabold uppercase tracking-[0.1em] text-ink/45">
                    Dosage & Form
                  </span>
                  <input
                    type="text"
                    readOnly
                    disabled
                    value={selectedMedicine.dosageForm || "Standard"}
                    className="mt-1 h-9 w-full rounded-[10px] border border-ink/10 bg-white/70 px-2.5 text-xs font-semibold text-ink cursor-not-allowed opacity-90 shadow-none"
                  />
                </div>
              </div>

              <p className="mt-2.5 text-[10px] font-medium text-ink/40">
                These details are centrally governed and cannot be modified by individual pharmacies.
              </p>
            </div>
          )}

          {/* 3. PHARMACY-SPECIFIC INVENTORY FIELDS */}
          <div className="rounded-[20px] border border-ink/10 bg-white p-4 shadow-sm">
            <div className="pb-2.5">
              <span className="text-[11px] font-extrabold uppercase tracking-[0.08em] text-ink/60">
                Pharmacy Inventory Settings
              </span>
              <p className="text-[10px] font-medium text-ink/40">
                Set stock levels, pricing, and notification thresholds for your store.
              </p>
            </div>

            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {/* Selling Price */}
              <label className="block">
                <span className="font-bold text-ink/70">
                  Selling Price (₹) <span className="text-red-500">*</span>
                </span>
                <input
                  type="number"
                  required
                  step="0.01"
                  min="0.01"
                  value={sellingPrice}
                  onChange={(e) => {
                    setSellingPrice(e.target.value);
                    if (validationErrors.price) {
                      setValidationErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.price;
                        return copy;
                      });
                    }
                  }}
                  placeholder="e.g. 45.00"
                  className={`mt-1 h-10 w-full rounded-[11px] border bg-cream/30 px-3 font-mono text-xs font-semibold outline-none transition-colors focus:border-brand ${
                    validationErrors.price ? "border-red-400" : "border-ink/10"
                  }`}
                  disabled={isSubmitting || submitSuccess}
                />
                {validationErrors.price && (
                  <p className="mt-1 text-[10px] font-bold text-red-600">
                    {validationErrors.price}
                  </p>
                )}
              </label>

              {/* Stock Quantity */}
              <label className="block">
                <span className="font-bold text-ink/70">
                  Stock Quantity <span className="text-red-500">*</span>
                </span>
                <input
                  type="number"
                  required
                  step="1"
                  min="0"
                  value={stockQuantity}
                  onChange={(e) => {
                    setStockQuantity(e.target.value);
                    if (validationErrors.stock) {
                      setValidationErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.stock;
                        return copy;
                      });
                    }
                  }}
                  placeholder="e.g. 100"
                  className={`mt-1 h-10 w-full rounded-[11px] border bg-cream/30 px-3 font-mono text-xs font-semibold outline-none transition-colors focus:border-brand ${
                    validationErrors.stock ? "border-red-400" : "border-ink/10"
                  }`}
                  disabled={isSubmitting || submitSuccess}
                />
                {validationErrors.stock && (
                  <p className="mt-1 text-[10px] font-bold text-red-600">
                    {validationErrors.stock}
                  </p>
                )}
              </label>

              {/* Min Alert Threshold */}
              <label className="block">
                <span className="font-bold text-ink/70">
                  Min Alert Threshold <span className="text-red-500">*</span>
                </span>
                <input
                  type="number"
                  required
                  step="1"
                  min="0"
                  value={minThreshold}
                  onChange={(e) => {
                    setMinThreshold(e.target.value);
                    if (validationErrors.minThreshold) {
                      setValidationErrors((prev) => {
                        const copy = { ...prev };
                        delete copy.minThreshold;
                        return copy;
                      });
                    }
                  }}
                  placeholder="e.g. 20"
                  className={`mt-1 h-10 w-full rounded-[11px] border bg-cream/30 px-3 font-mono text-xs font-semibold outline-none transition-colors focus:border-brand ${
                    validationErrors.minThreshold ? "border-red-400" : "border-ink/10"
                  }`}
                  disabled={isSubmitting || submitSuccess}
                />
                {validationErrors.minThreshold && (
                  <p className="mt-1 text-[10px] font-bold text-red-600">
                    {validationErrors.minThreshold}
                  </p>
                )}
              </label>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[12px] border border-ink/10 px-4 py-2.5 text-xs font-extrabold text-ink transition-colors hover:bg-cream"
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || submitSuccess || !selectedMedicine}
              className={`inline-flex items-center gap-2 rounded-[12px] px-6 py-2.5 text-xs font-extrabold shadow-sm transition-all ${
                isSubmitting || submitSuccess || !selectedMedicine
                  ? "bg-ink/20 text-ink/40 cursor-not-allowed"
                  : "bg-brand text-cream hover:bg-brand-dark hover:-translate-y-0.5"
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving to Inventory...
                </>
              ) : submitSuccess ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Saved!
                </>
              ) : (
                "Save Medicine"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
