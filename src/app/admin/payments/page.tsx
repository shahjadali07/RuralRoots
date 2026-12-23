"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CreditCard } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { paymentApi, PaymentRecord } from "@/lib/api/paymentApi";
import { formatCurrency } from "@/lib/utils";

function AdminPaymentsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [summary, setSummary] = useState({
    totalTransactions: 0,
    successfulCount: 0,
    failedCount: 0,
    refundedCount: 0,
    pendingCount: 0,
    totalSimulatedAmount: 0,
  });
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [selected, setSelected] = useState<PaymentRecord | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadAll = useCallback(async (st: string) => {
    const res = await paymentApi.getAdminAllPayments(st);
    setSummary(res.summary);
    setPayments(res.payments);
  }, []);

  useEffect(() => {
    let active = true;
    paymentApi
      .getAdminAllPayments(statusFilter)
      .then((res) => {
        if (!active) return;
        setSummary(res.summary);
        setPayments(res.payments);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load simulated payments",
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
  }, [statusFilter, toast]);

  const handleRefundDecision = async (
    paymentId: string,
    decision: "APPROVE" | "REJECT"
  ) => {
    const reason = window.prompt(
      `Enter admin reason to ${decision.toLowerCase()} simulated refund:`
    );
    if (!reason || reason.trim().length < 2) return;
    setBusyId(paymentId);
    try {
      const res = await paymentApi.decideRefund(paymentId, {
        decision,
        decisionReason: reason.trim(),
      });
      await loadAll(statusFilter);
      toast({
        title: `Refund ${decision}`,
        description: res.message,
        variant: decision === "APPROVE" ? "success" : "info",
      });
    } catch (err) {
      toast({
        title: "Refund action failed",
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
      portalSubtitle="Simulated Payments"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Simulated Payments & Refunds"
      headerSubtitle="Inspect demo payment transactions and approve/reject tourist refund requests."
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: "Total Simulated Txns", value: summary.totalTransactions },
            { label: "Successful", value: summary.successfulCount },
            { label: "Failed", value: summary.failedCount },
            { label: "Refunded", value: summary.refundedCount },
            {
              label: "Simulated Volume",
              value: formatCurrency(summary.totalSimulatedAmount),
            },
          ].map((k) => (
            <div
              key={k.label}
              className="rounded-2xl border border-[#E6DFD1] bg-white p-4"
            >
              <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">
                {k.label}
              </p>
              <p className="text-lg font-bold text-[#1B4332] mt-1">{k.value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {["ALL", "SUCCESS", "FAILED", "REFUNDED", "PENDING"].map((st) => (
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
          <Badge variant="earth">SIMULATED TRANSACTIONS ONLY</Badge>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No simulated transactions"
            description="No demo payment records match this filter."
          />
        ) : (
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 overflow-x-auto space-y-4">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                  <th className="py-2.5 pr-3">Transaction ID</th>
                  <th className="py-2.5 pr-3">Tourist</th>
                  <th className="py-2.5 pr-3">Booking &amp; Farm</th>
                  <th className="py-2.5 pr-3">Method</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3 text-right">Amount</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE4]">
                {payments.map((p) => {
                  const usr = typeof p.userId === "object" ? p.userId : null;
                  const bk =
                    typeof p.bookingId === "object" ? p.bookingId : null;
                  const fm = typeof p.farmId === "object" ? p.farmId : null;
                  return (
                    <tr key={p._id}>
                      <td className="py-3 pr-3 font-bold text-[#1B4332]">
                        {p.paymentReference}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {usr?.name || "Tourist"}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {bk?.bookingCode || "—"} • {fm?.farmName || "Farm"}
                      </td>
                      <td className="py-3 pr-3 text-[#4B5563]">
                        {p.paymentMethod}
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
                            Refund Requested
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
                          Inspect
                        </button>
                        {p.status === "SUCCESS" &&
                          p.refundRequestStatus === "REQUESTED" && (
                            <>
                              <Button
                                type="button"
                                size="sm"
                                disabled={busyId === p._id}
                                onClick={() =>
                                  handleRefundDecision(p._id, "APPROVE")
                                }
                              >
                                Approve Refund
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={busyId === p._id}
                                onClick={() =>
                                  handleRefundDecision(p._id, "REJECT")
                                }
                              >
                                Reject
                              </Button>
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
                    Inspect Transaction: {selected.paymentReference} (DEMO)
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
                  Type: {selected.transactionType} • Paid At:{" "}
                  {selected.paidAt
                    ? new Date(selected.paidAt).toLocaleString()
                    : "Not paid"}{" "}
                  • Refund Request: {selected.refundRequestStatus || "NONE"}
                </p>
                {selected.refundRequestReason && (
                  <p className="text-[#1B4332]">
                    Refund Reason: {selected.refundRequestReason}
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

export default function AdminPaymentsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminPaymentsContent />
    </ProtectedRoute>
  );
}
