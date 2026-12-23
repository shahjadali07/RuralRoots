"use client";

import React, { useEffect, useState } from "react";
import { Star, MessageSquare, Send } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  ReviewItem,
  reviewNotificationApi,
} from "@/lib/api/reviewNotificationApi";

function FarmerReviewsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [summary, setSummary] = useState({ totalReviews: 0, averageRating: 0 });
  const [replyMap, setReplyMap] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    reviewNotificationApi
      .getFarmerReviews()
      .then((res) => {
        if (!active) return;
        setReviews(res.reviews);
        setSummary(res.summary);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load reviews",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleReply = async (reviewId: string) => {
    const text = (replyMap[reviewId] || "").trim();
    if (text.length < 3) {
      toast({
        title: "Reply too short",
        description: "Please enter at least 3 characters.",
        variant: "error",
      });
      return;
    }
    setBusyId(reviewId);
    try {
      const res = await reviewNotificationApi.replyToReview(reviewId, text);
      setReviews((prev) =>
        prev.map((r) => (r._id === reviewId ? res.review : r))
      );
      setReplyMap((prev) => ({ ...prev, [reviewId]: "" }));
      toast({
        title: "Reply posted",
        description: "The tourist has been notified.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Reply failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Farmer Portal"
      navItems={FARMER_NAV_ITEMS}
      headerTitle="Farm Reviews & Guest Feedback"
      headerSubtitle="View average ratings across your farms and respond to guest reviews."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <StatsCard
              label="Average Rating"
              value={summary.totalReviews > 0 ? `${summary.averageRating} ★` : "—"}
              helper="Across all your farms"
              icon={Star}
              accent="forest"
            />
            <StatsCard
              label="Total Reviews"
              value={summary.totalReviews}
              helper="Verified completed visits"
              icon={MessageSquare}
              accent="sage"
            />
          </div>

          {reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews received yet"
              description="Guest reviews from completed farm visits will appear here."
            />
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => {
                const farmName =
                  typeof rev.farmId === "object" ? rev.farmId.farmName : "Farm";
                return (
                  <div
                    key={rev._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-[#1B4332]">
                          {rev.reviewerName} • {farmName}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {new Date(rev.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="rounded-full bg-[#FAF8F2] border border-[#E6DFD1] px-3 py-1 text-xs font-bold text-[#1B4332]">
                        ★ {rev.rating}/5
                      </span>
                    </div>

                    <p className="text-sm text-[#374151]">{rev.comment}</p>

                    {rev.farmerReply ? (
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#D8F3DC] p-3 text-xs">
                        <p className="font-semibold text-[#1B4332]">
                          Your Response
                        </p>
                        <p className="text-[#4B5563] mt-0.5">
                          {rev.farmerReply}
                        </p>
                      </div>
                    ) : (
                      <div className="flex gap-2 pt-1">
                        <Input
                          value={replyMap[rev._id] || ""}
                          onChange={(e) =>
                            setReplyMap((prev) => ({
                              ...prev,
                              [rev._id]: e.target.value,
                            }))
                          }
                          placeholder="Write a warm response to this guest..."
                          className="h-9 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === rev._id}
                          onClick={() => handleReply(rev._id)}
                        >
                          <Send className="h-3.5 w-3.5 mr-1" />
                          Reply
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerReviewsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerReviewsContent />
    </ProtectedRoute>
  );
}
