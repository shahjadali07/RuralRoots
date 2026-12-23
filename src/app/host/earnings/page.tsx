"use client";

import React from "react";
import { Wallet, ArrowUpRight, CheckCircle2, Landmark } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { StatsCard } from "@/components/common/StatsCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import { DEMO_USERS, HOST_MONTHLY_REVENUE } from "@/data/dashboardData";
import { formatCurrency } from "@/lib/utils";

const PAYOUT_LEDGER = [
  {
    id: "PAY-2026-12",
    date: "Dec 14, 2026",
    stays: "6 completed stays",
    gross: 43636,
    farmerShare: 38400,
    bank: "Karnataka Gramin Bank ••••4821",
    status: "Settled",
  },
  {
    id: "PAY-2026-11",
    date: "Nov 15, 2026",
    stays: "9 completed stays",
    gross: 62386,
    farmerShare: 54900,
    bank: "Karnataka Gramin Bank ••••4821",
    status: "Settled",
  },
  {
    id: "PAY-2026-10",
    date: "Oct 16, 2026",
    stays: "8 completed stays",
    gross: 52840,
    farmerShare: 46500,
    bank: "Karnataka Gramin Bank ••••4821",
    status: "Settled",
  },
];

export default function HostEarningsPage() {
  const { toast } = useToast();
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const pendingCount = hostBookings.filter((b) => b.status === "pending").length;
  const total6M = HOST_MONTHLY_REVENUE.reduce((s, r) => s + r.amount, 0);

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingCount)}
      headerBadge="Payouts"
      headerTitle="Earnings & Direct Payouts"
      headerSubtitle="Transparent 88% direct farmer payouts deposited straight to your village bank account."
      headerActions={
        <Button
          size="sm"
          onClick={() =>
            toast({
              title: "Payout Statement Downloaded",
              description: "2026 seasonal earnings summary saved as CSV.",
            })
          }
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Export Statement</span>
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          label="6-Month Net Payout"
          value={formatCurrency(total6M)}
          trend="+18% YoY"
          icon={Wallet}
          accent="forest"
        />
        <StatsCard
          label="December Payout"
          value={formatCurrency(62400)}
          helper="11 stays hosted"
          icon={CheckCircle2}
          accent="sage"
        />
        <StatsCard
          label="Connected Bank"
          value="Gramin ••4821"
          helper="Instant NEFT/IMPS"
          icon={Landmark}
          accent="earth"
        />
      </div>

      <RevenueChart
        data={HOST_MONTHLY_REVENUE}
        title="Monthly Earnings Breakdown"
        subtitle="Net 88% farmer share after platform upkeep"
      />

      <div className="rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-[#1B4332]/10">
          <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
            Recent Bank Settlements
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F8F5EC] text-xs uppercase tracking-wider text-[#A47148]">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Payout ID</th>
                <th className="px-6 py-3.5 font-semibold">Date</th>
                <th className="px-6 py-3.5 font-semibold">Stays</th>
                <th className="px-6 py-3.5 font-semibold">Net Share (88%)</th>
                <th className="px-6 py-3.5 font-semibold">Account</th>
                <th className="px-6 py-3.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B4332]/8">
              {PAYOUT_LEDGER.map((row) => (
                <tr key={row.id} className="hover:bg-[#F8F5EC]/50">
                  <td className="px-6 py-4 font-semibold text-[#1B4332]">
                    {row.id}
                  </td>
                  <td className="px-6 py-4 text-[#1F2937]/75">{row.date}</td>
                  <td className="px-6 py-4 text-[#1F2937]/75">{row.stays}</td>
                  <td className="px-6 py-4 font-serif font-bold text-[#1B4332]">
                    {formatCurrency(row.farmerShare)}
                  </td>
                  <td className="px-6 py-4 text-xs text-[#1F2937]/70">
                    {row.bank}
                  </td>
                  <td className="px-6 py-4">
                    <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                      {row.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </DashboardShell>
  );
}
