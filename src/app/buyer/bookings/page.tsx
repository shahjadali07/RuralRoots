"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Clock,
  Users,
  XCircle,
  ArrowRight,
  Loader2,
  MapPin,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { BookingRecord, BookingStatus, bookingApi } from "@/lib/api/bookingApi";
import {
  CancellationPolicyQuote,
  lifecycleApi,
  ModificationQuote,
} from "@/lib/api/lifecycleApi";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

const STATUS_BADGE: Record<
  BookingStatus,
  "default" | "forest" | "earth" | "cream" | "outline"
> = {
  pending: "earth",
  confirmed: "forest",
  rejected: "outline",
  cancelled: "outline",
  completed: "forest",
};

function BuyerBookingsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [tab, setTab] = useState<
    "upcoming" | "pending" | "confirmed" | "cancelled" | "completed"
  >("upcoming");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Cancellation modal state
  const [cancelTarget, setCancelTarget] = useState<BookingRecord | null>(null);
  const [cancelQuote, setCancelQuote] =
    useState<CancellationPolicyQuote | null>(null);
  const [cancelReason, setCancelReason] = useState("Change of travel plans");
  const [cancelComments, setCancelComments] = useState("");

  // Modification modal state
  const [modTarget, setModTarget] = useState<BookingRecord | null>(null);
  const [modDate, setModDate] = useState("");
  const [modCheckOut, setModCheckOut] = useState("");
  const [modGuests, setModGuests] = useState(2);
  const [modReason, setModReason] = useState("");
  const [modQuote, setModQuote] = useState<ModificationQuote | null>(null);

  const reloadBookings = async () => {
    const res = await bookingApi.getMyBookings("all");
    setBookings(res.bookings);
  };

  useEffect(() => {
    let active = true;
    bookingApi
      .getMyBookings("all")
      .then((res) => {
        if (active) setBookings(res.bookings);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load bookings",
          description:
            err instanceof Error ? err.message : "Please try again shortly.",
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

  const openCancelModal = async (booking: BookingRecord) => {
    setCancelTarget(booking);
    setCancelQuote(null);
    setCancelReason("Change of travel plans");
    setCancelComments("");
    try {
      const res = await lifecycleApi.getCancellationQuote(booking._id);
      setCancelQuote(res.quote.policy);
    } catch {
      // ignore
    }
  };

  const handleSubmitCancellation = async () => {
    if (!cancelTarget) return;
    if (
      !window.confirm(
        `Submit cancellation request for ${cancelTarget.bookingCode}?`
      )
    )
      return;
    setBusyId(cancelTarget._id);
    try {
      const res = await lifecycleApi.requestTouristCancellation(
        cancelTarget._id,
        { reason: cancelReason, comments: cancelComments }
      );
      await reloadBookings();
      setCancelTarget(null);
      toast({
        title: "Cancellation Requested",
        description: res.message,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Cancellation request failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const openModifyModal = (booking: BookingRecord) => {
    setModTarget(booking);
    setModDate(booking.bookingDate);
    setModCheckOut(booking.bookingDate);
    setModGuests(booking.visitors);
    setModReason("");
    setModQuote(null);
  };

  const handleCheckModQuote = async () => {
    if (!modTarget) return;
    try {
      const res = await lifecycleApi.quoteModification(modTarget._id, {
        requestedCheckInDate: modDate,
        requestedCheckOutDate: modCheckOut || modDate,
        requestedVisitors: modGuests,
      });
      setModQuote(res.quote);
    } catch (err) {
      setModQuote(null);
      toast({
        title: "Unavailable for modification",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleSubmitModification = async () => {
    if (!modTarget || !modQuote) return;
    if (
      !window.confirm(
        `Submit modification request for ${modTarget.bookingCode}?`
      )
    )
      return;
    setBusyId(modTarget._id);
    try {
      const res = await lifecycleApi.requestModification(modTarget._id, {
        requestedCheckInDate: modQuote.requestedCheckInDate,
        requestedCheckOutDate: modQuote.requestedCheckOutDate,
        requestedVisitors: modQuote.requestedVisitors,
        reason: modReason,
        confirm: true,
      });
      await reloadBookings();
      setModTarget(null);
      toast({
        title: "Modification Requested",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Modification failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const todayYmd = new Date().toISOString().slice(0, 10);
  const filtered = bookings.filter((b) => {
    if (tab === "upcoming") {
      return (
        ["pending", "confirmed"].includes(b.status) && b.bookingDate >= todayYmd
      );
    }
    return b.status === tab;
  });

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle="My Farm Bookings"
      headerSubtitle="View upcoming farm visits, booking confirmations, and manage cancellations."
      headerActions={
        <Button asChild size="sm">
          <Link href="/explore-farms">
            Explore Farms <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : bookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No farm bookings yet"
          description="Browse verified farms and book an authentic countryside visit."
          actionLabel="Explore Farms"
          actionHref="/explore-farms"
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "upcoming", label: "Upcoming" },
                { key: "pending", label: "Pending" },
                { key: "confirmed", label: "Confirmed" },
                { key: "cancelled", label: "Cancelled" },
                { key: "completed", label: "Completed" },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                  tab === t.key
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-white text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title={`No ${tab} bookings`}
              description="Switch tabs above or explore more farms to schedule a visit."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((booking) => {
                const farm =
                  typeof booking.farm === "object" ? booking.farm : null;
                const img = farm?.farmImages?.[0] || "/images/farm-coorg.jpg";

                return (
                  <div
                    key={booking._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                  >
                    <div className="h-28 w-full sm:w-32 rounded-xl overflow-hidden bg-[#EFECE3] shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img}
                        alt={farm?.farmName || "Farm"}
                        className="h-full w-full object-cover"
                      />
                    </div>

                    <div className="flex-1 flex flex-col justify-between gap-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-semibold text-[#A47148]">
                            {booking.bookingCode}
                          </p>
                          <h3 className="font-semibold text-base text-[#1B4332]">
                            {farm?.farmName || "Farm Visit"}
                          </h3>
                          {farm?.location && (
                            <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                              <MapPin className="h-3 w-3 text-[#52B788]" />
                              {[
                                farm.location.village,
                                farm.location.district,
                                farm.location.state,
                              ]
                                .filter(Boolean)
                                .join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3">
                          <Badge variant={STATUS_BADGE[booking.status]}>
                            {booking.status.toUpperCase()}
                          </Badge>
                          <span className="text-base font-bold text-[#1B4332]">
                            ₹{booking.totalAmount}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F3EFE4] text-xs text-[#4B5563]">
                        <div className="flex flex-wrap items-center gap-4">
                          <span className="inline-flex items-center gap-1">
                            <CalendarCheck className="h-3.5 w-3.5 text-[#52B788]" />
                            {booking.bookingDate}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-[#52B788]" />
                            {booking.timeSlot}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Users className="h-3.5 w-3.5 text-[#52B788]" />
                            {booking.visitors} visitor(s)
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          {["pending", "confirmed"].includes(booking.status) &&
                            (booking as { paymentStatus?: string }).paymentStatus !==
                              "paid" && (
                              <Button asChild size="sm">
                                <Link href={`/checkout/${booking._id}`}>
                                  Pay Now (Demo)
                                </Link>
                              </Button>
                            )}
                          {["pending", "confirmed"].includes(booking.status) && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => openModifyModal(booking)}
                              >
                                Modify
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busyId === booking._id}
                                onClick={() => openCancelModal(booking)}
                                className="text-red-600 border-red-200 hover:bg-red-50"
                              >
                                {busyId === booking._id ? (
                                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <XCircle className="mr-1.5 h-3.5 w-3.5" />
                                )}
                                Request Cancel
                              </Button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Request Cancellation Modal */}
          {cancelTarget && (
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-bold text-[#1B4332]">
                    Request Cancellation ({cancelTarget.bookingCode})
                  </h3>
                  <Badge variant="earth">DEMO POLICY</Badge>
                </div>

                {cancelQuote && (
                  <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-3.5 text-xs space-y-1.5">
                    <p className="font-semibold text-[#1B4332]">
                      Estimated Simulated Refund:{" "}
                      {formatCurrency(cancelQuote.refundAmount)} (
                      {cancelQuote.refundPercentage}%)
                    </p>
                    <p className="text-[#6B7280]">{cancelQuote.tierLabel}</p>
                    <ul className="list-disc pl-4 text-[11px] text-[#6B7280]">
                      {cancelQuote.rulesSummary.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  <label className="block font-medium text-[#1F2937]">
                    Cancellation Reason
                  </label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5"
                  >
                    <option value="Change of travel plans">
                      Change of travel plans
                    </option>
                    <option value="Health or family emergency">
                      Health or family emergency
                    </option>
                    <option value="Weather or transport issue">
                      Weather or transport issue
                    </option>
                    <option value="Booked another farm">
                      Booked another farm
                    </option>
                  </select>
                  <textarea
                    rows={2}
                    value={cancelComments}
                    onChange={(e) => setCancelComments(e.target.value)}
                    placeholder="Optional comments for admin review..."
                    className="w-full rounded-lg border border-[#D8D0C0] p-2.5"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setCancelTarget(null)}
                  >
                    Keep Booking
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === cancelTarget._id}
                    onClick={handleSubmitCancellation}
                  >
                    Confirm Request
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Modify Booking Modal */}
          {modTarget && (
            <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-3xl bg-white p-6 space-y-4 shadow-2xl">
                <h3 className="font-serif text-xl font-bold text-[#1B4332]">
                  Modify Booking ({modTarget.bookingCode})
                </h3>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <div>
                    <label className="block font-medium mb-1">
                      New Check-in
                    </label>
                    <Input
                      type="date"
                      value={modDate}
                      onChange={(e) => setModDate(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">
                      New Check-out
                    </label>
                    <Input
                      type="date"
                      value={modCheckOut}
                      onChange={(e) => setModCheckOut(e.target.value)}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block font-medium mb-1">
                      Number of Guests
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={50}
                      value={modGuests}
                      onChange={(e) => setModGuests(Number(e.target.value))}
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="col-span-2">
                    <Input
                      value={modReason}
                      onChange={(e) => setModReason(e.target.value)}
                      placeholder="Reason for modification (optional)"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>

                {modQuote && (
                  <div className="rounded-xl bg-[#D8F3DC]/45 border border-[#52B788]/40 p-3 text-xs space-y-1">
                    <p className="font-semibold text-[#1B4332]">
                      New Total: {formatCurrency(modQuote.newTotalAmount)} (
                      {modQuote.priceDifference >= 0 ? "+" : ""}
                      {formatCurrency(modQuote.priceDifference)} diff)
                    </p>
                    <p className="text-[#4B5563]">
                      Slot: {modQuote.timeSlot} on{" "}
                      {modQuote.requestedCheckInDate}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setModTarget(null)}
                  >
                    Close
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleCheckModQuote}
                  >
                    Check Availability &amp; Price
                  </Button>
                  {modQuote && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === modTarget._id}
                      onClick={handleSubmitModification}
                    >
                      Submit Modification
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function BuyerBookingsPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerBookingsContent />
    </ProtectedRoute>
  );
}
