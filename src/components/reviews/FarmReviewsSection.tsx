"use client";

import React, { useEffect, useState } from "react";
import { Star, MessageSquare, Trash2, Edit3 } from "lucide-react";
import {
  ReviewItem,
  reviewNotificationApi,
} from "@/lib/api/reviewNotificationApi";
import { BookingRecord, bookingApi } from "@/lib/api/bookingApi";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";

function StarPicker({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          aria-label={`Rate ${n} stars`}
          className="p-0.5"
        >
          <Star
            className={`h-5 w-5 ${
              n <= value
                ? "fill-amber-400 text-amber-400"
                : "text-[#D8D0C0]"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

export function FarmReviewsSection({ farmId }: { farmId: string }) {
  const { user } = useAuth();
  const { toast } = useToast();

  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState({ totalReviews: 0, averageRating: 0 });
  const [completedBookings, setCompletedBookings] = useState<BookingRecord[]>(
    []
  );
  const [selectedBookingId, setSelectedBookingId] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    let active = true;
    reviewNotificationApi
      .getFarmReviews(farmId)
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews);
        setSummary(res.summary);
      })
      .catch(() => {});

    if (user?.role === "tourist") {
      bookingApi
        .getMyBookings("completed")
        .then((res) => {
          if (!active) return;
          const matching = res.bookings.filter((b) => {
            const fid = typeof b.farm === "object" ? b.farm._id : b.farm;
            return fid === farmId;
          });
          setCompletedBookings(matching);
          if (matching[0]) setSelectedBookingId(matching[0]._id);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [farmId, user]);

  const reloadReviews = async () => {
    const res = await reviewNotificationApi.getFarmReviews(farmId);
    setReviews(res.reviews);
    setSummary(res.summary);
  };

  const reviewedBookingIds = new Set(
    reviews.map((r) => r.bookingId).filter(Boolean)
  );
  const eligibleBookings = completedBookings.filter(
    (b) => !reviewedBookingIds.has(b._id)
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBookingId) return;
    setSubmitting(true);
    try {
      const res = await reviewNotificationApi.createReview({
        farmId,
        bookingId: selectedBookingId,
        rating,
        comment,
      });
      setComment("");
      await reloadReviews();
      toast({ title: "Review Published", description: res.message, variant: "success" });
    } catch (err) {
      toast({
        title: "Review failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not submit.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEdit = async (id: string) => {
    try {
      await reviewNotificationApi.updateReview(id, {
        rating: editRating,
        comment: editComment,
      });
      setEditingId(null);
      await reloadReviews();
      toast({ title: "Review updated", variant: "success" });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await reviewNotificationApi.deleteReview(id);
      await reloadReviews();
      toast({ title: "Review deleted", variant: "info" });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  return (
    <section className="rounded-[2rem] bg-white border border-[#1B4332]/10 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Guest Feedback
          </p>
          <h2 className="font-serif text-2xl font-bold text-[#1B4332]">
            Farm Reviews &amp; Ratings
          </h2>
        </div>
        <div className="rounded-full bg-[#FAF8F2] border border-[#E6DFD1] px-4 py-1.5 text-sm font-semibold text-[#1B4332] flex items-center gap-1.5">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span>
            {summary.totalReviews > 0
              ? `${summary.averageRating} (${summary.totalReviews} review${summary.totalReviews === 1 ? "" : "s"})`
              : "No reviews yet"}
          </span>
        </div>
      </div>

      {user?.role === "tourist" && eligibleBookings.length > 0 && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={selectedBookingId}
              onChange={(e) => setSelectedBookingId(e.target.value)}
              className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-3 text-xs text-[#1B4332]"
            >
              {eligibleBookings.map((b) => (
                <option key={b._id} value={b._id}>
                  Completed Visit: {b.bookingCode} ({b.bookingDate})
                </option>
              ))}
            </select>
            <StarPicker value={rating} onChange={setRating} />
          </div>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your authentic experience from this completed visit..."
            className="w-full rounded-xl border border-[#D8D0C0] bg-white p-3 text-sm text-[#1F2937]"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Review"}
            </Button>
          </div>
        </form>
      )}

      {reviews.length === 0 ? (
        <p className="text-sm text-[#6B7280]">
          No guest reviews yet. Reviews can be submitted after completing a
          booked visit.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => {
            const isOwner = user?._id === rev.userId;
            return (
              <div
                key={rev._id}
                className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F2] p-4 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[#1B4332]">
                      {rev.reviewerName}
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      {new Date(rev.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[#1B4332] bg-white px-2.5 py-1 rounded-full border border-[#E6DFD1]">
                      ★ {rev.rating}/5
                    </span>
                    {isOwner && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(rev._id);
                            setEditRating(rev.rating);
                            setEditComment(rev.comment);
                          }}
                          className="p-1 text-[#1B4332] hover:bg-white rounded"
                          title="Edit review"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(rev._id)}
                          className="p-1 text-red-600 hover:bg-red-50 rounded"
                          title="Delete review"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {editingId === rev._id ? (
                  <div className="space-y-2 pt-1">
                    <StarPicker value={editRating} onChange={setEditRating} />
                    <textarea
                      rows={2}
                      value={editComment}
                      onChange={(e) => setEditComment(e.target.value)}
                      className="w-full rounded-lg border border-[#D8D0C0] bg-white p-2 text-xs"
                    />
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => handleSaveEdit(rev._id)}
                      >
                        Save
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setEditingId(null)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-[#374151]">{rev.comment}</p>
                )}

                {rev.farmerReply && (
                  <div className="mt-2 rounded-xl bg-white border border-[#D8F3DC] p-3 text-xs">
                    <p className="font-semibold text-[#1B4332] flex items-center gap-1">
                      <MessageSquare className="h-3.5 w-3.5 text-[#52B788]" />
                      Farmer Response
                    </p>
                    <p className="text-[#4B5563] mt-0.5">{rev.farmerReply}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
