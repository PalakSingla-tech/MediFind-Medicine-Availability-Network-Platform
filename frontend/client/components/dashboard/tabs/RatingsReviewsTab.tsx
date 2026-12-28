import { useState } from "react";
import {
  CheckCircle2,
  CornerDownRight,
  MessageSquare,
  Send,
  Star,
} from "lucide-react";
import {
  replyToReview,
  type CustomerReview,
} from "@/lib/pharmacy-storage";

interface RatingsReviewsTabProps {
  reviews: CustomerReview[];
  onRefresh: () => void;
}

export default function RatingsReviewsTab({
  reviews,
  onRefresh,
}: RatingsReviewsTabProps) {
  const [activeReplyId, setActiveReplyId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const averageRating = reviews.length
    ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
    : "5.0";

  const handleSendReply = (reviewId: string) => {
    if (!replyText.trim()) return;
    replyToReview(reviewId, replyText.trim());
    setReplyText("");
    setActiveReplyId(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-brand">
          Customer Trust & Feedback
        </span>
        <h1 className="mt-1 font-display text-3xl font-extrabold tracking-[-0.06em] text-ink sm:text-4xl">
          Ratings & Reviews
        </h1>
        <p className="mt-1 text-xs font-semibold text-ink/50">
          Monitor feedback from patients who verified medicine availability and visited your pharmacy.
        </p>
      </div>

      {/* Rating Summary Bar */}
      <div className="grid grid-cols-1 gap-5 rounded-[26px] border border-ink/10 bg-white p-6 shadow-sm sm:grid-cols-3">
        <div className="flex flex-col justify-center border-b border-ink/10 pb-5 sm:border-b-0 sm:border-r sm:pb-0">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.12em] text-ink/40">
            Average Store Rating
          </p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-5xl font-extrabold text-ink">{averageRating}</span>
            <span className="text-xs font-bold text-ink/40">/ 5.0</span>
          </div>
          <div className="mt-2 flex items-center gap-1 text-amber-500">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-4 w-4 fill-amber-400" />
            ))}
          </div>
          <p className="mt-2 text-xs font-semibold text-ink/45">
            Based on {reviews.length} verified customer reviews
          </p>
        </div>

        <div className="space-y-2 sm:col-span-2">
          {[
            { star: 5, pct: "85%" },
            { star: 4, pct: "12%" },
            { star: 3, pct: "3%" },
            { star: 2, pct: "0%" },
            { star: 1, pct: "0%" },
          ].map((row) => (
            <div key={row.star} className="flex items-center gap-3 text-xs">
              <span className="flex w-12 items-center gap-1 font-extrabold text-ink/60">
                {row.star} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </span>
              <div className="h-2 flex-1 rounded-full bg-cream">
                <div
                  style={{ width: row.pct }}
                  className="h-full rounded-full bg-brand"
                />
              </div>
              <span className="w-9 text-right font-mono font-bold text-ink/40">
                {row.pct}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.map((rev) => (
          <article
            key={rev.id}
            className="rounded-[24px] border border-ink/10 bg-white p-6 shadow-sm"
          >
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-display text-sm font-extrabold text-ink">
                    {rev.customerName}
                  </h4>
                  {rev.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF8D6] px-2 py-0.5 text-[9px] font-extrabold text-brand">
                      <CheckCircle2 className="h-2.5 w-2.5" /> Verified Patient
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-1 text-amber-400">
                  {[...Array(rev.rating)].map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                  <span className="ml-2 text-[10px] font-semibold text-ink/40">{rev.date}</span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs font-semibold leading-relaxed text-ink/75">
              &ldquo;{rev.comment}&rdquo;
            </p>

            {/* Pharmacist Reply */}
            {rev.pharmacistReply ? (
              <div className="mt-4 rounded-[16px] bg-cream/40 p-3.5 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-brand text-[11px]">
                  <CornerDownRight className="h-3.5 w-3.5" />
                  <span>Your Response ({rev.repliedAt || "Recent"})</span>
                </div>
                <p className="mt-1 font-semibold text-ink/70">{rev.pharmacistReply}</p>
              </div>
            ) : (
              <div className="mt-4">
                {activeReplyId === rev.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a professional and empathetic response..."
                      className="w-full rounded-[13px] border border-ink/10 bg-cream/30 p-3 text-xs font-semibold outline-none focus:border-brand"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveReplyId(null);
                          setReplyText("");
                        }}
                        className="rounded-[10px] border border-ink/10 px-3 py-1.5 text-xs font-bold text-ink/50 hover:bg-cream"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendReply(rev.id)}
                        className="inline-flex items-center gap-1 rounded-[10px] bg-brand px-4 py-1.5 text-xs font-extrabold text-cream hover:bg-brand-dark"
                      >
                        <Send className="h-3 w-3" /> Post Reply
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReplyId(rev.id);
                      setReplyText("");
                    }}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-brand hover:underline"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Reply to customer
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
