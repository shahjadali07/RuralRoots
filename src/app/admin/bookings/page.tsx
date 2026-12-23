"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CalendarCheck, ShieldAlert } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { adminApi, AdminBookingRecord } from "@/lib/api/adminApi";
import {
  lifecycleApi,
  LifecycleBookingRecord,
} from "@/lib/api/lifecycleApi";
import { formatCurrency } from "@/lib/utils";

function AdminBookingsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<AdminBookingRecord[]>([]);
  const [cancellations, setCancellations] = useState<LifecycleBookingRecord[]>(
    []
  );
  const [viewTab, setViewTab] = useState<"bookings" | "cancellations">(
    "cancellations"
  );
  const [statusFilter, setStatusFilter] = useState("all");
  const [cancelStatusFilter, setCancelStatusFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const [bRes, cRes] = await Promise.all([
      adminApi.getBookings({
        status: statusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
      lifecycleApi.listAdminCancellations({
        status: cancelStatusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
    ]);
    setBookings(bRes.bookings);
    setCancellations(cRes.requests);
  }, [statusFilter, cancelStatusFilter, fromDate, toDate]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.getBookings({
        status: statusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
      lifecycleApi.listAdminCancellations({
        status: cancelStatusFilter,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
    ])
      .then(([bRes, cRes]) => {
        if (!active) return;
        setBookings(bRes.bookings);
        setCancellations(cRes.requests);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load bookings",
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
  }, [statusFilter, cancelStatusFilter, fromDate, toDate, toast]);

  const handleDecision = async (
    bookingId: string,
    decision: "UNDER_REVIEW" | "APPROVE" | "REJECT"
  ) => {
    let reason = "Reviewed by admin";
    if (decision !== "UNDER_REVIEW") {
      const promptMsg =
        decision === "APPROVE"
          ? "Enter admin approval reason (triggers simulated refund per demo policy):"
          : "Enter admin rejection reason:";
      const entered = window.prompt(promptMsg);
      if (!entered || entered.trim().length < 3) return;
      reason = entered.trim();
    }
    setBusyId(bookingId);
    try {
      const res = await lifecycleApi.decideAdminCancellation(bookingId, {
        decision,
        adminDecisionReason: reason,
      });
      await loadData();
      toast({
        title: `Cancellation ${decision}`,
        description: res.message,
        variant: decision === "REJECT" ? "info" : "success",
      });
    } catch (err) {
      toast({
        title: "Decision failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle="Booking & Cancellation Management"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Platform Bookings & Cancellations"
      headerSubtitle="Audit bookings, review cancellation requests, and approve simulated demo refunds."
    >
      <div className="space-y-6">
        {/* Top Mode Tabs */}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={viewTab === "cancellations" ? "default" : "outline"}
            onClick={() => setViewTab("cancellations")}
          >
            Cancellation &amp; Refund Requests ({cancellations.length})
          </Button>
          <Button
            type="button"
            size="sm"
            variant={viewTab === "bookings" ? "default" : "outline"}
            onClick={() => setViewTab("bookings")}
          >
            All Platform Bookings ({bookings.length})
          </Button>
        </div>

        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          {viewTab === "bookings" ? (
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: "All Bookings" },
                { key: "upcoming", label: "Upcoming" },
                { key: "pending", label: "Pending" },
                { key: "confirmed", label: "Confirmed" },
                { key: "completed", label: "Completed" },
                { key: "cancelled", label: "Cancelled" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                    statusFilter === tab.key
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-white text-[#1F2937] border-[#D8D0C0]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: "All Requests" },
                { key: "PENDING", label: "Pending" },
                { key: "UNDER_REVIEW", label: "Under Review" },
                { key: "APPROVED", label: "Approved" },
                { key: "REJECTED", label: "Rejected" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setCancelStatusFilter(tab.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                    cancelStatusFilter === tab.key
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-white text-[#1F2937] border-[#D8D0C0]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 text-xs w-36"
            />
            <span className="text-xs text-[#6B7280]">to</span>
            <Input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 text-xs w-36"
            />
          </div>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : viewTab === "cancellations" ? (
          cancellations.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No cancellation requests"
              description="No cancellation or refund requests match your filters."
            />
          ) : (
            <div className="space-y-4">
              {cancellations.map((c) => {
                const reqStatus = c.cancellationRequest?.status || "NONE";
                const canAct = ["PENDING", "UNDER_REVIEW"].includes(reqStatus);
                return (
                  <div
                    key={c._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-[#1B4332]">
                            {c.bookingCode}
                          </span>
                          <Badge variant="earth">{reqStatus}</Badge>
                          <Badge variant="cream">
                            Requested by {c.cancellationRequest?.requestedByRole || "tourist"}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#4B5563] mt-1">
                          Farm: <strong>{c.farm?.farmName || "Farm"}</strong> •
                          Tourist: {c.customer?.name || "Guest"} • Check-in:{" "}
                          {c.bookingDate}
                        </p>
                      </div>
                      <div className="text-right text-xs">
                        <p className="text-[#6B7280]">
                          Paid: {formatCurrency(c.payment?.amount ?? 0)} (
                          {c.payment?.paymentReference || "Unpaid"})
                        </p>
                        <p className="font-bold text-[#1B4332]">
                          Demo Refund:{" "}
                          {formatCurrency(
                            c.refundCalculation?.refundAmount ?? 0
                          )}{" "}
                          ({c.refundCalculation?.refundPercentage ?? 0}%)
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#FAF8F2] border border-[#EFECE3] p-3 text-xs space-y-1">
                      <p>
                        <strong>Reason:</strong>{" "}
                        {c.cancellationRequest?.reason || "—"}
                      </p>
                      {c.cancellationRequest?.comments && (
                        <p>
                          <strong>Comments:</strong>{" "}
                          {c.cancellationRequest.comments}
                        </p>
                      )}
                      <p className="text-[#6B7280]">
                        Policy Tier: {c.refundCalculation?.tierLabel}
                      </p>
                      {c.cancellationRequest?.adminDecisionReason && (
                        <p className="text-[#1B4332]">
                          <strong>Admin Decision:</strong>{" "}
                          {c.cancellationRequest.adminDecisionReason}
                        </p>
                      )}
                    </div>

                    {canAct && (
                      <div className="flex flex-wrap justify-end gap-2 pt-1">
                        {reqStatus === "PENDING" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busyId === c._id}
                            onClick={() =>
                              handleDecision(c._id, "UNDER_REVIEW")
                            }
                          >
                            Mark Under Review
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          disabled={busyId === c._id}
                          onClick={() => handleDecision(c._id, "APPROVE")}
                        >
                          Approve &amp; Simulate Refund
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busyId === c._id}
                          onClick={() => handleDecision(c._id, "REJECT")}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : bookings.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="No bookings found"
            description="No bookings match the selected status or date range."
          />
        ) : (
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                  <th className="py-2.5 pr-3">Booking ID</th>
                  <th className="py-2.5 pr-3">Tourist</th>
                  <th className="py-2.5 pr-3">Farmer &amp; Farm</th>
                  <th className="py-2.5 pr-3">Visit Date &amp; Slot</th>
                  <th className="py-2.5 pr-3">Guests</th>
                  <th className="py-2.5 pr-3">Amount</th>
                  <th className="py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE4]">
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td className="py-3 pr-3 font-bold text-[#1B4332]">
                      {b.bookingCode}
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#1F2937]">
                        {b.customer?.name || "Guest"}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">
                        {b.customer?.email}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <p className="font-medium text-[#1B4332]">
                        {b.farm?.farmName || "Farm"}
                      </p>
                      <p className="text-[11px] text-[#6B7280]">
                        Host: {b.farmer?.fullName || "Farmer"}
                      </p>
                    </td>
                    <td className="py-3 pr-3 text-[#4B5563]">
                      {b.bookingDate}
                      <span className="block text-[11px] text-[#6B7280]">
                        {b.timeSlot}
                      </span>
                    </td>
                    <td className="py-3 pr-3">{b.visitors}</td>
                    <td className="py-3 pr-3 font-bold text-[#1B4332]">
                      ₹{b.totalAmount}
                    </td>
                    <td className="py-3 text-right">
                      <Badge
                        variant={
                          b.status === "confirmed" || b.status === "completed"
                            ? "forest"
                            : b.status === "pending"
                              ? "earth"
                              : "outline"
                        }
                      >
                        {b.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function AdminBookingsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminBookingsContent />
    </ProtectedRoute>
  );
}
