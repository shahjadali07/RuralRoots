"use client";

import React from "react";
import Link from "next/link";
import {
  Wallet,
  CalendarCheck,
  Sprout,
  Clock,
  PlusCircle,
  Bell,
  ArrowRight,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { StatsCard } from "@/components/common/StatsCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { BookingCard } from "@/components/dashboard/BookingCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import {
  DEMO_USERS,
  HOST_MONTHLY_REVENUE,
  HOST_RECENT_ACTIVITIES,
} from "@/data/dashboardData";
import { formatCurrency } from "@/lib/utils";

export default function HostDashboardPage() {
  const { toast } = useToast();
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const hostFarms = useBookingStore((s) => s.hostFarms);
  const updateHostBookingStatus = useBookingStore(
    (s) => s.updateHostBookingStatus
  );

  const pendingRequests = hostBookings.filter((b) => b.status === "pending");
  const totalEarnings = HOST_MONTHLY_REVENUE.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  const handleAccept = (id: string) => {
    updateHostBookingStatus(id, "confirmed");
    toast({
      title: "Booking Request Approved",
      description: "Guest has been notified with check-in directions.",
    });
  };

  const handleDecline = (id: string) => {
    updateHostBookingStatus(id, "declined");
    toast({
      title: "Booking Request Declined",
      description: "Dates remain open on your harvest calendar.",
      variant: "info",
    });
  };

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingRequests.length)}
      headerBadge="Verified Farmer Host"
      headerTitle={`Namaste, ${DEMO_USERS.farmer.name}`}
      headerSubtitle="Manage your homestead bookings, harvest calendar, and direct payouts."
      headerActions={
        <Button asChild size="sm">
          <Link href="/host/farms/new">
            <PlusCircle className="h-4 w-4" />
            <span>Add New Farm</span>
          </Link>
        </Button>
      }
    >
      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          label="Total Earnings"
          value={formatCurrency(totalEarnings)}
          trend="+18% vs last season"
          helper="88% direct share"
          icon={Wallet}
          accent="forest"
        />
        <StatsCard
          label="Total Bookings"
          value={44}
          trend="+11 this month"
          helper="98% response rate"
          icon={CalendarCheck}
          accent="sage"
        />
        <StatsCard
          label="Active Farm Listings"
          value={hostFarms.length}
          helper="Eco-certified"
          icon={Sprout}
          accent="earth"
        />
        <StatsCard
          label="Pending Requests"
          value={pendingRequests.length}
          helper="Awaiting reply"
          icon={Clock}
          accent="cream"
        />
      </div>

      {/* Revenue Chart + Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7">
          <RevenueChart
            data={HOST_MONTHLY_REVENUE}
            title="Homestead Revenue Overview"
            subtitle="Direct farmer payouts settled over the last 6 months"
          />
        </div>

        <div className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Recent Activities
            </h3>
            <Bell className="h-4.5 w-4.5 text-[#A47148]" />
          </div>

          <div className="space-y-4">
            {HOST_RECENT_ACTIVITIES.map((act) => (
              <div
                key={act.id}
                className="flex items-start gap-3 pb-3.5 border-b border-[#1B4332]/8 last:border-b-0 last:pb-0"
              >
                <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[#52B788]" />
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-[#1B4332] leading-snug">
                    {act.title}
                  </p>
                  <p className="text-xs text-[#1F2937]/70 leading-relaxed">
                    {act.description}
                  </p>
                  <p className="text-[11px] font-medium text-[#A47148]">
                    {act.timeAgo}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Pending Booking Requests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Booking Requests
            </h2>
            <p className="text-xs text-[#1F2937]/65">
              Respond within 24 hours to maintain your Super Host badge.
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/host/bookings">
              <span>All Bookings</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {pendingRequests.length === 0 ? (
          <EmptyState
            icon={CalendarCheck}
            title="All caught up!"
            description="You have no pending booking requests right now. View all confirmed stays in your bookings tab."
            actionLabel="View Booking Calendar"
            actionHref="/host/bookings"
          />
        ) : (
          <div className="space-y-4">
            {pendingRequests.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                mode="host"
                onAccept={handleAccept}
                onDecline={handleDecline}
              />
            ))}
          </div>
        )}
      </section>
    </DashboardShell>
  );
}
