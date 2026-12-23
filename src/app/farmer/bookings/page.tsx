"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Users,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  BookingRecord,
  BookingStatus,
  FarmerBookingStats,
  bookingApi,
} from "@/lib/api/bookingApi";
import { lifecycleApi } from "@/lib/api/lifecycleApi";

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

function FarmerBookingsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [stats, setStats] = useState<FarmerBookingStats>({
    pending: 0,
    confirmed: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0,
  });
  const [filter, setFilter] = useState<string>("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>(
    {}
  );

  const refresh = async () => {
    const res = await bookingApi.getFarmerBookings("all");
    setBookings(res.bookings);
    setStats(res.stats);
  };

  useEffect(() => {
    let active = true;
    bookingApi
      .getFarmerBookings("all")
      .then((res) => {
        if (!active) return;
        setBookings(res.bookings);
        setStats(res.stats);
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

  const handleAction = async (id: string, status: BookingStatus) => {
    setBusyId(id);
    try {
      const res = await bookingApi.updateBookingStatus(id, {
        status,
        rejectionReason: status === "rejected" ? rejectReasons[id] || "" : "",
      });
      await refresh();
      toast({
        title: `Booking ${status}`,
        description: res.message,
        variant: status === "rejected" ? "info" : "success",
      });
    } catch (err) {
      toast({
        title: "Action failed",
        description:
          err instanceof Error ? err.message : "Could not update booking.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    filter === "all" ? bookings : bookings.filter((b) => b.status === filter);

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Farmer Portal"
      navItems={FARMER_NAV_ITEMS}
      headerTitle="Farm Visit Bookings"
      headerSubtitle="Review incoming visitor booking requests, confirm slots, and track completed stays."
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/farmer/availability">
            Manage Calendar <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <StatsCard
              label="Pending Requests"
              value={stats.pending}
              icon={Clock}
              accent="earth"
            />
            <StatsCard
              label="Confirmed"
              value={stats.confirmed}
              icon={CalendarCheck}
              accent="forest"
            />
            <StatsCard
              label="Completed"
              value={stats.completed}
              icon={CheckCircle2}
              accent="sage"
            />
            <StatsCard
              label="Rejected"
              value={stats.rejected}
              icon={Ban}
              accent="cream"
            />
            <StatsCard
              label="Cancelled"
              value={stats.cancelled}
              icon={XCircle}
              accent="cream"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { key: "all", label: "All" },
              { key: "pending", label: "Pending Requests" },
              { key: "confirmed", label: "Confirmed" },
              { key: "completed", label: "Completed" },
              { key: "rejected", label: "Rejected" },
              { key: "cancelled", label: "Cancelled" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                  filter === tab.key
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-white text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No bookings in this category"
              description="Visitor booking requests for your configured farm availability will appear here."
              actionLabel="Configure Availability"
              actionHref="/farmer/availability"
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((booking) => {
                const customer =
                  typeof booking.customer === "object"
                    ? booking.customer
                    : null;
                const farm =
                  typeof booking.farm === "object" ? booking.farm : null;
                const busy = busyId === booking._id;

                return (
                  <div
                    key={booking._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3EFE4] pb-3">
                      <div>
                        <p className="text-sm font-bold text-[#1B4332]">
                          {booking.bookingCode} • {farm?.farmName || "Farm"}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          Visit Date: <strong>{booking.bookingDate}</strong> •{" "}
                          {booking.timeSlot}
                        </p>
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                      <div className="rounded-xl bg-[#FAF8F2] p-3.5 space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                          Customer Details
                        </p>
                        <p className="font-semibold text-[#1B4332]">
                          {customer?.name || "Guest"}
                        </p>
                        <p className="text-xs text-[#4B5563]">
                          {customer?.email}
                          {customer?.phone ? ` • ${customer.phone}` : ""}
                        </p>
                        {booking.notes && (
                          <p className="text-xs text-[#6B7280] pt-1">
                            Note: {booking.notes}
                          </p>
                        )}
                      </div>

                      <div className="rounded-xl bg-[#FAF8F2] p-3.5 space-y-1">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                          Booking Summary
                        </p>
                        <p className="flex items-center gap-1.5 font-medium text-[#1B4332]">
                          <Users className="h-4 w-4 text-[#52B788]" />
                          {booking.visitors} Visitor(s) × ₹
                          {booking.pricePerVisitor}
                        </p>
                        {booking.rejectionReason && (
                          <p className="text-xs text-red-600">
                            Rejection reason: {booking.rejectionReason}
                          </p>
                        )}
                        {booking.cancellationReason && (
                          <p className="text-xs text-[#6B7280]">
                            Cancellation reason: {booking.cancellationReason}
                          </p>
                        )}
                      </div>
                    </div>

                    {booking.status === "pending" && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Input
                          value={rejectReasons[booking._id] || ""}
                          onChange={(e) =>
                            setRejectReasons((prev) => ({
                              ...prev,
                              [booking._id]: e.target.value,
                            }))
                          }
                          placeholder="Optional rejection reason..."
                          className="max-w-xs h-9 text-xs"
                        />
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            handleAction(booking._id, "confirmed")
                          }
                        >
                          {busy ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Accept Booking
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => handleAction(booking._id, "rejected")}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          <XCircle className="mr-1.5 h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    )}

                    {booking.status === "confirmed" && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          type="button"
                          size="sm"
                          disabled={busy}
                          onClick={() =>
                            handleAction(booking._id, "completed")
                          }
                        >
                          {busy ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Mark Completed
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={async () => {
                            const reason = window.prompt(
                              "Enter mandatory reason for host cancellation request (sent to Admin for review):"
                            );
                            if (!reason || reason.trim().length < 3) return;
                            setBusyId(booking._id);
                            try {
                              const res =
                                await lifecycleApi.requestFarmerCancellation(
                                  booking._id,
                                  { reason: reason.trim() }
                                );
                              toast({
                                title: "Cancellation Requested",
                                description: res.message,
                                variant: "info",
                              });
                              const refreshed =
                                await bookingApi.getFarmerBookings(filter);
                              setBookings(refreshed.bookings);
                              setStats(refreshed.stats);
                            } catch (err) {
                              toast({
                                title: "Request failed",
                                description:
                                  err instanceof Error ? err.message : "Error",
                                variant: "error",
                              });
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Request Cancellation
                        </Button>
                      </div>
                    )}

                    {(
                      booking as unknown as {
                        modificationRequest?: {
                          status?: string;
                          requestedCheckInDate?: string;
                          requestedVisitors?: number;
                        };
                      }
                    ).modificationRequest?.status === "PENDING" && (
                      <div className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-3 text-xs flex flex-wrap items-center justify-between gap-2">
                        <span>
                          Modification requested:{" "}
                          <strong>
                            {
                              (
                                booking as unknown as {
                                  modificationRequest: {
                                    requestedCheckInDate: string;
                                    requestedVisitors: number;
                                  };
                                }
                              ).modificationRequest.requestedCheckInDate
                            }
                          </strong>{" "}
                          (
                          {
                            (
                              booking as unknown as {
                                modificationRequest: {
                                  requestedVisitors: number;
                                };
                              }
                            ).modificationRequest.requestedVisitors
                          }{" "}
                          guests)
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={async () => {
                              setBusyId(booking._id);
                              try {
                                await lifecycleApi.decideModification(
                                  booking._id,
                                  { decision: "APPROVE" }
                                );
                                toast({
                                  title: "Modification Approved",
                                  variant: "success",
                                });
                                const refreshed =
                                  await bookingApi.getFarmerBookings(filter);
                                setBookings(refreshed.bookings);
                              } catch (err) {
                                toast({
                                  title: "Action failed",
                                  description:
                                    err instanceof Error
                                      ? err.message
                                      : "Error",
                                  variant: "error",
                                });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Approve Change
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={async () => {
                              setBusyId(booking._id);
                              try {
                                await lifecycleApi.decideModification(
                                  booking._id,
                                  {
                                    decision: "REJECT",
                                    decisionReason: "Unavailable on new date",
                                  }
                                );
                                toast({
                                  title: "Modification Rejected",
                                  variant: "info",
                                });
                                const refreshed =
                                  await bookingApi.getFarmerBookings(filter);
                                setBookings(refreshed.bookings);
                              } catch (err) {
                                toast({
                                  title: "Action failed",
                                  description:
                                    err instanceof Error
                                      ? err.message
                                      : "Error",
                                  variant: "error",
                                });
                              } finally {
                                setBusyId(null);
                              }
                            }}
                          >
                            Reject Change
                          </Button>
                        </div>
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

export default function FarmerBookingsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerBookingsContent />
    </ProtectedRoute>
  );
}
