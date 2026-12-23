"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  CalendarCheck,
  Heart,
  Sprout,
  UserCog,
  Star,
  AlertCircle,
  ArrowRight,
  Trash2,
  XCircle,
  ShoppingCart,
  Package,
  MapPin,
  Loader2,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { bookingApi } from "@/lib/api/bookingApi";
import { dashboardApi, TouristDashboardData } from "@/lib/api/dashboardApi";
import { paymentApi, PaymentRecord } from "@/lib/api/paymentApi";
import {
  lifecycleApi,
  LifecycleBookingRecord,
} from "@/lib/api/lifecycleApi";
import { useBookingStore } from "@/store/useBookingStore";
import { formatCurrency } from "@/lib/utils";

function TouristDashboardContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { demoPayments, refundDemoPayment } = useBookingStore();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TouristDashboardData | null>(null);
  const [bookingTab, setBookingTab] = useState<"upcoming" | "previous">(
    "upcoming"
  );
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  // Review form
  const [reviewFarmId, setReviewFarmId] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [cancellations, setCancellations] = useState<LifecycleBookingRecord[]>(
    []
  );
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(
    null
  );
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const [res, payRes, cancelRes] = await Promise.all([
      dashboardApi.getTouristDashboard(),
      paymentApi.getMyPayments().catch(() => ({ payments: [] })),
      lifecycleApi.getCancellationHistory().catch(() => ({ history: [] })),
    ]);
    setData(res);
    setPayments(payRes.payments || []);
    setCancellations(cancelRes.history || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardApi.getTouristDashboard(),
      paymentApi.getMyPayments().catch(() => ({ payments: [] })),
      lifecycleApi.getCancellationHistory().catch(() => ({ history: [] })),
    ])
      .then(([res, payRes, cancelRes]) => {
        if (!active) return;
        setData(res);
        setPayments(payRes.payments || []);
        setCancellations(cancelRes.history || []);
        if (res.wishlist[0]) {
          setReviewFarmId(res.wishlist[0]._id);
        } else if (res.bookings[0] && typeof res.bookings[0].farm === "object") {
          setReviewFarmId(res.bookings[0].farm._id);
        }
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load tourist dashboard",
          description:
            err instanceof Error ? err.message : "Please refresh the page.",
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

  const navItems: SidebarNavItem[] = [
    {
      label: "Tourist Overview",
      href: "/dashboard/tourist",
      icon: Compass,
      exact: true,
    },
    { label: "My Farm Bookings", href: "/buyer/bookings", icon: CalendarCheck },
    { label: "Explore Farms", href: "/explore-farms", icon: Sprout },
    { label: "Shopping Cart", href: "/buyer/cart", icon: ShoppingCart },
    { label: "Produce Orders", href: "/buyer/orders", icon: Package },
    { label: "Buyer Portal", href: "/buyer/dashboard", icon: Heart },
    { label: "Profile Settings", href: "/profile", icon: UserCog },
  ];

  const handleCancelBooking = async (id: string, code: string) => {
    if (!window.confirm(`Cancel booking ${code}?`)) return;
    setBusyBookingId(id);
    try {
      await bookingApi.cancelBooking(id, "Cancelled from Tourist Dashboard");
      await loadDashboard();
      toast({
        title: "Booking cancelled",
        description: `Booking ${code} has been cancelled.`,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Cancellation failed",
        description:
          err instanceof Error ? err.message : "Could not cancel booking.",
        variant: "error",
      });
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleRemoveWishlist = async (farmId: string) => {
    try {
      await dashboardApi.removeWishlistFarm(farmId);
      await loadDashboard();
      toast({
        title: "Removed from wishlist",
        description: "Farm removed from your saved list.",
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Action failed",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewFarmId) {
      toast({
        title: "Select a farm",
        description: "Choose a farm from your bookings or wishlist to review.",
        variant: "error",
      });
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await dashboardApi.createTouristReview({
        farmId: reviewFarmId,
        rating: reviewRating,
        comment: reviewComment,
      });
      setReviewComment("");
      await loadDashboard();
      toast({
        title: "Review submitted",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not submit review",
        description:
          err instanceof Error ? err.message : "Please check your review.",
        variant: "error",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    if (!window.confirm("Delete this review?")) return;
    try {
      await dashboardApi.deleteTouristReview(reviewId);
      await loadDashboard();
      toast({
        title: "Review deleted",
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Delete failed",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    }
  };

  const todayYmd = new Date().toISOString().slice(0, 10);
  const upcomingList =
    data?.bookings.filter(
      (b) => ["pending", "confirmed"].includes(b.status) && b.bookingDate >= todayYmd
    ) || [];
  const previousList =
    data?.bookings.filter(
      (b) =>
        !["pending", "confirmed"].includes(b.status) || b.bookingDate < todayYmd
    ) || [];
  const shownBookings = bookingTab === "upcoming" ? upcomingList : previousList;

  // Unique farms available for reviewing (from wishlist + bookings)
  const reviewableFarmsMap = new Map<string, string>();
  data?.wishlist.forEach((f) => reviewableFarmsMap.set(f._id, f.farmName));
  data?.bookings.forEach((b) => {
    if (typeof b.farm === "object") {
      reviewableFarmsMap.set(b.farm._id, b.farm.farmName);
    }
  });
  const reviewableFarms = Array.from(reviewableFarmsMap.entries());

  return (
    <DashboardShell
      portalTitle="Tourist Portal"
      portalSubtitle={user?.email || "Traveler"}
      navItems={navItems}
      headerBadge="Role: Tourist"
      headerTitle={`Welcome, ${user?.name || "Traveler"}!`}
      headerSubtitle="Track your farm visits, manage your wishlist, share reviews, and explore rural India."
      headerActions={
        <Button asChild size="sm">
          <Link href="/explore-farms">
            <span>Explore Farms</span>
            <ArrowRight className="h-4 w-4 ml-1" />
          </Link>
        </Button>
      }
    >
      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-8">
          {user && !user.isVerified && (
            <div className="rounded-3xl bg-amber-50 border border-amber-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 text-sm text-amber-900">
                <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                <span>
                  Your email address is not verified yet. Verify with OTP to
                  unlock full booking alerts.
                </span>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link
                  href={`/verify-email?email=${encodeURIComponent(user.email)}`}
                >
                  Verify Email
                </Link>
              </Button>
            </div>
          )}

          {/* KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Upcoming Bookings"
              value={data.stats.upcomingBookings}
              helper={`${data.stats.pendingBookings} pending • ${data.stats.confirmedBookings} confirmed`}
              icon={CalendarCheck}
              accent="forest"
            />
            <StatsCard
              label="Completed Trips"
              value={data.stats.completedBookings}
              helper={`${data.stats.totalBookings} total bookings`}
              icon={Compass}
              accent="sage"
            />
            <StatsCard
              label="Saved Wishlist"
              value={data.stats.wishlistCount}
              helper="Favourite rural farms"
              icon={Heart}
              accent="earth"
            />
            <StatsCard
              label="Reviews Shared"
              value={data.stats.reviewsCount}
              helper="Community feedback"
              icon={Star}
              accent="cream"
            />
          </div>

          {/* Bookings + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                    My Farm Bookings
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Status tracking &amp; quick cancellation
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(["upcoming", "previous"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setBookingTab(t)}
                      className={`rounded-full px-3.5 py-1 text-xs font-medium border ${
                        bookingTab === t
                          ? "bg-[#1B4332] text-white border-[#1B4332]"
                          : "bg-[#FAF8F2] text-[#1F2937] border-[#D8D0C0]"
                      }`}
                    >
                      {t === "upcoming"
                        ? `Upcoming (${upcomingList.length})`
                        : `Previous (${previousList.length})`}
                    </button>
                  ))}
                </div>
              </div>

              {shownBookings.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title={`No ${bookingTab} bookings`}
                  description="Explore verified organic farms and book your next countryside visit."
                  actionLabel="Explore Farms"
                  actionHref="/explore-farms"
                />
              ) : (
                <div className="space-y-3">
                  {shownBookings.slice(0, 5).map((b) => {
                    const farm = typeof b.farm === "object" ? b.farm : null;
                    return (
                      <div
                        key={b._id}
                        className="rounded-xl border border-[#EFECE3] bg-[#FAF8F2] p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1B4332]">
                            {farm?.farmName || "Farm Visit"}{" "}
                            <span className="text-xs font-normal text-[#6B7280]">
                              ({b.bookingCode})
                            </span>
                          </p>
                          <p className="text-xs text-[#4B5563] mt-0.5">
                            {b.bookingDate} • {b.timeSlot} • {b.visitors}{" "}
                            visitor(s) • ₹{b.totalAmount}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              b.status === "confirmed" ||
                              b.status === "completed"
                                ? "forest"
                                : b.status === "pending"
                                  ? "earth"
                                  : "outline"
                            }
                          >
                            {b.status}
                          </Badge>
                          {["pending", "confirmed"].includes(b.status) && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={busyBookingId === b._id}
                              onClick={() =>
                                handleCancelBooking(b._id, b.bookingCode)
                              }
                              className="text-red-600 border-red-200 hover:bg-red-50 h-8 text-xs"
                            >
                              {busyBookingId === b._id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <XCircle className="h-3.5 w-3.5 mr-1" />
                              )}
                              Cancel
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div className="pt-1 text-right">
                    <Link
                      href="/buyer/bookings"
                      className="text-xs font-semibold text-[#52B788] hover:underline"
                    >
                      View all bookings →
                    </Link>
                  </div>
                </div>
              )}
            </section>

            <div className="lg:col-span-4 space-y-6">
              <NotificationsPanel notifications={data.notifications} />

              {/* Farm Exploration Shortcut */}
              <div className="rounded-2xl bg-[#1B4332] text-white p-5 space-y-3">
                <h3 className="font-serif text-lg font-semibold">
                  Discover Rural India
                </h3>
                <p className="text-xs text-[#D8F3DC]/90 leading-relaxed">
                  Filter verified farms by state, organic practices, and
                  available produce.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    asChild
                    size="sm"
                    className="bg-white text-[#1B4332] hover:bg-[#D8F3DC]"
                  >
                    <Link href="/explore-farms">Explore Farms</Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="border-white/30 text-white hover:bg-white/10"
                  >
                    <Link href="/profile">Edit Profile</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          {/* Wishlist & Reviews */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Wishlist Management */}
            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[#1B4332] flex items-center gap-2">
                  <Heart className="h-5 w-5 text-[#A47148]" />
                  Saved Wishlist ({data.wishlist.length})
                </h2>
                <Link
                  href="/explore-farms"
                  className="text-xs font-medium text-[#52B788] hover:underline"
                >
                  Browse farms
                </Link>
              </div>
              {data.wishlist.length === 0 ? (
                <p className="text-sm text-[#6B7280] py-4">
                  No farms saved to your wishlist yet. Click the favourite button
                  on any farm profile to save it here.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.wishlist.map((farm) => (
                    <div
                      key={farm._id}
                      className="rounded-xl border border-[#EFECE3] bg-[#FAF8F2] p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/explore-farms/${farm._id}`}
                          className="font-semibold text-sm text-[#1B4332] hover:underline truncate block"
                        >
                          {farm.farmName}
                        </Link>
                        {farm.location && (
                          <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                            <MapPin className="h-3 w-3 text-[#52B788]" />
                            {farm.location.district}, {farm.location.state}
                          </p>
                        )}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRemoveWishlist(farm._id)}
                        className="text-red-600 hover:bg-red-50"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Reviews & Ratings */}
            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332] flex items-center gap-2">
                <Star className="h-5 w-5 text-[#A47148]" />
                My Reviews &amp; Ratings
              </h2>

              {reviewableFarms.length > 0 && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-4 space-y-3"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={reviewFarmId}
                      onChange={(e) => setReviewFarmId(e.target.value)}
                      className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs text-[#1B4332]"
                    >
                      {reviewableFarms.map(([id, name]) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={reviewRating}
                      onChange={(e) => setReviewRating(Number(e.target.value))}
                      className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs text-[#1B4332]"
                    >
                      {[5, 4, 3, 2, 1].map((r) => (
                        <option key={r} value={r}>
                          {r} Star{r > 1 ? "s" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Share your farmstay or harvest experience..."
                    className="w-full rounded-lg border border-[#D8D0C0] bg-white p-2.5 text-xs text-[#1F2937]"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={submittingReview}>
                      {submittingReview ? "Posting..." : "Post Review"}
                    </Button>
                  </div>
                </form>
              )}

              {data.reviews.length === 0 ? (
                <p className="text-sm text-[#6B7280] py-2">
                  You have not posted any farm reviews yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.reviews.map((rev) => {
                    const farmName =
                      typeof rev.farmId === "object"
                        ? rev.farmId.farmName
                        : "Farm";
                    return (
                      <div
                        key={rev._id}
                        className="rounded-xl border border-[#EFECE3] p-3.5 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1B4332]">
                            {farmName} • ★ {rev.rating}/5
                          </span>
                          <button
                            type="button"
                            onClick={() => handleDeleteReview(rev._id)}
                            className="text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                        <p className="text-[#4B5563]">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Payment History (Demo Mode) */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Payment History (Demo Mode)
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Simulated transactions for demonstration purposes only — no
                  real money was charged.
                </p>
              </div>
              <Badge variant="earth">DEMO MODE</Badge>
            </div>

            {payments.length === 0 && demoPayments.length === 0 ? (
              <p className="text-sm text-[#6B7280] py-2">
                No simulated payment transactions yet. Pay for a booking from{" "}
                <Link
                  href="/buyer/bookings"
                  className="text-[#1B4332] underline font-medium"
                >
                  My Bookings
                </Link>
                .
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#F3EFE4] text-[#6B7280]">
                      <th className="py-2 pr-3">Payment Ref</th>
                      <th className="py-2 pr-3">Booking Ref</th>
                      <th className="py-2 pr-3">Farm</th>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3 text-right">Amount</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFE4]">
                    {demoPayments.map((dp) => (
                      <tr key={dp.id}>
                        <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                          {dp.paymentReference}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {dp.bookingCode}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {dp.farmTitle}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {dp.paymentMethod}
                        </td>
                        <td className="py-2.5 pr-3 text-[#6B7280]">
                          {new Date(dp.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge
                            variant={
                              dp.status === "SUCCESS" ? "forest" : "earth"
                            }
                          >
                            {dp.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold text-[#1B4332]">
                          {formatCurrency(dp.amount)}
                        </td>
                        <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                          {dp.status === "SUCCESS" ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  !window.confirm(
                                    `Simulate refund for ${dp.paymentReference} and cancel booking ${dp.bookingCode}?`
                                  )
                                )
                                  return;
                                refundDemoPayment(dp.id);
                                toast({
                                  title: "Demo Refund Processed",
                                  description: `Simulated refund issued for ${dp.paymentReference}.`,
                                  variant: "info",
                                });
                              }}
                              className="text-red-600 underline font-medium"
                            >
                              Refund
                            </button>
                          ) : (
                            <span className="text-[#6B7280]">
                              {dp.refundReference || "Refunded"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                    {payments.map((p) => {
                      const bk =
                        typeof p.bookingId === "object" ? p.bookingId : null;
                      const fm =
                        typeof p.farmId === "object" ? p.farmId : null;
                      return (
                        <tr key={p._id}>
                          <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                            {p.paymentReference}
                          </td>
                          <td className="py-2.5 pr-3 text-[#4B5563]">
                            {bk?.bookingCode || "—"}
                          </td>
                          <td className="py-2.5 pr-3 text-[#4B5563]">
                            {fm?.farmName || "Farm"}
                          </td>
                          <td className="py-2.5 pr-3 text-[#4B5563]">
                            {p.paymentMethod}
                          </td>
                          <td className="py-2.5 pr-3 text-[#6B7280]">
                            {new Date(p.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-2.5 pr-3">
                            <Badge
                              variant={
                                p.status === "SUCCESS"
                                  ? "forest"
                                  : p.status === "FAILED"
                                  ? "outline"
                                  : "earth"
                              }
                            >
                              {p.status}
                            </Badge>
                          </td>
                          <td className="py-2.5 pr-3 text-right font-bold text-[#1B4332]">
                            {formatCurrency(p.amount)}
                          </td>
                          <td className="py-2.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedPayment(
                                  selectedPayment?._id === p._id ? null : p
                                )
                              }
                              className="text-[#1B4332] underline font-medium"
                            >
                              Details
                            </button>
                            {p.status === "SUCCESS" && (
                              <>
                                <a
                                  href={paymentApi.getReceiptUrl(p._id)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#52B788] underline font-semibold"
                                >
                                  Receipt PDF
                                </a>
                                <button
                                  type="button"
                                  disabled={refundingId === p._id}
                                  onClick={async () => {
                                    if (
                                      !window.confirm(
                                        `Simulate refund for ${p.paymentReference} and cancel booking?`
                                      )
                                    )
                                      return;
                                    setRefundingId(p._id);
                                    try {
                                      const res = await paymentApi.refundPayment(
                                        p._id,
                                        "Requested from Tourist Dashboard"
                                      );
                                      await loadDashboard();
                                      toast({
                                        title: "Demo Refund Processed",
                                        description: res.message,
                                        variant: "info",
                                      });
                                    } catch (err) {
                                      toast({
                                        title: "Refund failed",
                                        description:
                                          err instanceof Error
                                            ? err.message
                                            : "Error",
                                        variant: "error",
                                      });
                                    } finally {
                                      setRefundingId(null);
                                    }
                                  }}
                                  className="text-red-600 underline font-medium"
                                >
                                  {refundingId === p._id
                                    ? "Refunding..."
                                    : "Refund"}
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {selectedPayment && (
              <div className="rounded-xl border border-[#E6DFD1] bg-[#FAF8F2] p-4 text-xs space-y-1">
                <div className="flex items-center justify-between font-semibold text-[#1B4332]">
                  <span>
                    Transaction Details: {selectedPayment.paymentReference} (DEMO)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedPayment(null)}
                    className="underline"
                  >
                    Close
                  </button>
                </div>
                <p className="text-[#4B5563]">
                  Type: {selectedPayment.transactionType} • Currency:{" "}
                  {selectedPayment.currency} • Receipt:{" "}
                  {selectedPayment.receiptNumber || "N/A"}
                  {selectedPayment.refundReference
                    ? ` • Refund Ref: ${selectedPayment.refundReference}`
                    : ""}
                </p>
                {selectedPayment.failureReason && (
                  <p className="text-red-600">
                    Note: {selectedPayment.failureReason}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Cancellation & Refund History */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Cancellation &amp; Refund History (Demo Mode)
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Track your cancellation requests, admin decisions, and simulated
                  refunds.
                </p>
              </div>
              <Badge variant="cream">{cancellations.length} Record(s)</Badge>
            </div>

            {cancellations.length === 0 ? (
              <p className="text-sm text-[#6B7280] py-2">
                No cancellation or refund requests recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#F3EFE4] text-[#6B7280]">
                      <th className="py-2 pr-3">Booking Ref</th>
                      <th className="py-2 pr-3">Farm</th>
                      <th className="py-2 pr-3">Request Date</th>
                      <th className="py-2 pr-3">Reason</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3 text-right">Refund (Demo)</th>
                      <th className="py-2 text-right">Refund Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFE4]">
                    {cancellations.map((c) => (
                      <tr key={c._id}>
                        <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                          {c.bookingCode}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {c.farm?.farmName || "Farm"}
                        </td>
                        <td className="py-2.5 pr-3 text-[#6B7280]">
                          {c.cancellationRequest?.requestedAt
                            ? new Date(
                                c.cancellationRequest.requestedAt
                              ).toLocaleDateString()
                            : c.bookingDate}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {c.cancellationRequest?.reason || "Cancelled"}
                        </td>
                        <td className="py-2.5 pr-3">
                          <Badge variant="earth">
                            {c.cancellationRequest?.status ||
                              c.lifecycleStatus ||
                              c.status}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-bold text-[#1B4332]">
                          {formatCurrency(
                            c.payment?.refundAmount ??
                              c.cancellationRequest?.estimatedRefundAmount ??
                              0
                          )}
                        </td>
                        <td className="py-2.5 text-right text-[#4B5563]">
                          {c.payment?.refundStatus || "PENDING"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

export default function TouristDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <TouristDashboardContent />
    </ProtectedRoute>
  );
}
