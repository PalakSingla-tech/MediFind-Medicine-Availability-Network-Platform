import { useState, useMemo, useEffect, type FormEvent } from "react";
import { useParams, Link, useNavigate, useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  MessageSquare,
  Navigation,
  Pill,
  Phone,
  Plus,
  Send,
  ShieldCheck,
  Star,
  User,
  X,
  Zap,
} from "lucide-react";
import SiteHeader from "@/components/site/SiteHeader";
import SiteFooter from "@/components/site/SiteFooter";
import EmergencyRequestModal from "@/components/user/EmergencyRequestModal";
import { pharmacyApi } from "@/lib/api";
import {
  addCustomerReview,
  getCustomerReviews,
  getInventory,
  getPharmacyById,
  getCouncilForState,
  recordPharmacyInteraction,
  type CustomerReview,
  type InventoryItem,
  type RegisteredPharmacy,
} from "@/lib/pharmacy-storage";

export default function PharmacyDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    if (location.state?.from) {
      navigate(location.state.from);
    } else if (window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  };

  const [searchFilter, setSearchFilter] = useState("");
  const [activeTab, setActiveTab] = useState<"inventory" | "reviews">("inventory");
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [emergencyPrefillMed, setEmergencyPrefillMed] = useState("");
  const [isSaved, setIsSaved] = useState(false);

  // Review submission state
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);

  // Review form state
  const [reviewAuthor, setReviewAuthor] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Remote pharmacy state
  const [remotePharmacy, setRemotePharmacy] = useState<RegisteredPharmacy | null>(null);

  useEffect(() => {
    if (!id) return;
    const local = getPharmacyById(id);
    if (local) {
      setRemotePharmacy(local);
      return;
    }
    pharmacyApi
      .getPharmacyById(id)
      .then((res: any) => {
        if (res && (res.id || res.pharmacyId)) {
          setRemotePharmacy({
            id: String(res.id || res.pharmacyId),
            name: res.name || "Pharmacy",
            pharmacyType: "Retail Pharmacy",
            drugLicenceNumber: res.licenseNumber || "DL-REG-101",
            contactPersonName: res.contactPerson || "Pharmacist",
            phone: res.phone || "",
            email: res.email || "",
            shopAddress: res.address || "",
            city: res.city || "",
            state: res.state || "",
            pincode: res.pincode || "560034",
            latitude: Number(res.latitude) || 12.9716,
            longitude: Number(res.longitude) || 77.5946,
            location: res.city ? `${res.city}${res.state ? `, ${res.state}` : ""}` : (res.address || "Local store"),
            stateCouncil: getCouncilForState(res.state),
            registrationNumber: res.licenseNumber || "DL-REG-101",
            status: "Active",
            isOpen24x7: true,
            createdAt: "2024-01-01",
            description: res.description || "Licensed medical store.",
          });
        }
      })
      .catch(() => {});
  }, [id]);

  // Read data
  const pharmacy: RegisteredPharmacy | undefined = useMemo(() => {
    if (!id) return undefined;
    return getPharmacyById(id) || remotePharmacy || undefined;
  }, [id, remotePharmacy]);

  // Inventory specific to this pharmacy
  const inventory: InventoryItem[] = useMemo(() => {
    if (!pharmacy) return [];
    return getInventory(pharmacy.id);
  }, [pharmacy]);

  // Reviews specific to this pharmacy
  const reviews: CustomerReview[] = useMemo(() => {
    if (!pharmacy) return [];
    return getCustomerReviews(pharmacy.id);
  }, [pharmacy, reviewSuccess]);

  // Calculate rating stats
  const ratingStats = useMemo(() => {
    if (reviews.length === 0) {
      return { average: "5.0", total: 0, breakdown: [0, 0, 0, 0, 0] };
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const average = (sum / reviews.length).toFixed(1);

    const breakdown = [0, 0, 0, 0, 0];
    reviews.forEach((r) => {
      const idx = Math.min(Math.max(r.rating - 1, 0), 4);
      breakdown[idx]++;
    });

    return { average, total: reviews.length, breakdown: breakdown.reverse() };
  }, [reviews]);

  // Filter inventory
  const filteredInventory = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.genericName.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [inventory, searchFilter]);

  // Record view interaction immediately
  useEffect(() => {
    const targetId = id || pharmacy?.id;
    if (targetId) {
      recordPharmacyInteraction(targetId, "view");
    }
  }, [id, pharmacy?.id]);

  if (!pharmacy) {
    return (
      <div className="min-h-screen bg-cream text-ink">
        <SiteHeader />
        <div className="mx-auto max-w-[600px] px-5 py-24 text-center">
          <AlertCircle className="mx-auto h-12 w-12 text-ink/30" />
          <h2 className="mt-4 font-display text-3xl font-extrabold">Pharmacy Not Found</h2>
          <p className="mt-2 text-sm text-ink/60">The pharmacy you are looking for does not exist or has been removed.</p>
          <button
            type="button"
            onClick={handleBack}
            className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-xs font-bold text-cream cursor-pointer hover:bg-ink/90"
          >
            Back
          </button>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const handleReviewSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewComment.trim()) return;

    addCustomerReview({
      pharmacyId: pharmacy.id,
      customerName: reviewAuthor.trim(),
      rating: reviewRating,
      comment: reviewComment.trim(),
    });

    setReviewSuccess(true);
    setReviewAuthor("");
    setReviewComment("");
    setTimeout(() => {
      setReviewSuccess(false);
      setIsReviewModalOpen(false);
    }, 1500);
  };

  const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${pharmacy.latitude},${pharmacy.longitude}`;

  return (
    <div className="min-h-screen bg-cream text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-[1240px] px-5 py-8 sm:px-8 lg:px-10">
        {/* Back Link */}
        <div className="mb-6 flex items-center justify-between">
          <button
            type="button"
            onClick={handleBack}
            className="group inline-flex items-center gap-2 text-xs font-extrabold text-ink/60 transition-colors hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
            Back
          </button>

          <button
            type="button"
            onClick={() => {
              setEmergencyPrefillMed("");
              setIsEmergencyModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-red-700"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex h-2 w-2 rounded-full bg-white"></span>
            </span>
            Need Emergency Medicine?
          </button>
        </div>

        {/* Pharmacy Banner Profile Card */}
        <div className="relative overflow-hidden rounded-[32px] border border-ink/10 bg-white p-6 shadow-md sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="max-w-[700px]">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E2F8C0] px-3 py-1 text-xs font-extrabold text-brand">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified Pharmacy Partner
                </span>

                {pharmacy.isOpen24x7 ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
                    <Clock className="h-3 w-3" />
                    24x7 Open
                  </span>
                ) : (
                  <span className="rounded-full bg-ink/5 px-3 py-1 text-xs font-bold text-ink/70">
                    Standard Hours (8:00 AM – 11:00 PM)
                  </span>
                )}

                <span className="rounded-full bg-cream px-2.5 py-1 font-mono text-[10px] font-bold text-ink/50">
                  {pharmacy.pharmacyType}
                </span>
              </div>

              <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-ink sm:text-4xl lg:text-5xl">
                {pharmacy.name}
              </h1>

              <p className="mt-2 flex items-center gap-1.5 text-xs font-bold text-ink/65 sm:text-sm">
                <MapPin className="h-4 w-4 text-brand shrink-0" />
                {pharmacy.shopAddress}, {pharmacy.city}, {pharmacy.state} - {pharmacy.pincode}
              </p>

              {pharmacy.description && (
                <p className="mt-4 text-xs font-semibold leading-relaxed text-ink/70 sm:text-sm">
                  {pharmacy.description}
                </p>
              )}

              {/* Badges / Licences metadata */}
              <div className="mt-5 flex flex-wrap items-center gap-3 font-mono text-[11px] text-ink/50">
                <span>Drug Lic: <strong className="text-ink">{pharmacy.drugLicenceNumber}</strong></span>
                <span>•</span>
                <span>Council: <strong className="text-ink">{pharmacy.stateCouncil}</strong></span>
                <span>•</span>
                <span>Reg: <strong className="text-ink">{pharmacy.registrationNumber}</strong></span>
              </div>
            </div>

            {/* Quick Contact Box */}
            <div className="flex shrink-0 flex-col gap-3 rounded-[24px] border border-ink/10 bg-cream/70 p-5 sm:min-w-[280px]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1 text-amber-600 font-extrabold">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="text-base">{ratingStats.average}</span>
                  <span className="text-xs text-ink/40">({ratingStats.total} reviews)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(true)}
                  className="text-xs font-extrabold text-brand hover:underline"
                >
                  + Write Review
                </button>
              </div>

              {pharmacy.phone && (
                <a
                  href={`tel:${pharmacy.phone}`}
                  onClick={() => recordPharmacyInteraction(pharmacy.id, "call")}
                  className="flex items-center justify-center gap-2 rounded-[14px] bg-brand py-3 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
                >
                  <Phone className="h-4 w-4" />
                  Call {pharmacy.phone}
                </a>
              )}

              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                onClick={() => recordPharmacyInteraction(pharmacy.id, "direction")}
                className="flex items-center justify-center gap-2 rounded-[14px] border border-ink/15 bg-white py-3 text-xs font-extrabold text-ink transition-colors hover:bg-ink/5"
              >
                <Navigation className="h-4 w-4 text-brand" />
                Directions on Google Maps
              </a>
            </div>
          </div>
        </div>

        {/* In-Store Live Inventory Section */}
        <section className="mt-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime text-ink">
                  <Pill className="h-4 w-4" />
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  Live In-Store Inventory ({filteredInventory.length})
                </h2>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink/50">
                Verified stock directly synchronized from this pharmacy shelf
              </p>
            </div>

            {/* Inventory search */}
            <div className="flex items-center gap-2 rounded-[16px] border border-ink/10 bg-white px-3.5 py-2 shadow-sm">
              <Pill className="h-4 w-4 text-ink/35" />
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search this store’s stock..."
                className="w-48 bg-transparent text-xs font-bold text-ink outline-none placeholder:text-ink/30 sm:w-64"
              />
              {searchFilter && (
                <button
                  type="button"
                  onClick={() => setSearchFilter("")}
                  className="text-[10px] font-bold text-ink/40 hover:text-ink"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredInventory.map((item) => {
              const isInStock = item.status === "In Stock";
              const isLowStock = item.status === "Low Stock";

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs transition-all duration-200 hover:border-brand/30 hover:shadow-sm"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand">
                        {item.category}
                      </span>
                      {isInStock ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                          In Stock ({item.stockQuantity})
                        </span>
                      ) : isLowStock ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-800">
                          Low Stock ({item.stockQuantity} left)
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-extrabold text-red-700">
                          Out of Stock
                        </span>
                      )}
                    </div>

                    <h3 className="mt-2 font-display text-lg font-extrabold text-ink">
                      {item.name}
                    </h3>
                    <p className="mt-0.5 text-xs font-semibold text-ink/50">
                      Generic: <strong className="text-ink/75">{item.genericName}</strong>
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-ink/40">{item.dosageForm}</p>

                    {/* Alternatives if available */}
                    {item.alternatives && item.alternatives.length > 0 && (
                      <div className="mt-3 rounded-[12px] bg-cream/70 p-2 text-[11px]">
                        <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-ink/40">
                          Substitute Salts:
                        </span>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {item.alternatives.map((alt) => (
                            <span key={alt.name} className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-ink/70">
                              {alt.name}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-ink/5 pt-3">
                    <div>
                      <span className="font-mono text-[9px] uppercase tracking-wider text-ink/40">Price</span>
                      <p className="font-display text-lg font-extrabold text-ink">₹{item.price.toFixed(2)}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setEmergencyPrefillMed(item.name);
                        setIsEmergencyModalOpen(true);
                      }}
                      className="rounded-[10px] border border-ink/10 bg-cream px-3 py-1.5 text-xs font-extrabold text-ink transition-colors hover:bg-ink hover:text-cream"
                    >
                      Request This
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Customer Reviews & Ratings Section */}
        <section className="mt-14 border-t border-ink/10 pt-10">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
                </span>
                <h2 className="font-display text-2xl font-extrabold tracking-tight text-ink">
                  Customer Ratings & Verified Feedback
                </h2>
              </div>
              <p className="mt-0.5 text-xs font-semibold text-ink/50">
                Real customer feedback from patients who collected prescriptions here
              </p>
            </div>

            <button
              type="button"
              onClick={() => setIsReviewModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-xs font-extrabold text-cream shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <Plus className="h-3.5 w-3.5" />
              Write a Review
            </button>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[0.35fr_0.65fr]">
            {/* Rating Summary Card */}
            <div className="rounded-[26px] border border-ink/10 bg-white p-6 shadow-xs">
              <div className="text-center">
                <p className="font-display text-5xl font-extrabold text-ink">{ratingStats.average}</p>
                <div className="mt-2 flex justify-center gap-1 text-amber-400">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mt-1 text-xs font-bold text-ink/45">Based on {ratingStats.total} customer experiences</p>
              </div>

              <div className="mt-6 space-y-2 border-t border-ink/10 pt-4 text-xs font-bold text-ink/60">
                {[5, 4, 3, 2, 1].map((stars, idx) => {
                  const count = ratingStats.breakdown[idx] || 0;
                  const pct = ratingStats.total > 0 ? (count / ratingStats.total) * 100 : 0;
                  return (
                    <div key={stars} className="flex items-center gap-3">
                      <span className="w-8 font-mono">{stars} star</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-cream">
                        <div style={{ width: `${pct}%` }} className="h-full rounded-full bg-amber-400" />
                      </div>
                      <span className="w-6 text-right font-mono text-[10px] text-ink/40">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Reviews List */}
            <div className="space-y-4">
              {reviews.length === 0 ? (
                <div className="rounded-[22px] border border-dashed border-ink/20 bg-white p-8 text-center text-xs font-semibold text-ink/50">
                  No reviews yet. Be the first to share your experience with this pharmacy!
                </div>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[22px] border border-ink/10 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-cream font-display text-xs font-extrabold text-ink">
                          {rev.customerName.charAt(0)}
                        </div>
                        <div>
                          <p className="text-xs font-extrabold text-ink">{rev.customerName}</p>
                          <span className="font-mono text-[10px] text-ink/40">{rev.date}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-amber-500">
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        ))}
                      </div>
                    </div>

                    <p className="mt-3 text-xs font-semibold leading-relaxed text-ink/75 sm:text-sm">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    {/* Pharmacist Reply */}
                    {rev.pharmacistReply && (
                      <div className="mt-3.5 rounded-[16px] border border-brand/20 bg-brand/5 p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-cream">
                            ✓
                          </span>
                          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-brand">
                            Pharmacist Response ({rev.repliedAt || "Verified Pharmacist"})
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs font-semibold text-ink/80">
                          {rev.pharmacistReply}
                        </p>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Review Submission Modal */}
      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-[500px] rounded-[28px] border border-ink/10 bg-cream p-6 text-ink shadow-2xl sm:p-8">
            <button
              onClick={() => setIsReviewModalOpen(false)}
              aria-label="Close review modal"
              className="absolute right-5 top-5 flex h-8 w-8 items-center justify-center rounded-full bg-ink/5 text-ink/60 hover:bg-ink/10"
            >
              <X className="h-4 w-4" />
            </button>

            {reviewSuccess ? (
              <div className="py-8 text-center animate-in zoom-in-95">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <Check className="h-8 w-8 stroke-[3]" />
                </div>
                <h3 className="mt-3 font-display text-2xl font-extrabold">Review Published!</h3>
                <p className="mt-1 text-xs font-semibold text-ink/60">
                  Thank you for helping other patients find reliable medicine access.
                </p>
              </div>
            ) : (
              <div>
                <h3 className="font-display text-2xl font-extrabold tracking-tight">
                  Review {pharmacy.name}
                </h3>
                <p className="mt-1 text-xs font-semibold text-ink/50">
                  Share your experience with medicine availability, staff responsiveness, and pricing.
                </p>

                <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                      Your Rating *
                    </label>
                    <div className="flex items-center gap-2">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setReviewRating(star)}
                          className="p-1 transition-transform hover:scale-110"
                        >
                          <Star
                            className={`h-7 w-7 ${
                              star <= reviewRating
                                ? "fill-amber-400 text-amber-400"
                                : "fill-ink/10 text-ink/20"
                            }`}
                          />
                        </button>
                      ))}
                      <span className="ml-2 font-mono text-xs font-bold text-ink/70">
                        {reviewRating} of 5 stars
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                      Your Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewAuthor}
                      onChange={(e) => setReviewAuthor(e.target.value)}
                      placeholder="e.g. Ramesh K."
                      className="h-11 w-full rounded-[14px] border border-ink/15 bg-white px-3.5 text-xs font-bold text-ink outline-none focus:border-brand"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-ink/50">
                      Your Experience / Feedback *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Did they have what you needed? Was the staff helpful? Any tips for other patients?"
                      className="w-full rounded-[14px] border border-ink/15 bg-white p-3.5 text-xs font-bold text-ink outline-none focus:border-brand"
                    />
                  </div>

                  <button
                    type="submit"
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-[16px] bg-brand text-xs font-extrabold text-cream shadow-md transition-transform hover:-translate-y-0.5 hover:bg-brand-dark"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit Review
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Emergency Request Modal */}
      <EmergencyRequestModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        preselectedPharmacyId={pharmacy.id}
        prefilledMedicineName={emergencyPrefillMed}
      />

      <SiteFooter />
    </div>
  );
}
