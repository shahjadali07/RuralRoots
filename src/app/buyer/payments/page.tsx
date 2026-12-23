"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CreditCard, Download, ArrowRight } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  DemoPaymentStatus,
  paymentApi,
  PaymentRecord,
} from "@/lib/api/paymentApi";
import { formatCurrency } from "@/lib/utils";

const STATUS_FILTERS: Array<"ALL" | DemoPaymentStatus> = [
  "ALL",
  "PENDING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
  "CANCELLED",
];

function BuyerPaymentsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | DemoPaymentStatus>(
    "ALL"
  );
  const [selected, setSelected] = useState<PaymentRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadPayments = useCallback(async () => {
    const res = await paymentApi.getMyPayments();
    setPayments(res.payments);
  }, []);

  useEffect(() => {
    let active = true;
    paymentApi
      .getMyPayments()
      .then((res) => {
        if (active) setPayments(res.payments);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load payment history",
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

  const handleRequestRefund = async (payment: PaymentRecord) => {
    const reason = window.prompt(
      `Request simulated refund for ${payment.paymentReference}? Enter reason:`
    );
    if (!reason || reason.trim().length < 2) return;
    setBusyId(payment._id);
    try {
      const res = await paymentApi.requestRefund(payment._id, reason.trim());
      await loadPayments();
      toast({
        title: "Refund Request Submitted",
        description: res.message,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Refund request failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const filtered =
    statusFilter === "ALL"
      ? payments
      : payments.filter((p) => p.status === statusFilter);

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle="Payment History (Demo Mode)"
      headerSubtitle="Simulated payment transactions — no real money is transferred."
      headerActions={
        <Button asChild size="sm">
          <Link href="/buyer/bookings">
            My Bookings <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                  statusFilter === st
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-white text-[#1F2937] border-[#D8D0C0]"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
          <Badge variant="earth">SIMULATED PAYMENT - DEMO</Badge>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment transactions found"
            description="No simulated payments match this filter."
            actionLabel="View My Bookings"
            actionHref="/buyer/bookings"
          />
        ) : (
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 overflow-x-auto space-y-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                  <th className="py-2.5 pr-3">Transaction ID</th>
                  <th className="py-2.5 pr-3">Booking</th>
                  <th className="py-2.5 pr-3">Farm</th>
                  <th className="py-2.5 pr-3">Method</th>
                  <th className="py-2.5 pr-3">Date</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE4]">
                {filtered.map((p) => {
                  const bk =
                    typeof p.bookingId === "object" ? p.bookingId : null;
                  const fm = typeof p.farmId === "object" ? p.farmId : null;
                  return (
                    <tr key={p._id}>
                      <td className="py-3 pr-3 font-bold text-[#1B4332]">
                        {p.paymentReference}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {bk?.bookingCode || "—"}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {fm?.farmName || "Farm"}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {p.paymentMethod}
                      </td>
                      <td className="py-3 pr-3 text-[#6B7280]">
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-3">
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
                        {p.refundRequestStatus === "REQUESTED" && (
                          <span className="block text-[10px] text-amber-700 mt-0.5">
                            Refund Pending Admin
                          </span>
                        )}
                      </td>
                      <td className="py-3 pr-3 text-right font-bold text-[#1B4332]">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="py-3 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelected(selected?._id === p._id ? null : p)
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
                              className="inline-flex items-center gap-1 text-[#52B788] underline font-semibold"
                            >
                              <Download className="h-3 w-3" />
                              Receipt
                            </a>
                            {p.refundRequestStatus !== "REQUESTED" && (
                              <button
                                type="button"
                                disabled={busyId === p._id}
                                onClick={() => handleRequestRefund(p)}
                                className="text-red-600 underline font-medium"
                              >
                                Request Refund
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {selected && (
              <div className="rounded-xl border border-[#E6DFD1] bg-[#FAF8F2] p-4 text-xs space-y-1">
                <div className="flex justify-between font-semibold text-[#1B4332]">
                  <span>
                    {selected.paymentReference} — SIMULATED TRANSACTION
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="underline"
                  >
                    Close
                  </button>
                </div>
                <p className="text-[#4B5563]">
                  Method: {selected.paymentMethod} • Status: {selected.status} •
                  Receipt: {selected.receiptNumber || "N/A"}
                  {selected.refundReference
                    ? ` • Refund Ref: ${selected.refundReference}`
                    : ""}
                </p>
                {selected.failureReason && (
                  <p className="text-red-600">
                    Reason: {selected.failureReason}
                  </p>
                )}
                {selected.refundDecisionReason && (
                  <p className="text-[#1B4332]">
                    Admin Refund Decision: {selected.refundDecisionReason}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function BuyerPaymentsPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerPaymentsContent />
    </ProtectedRoute>
  );
}
