"use client";

import React, { useState } from "react";
import { CalendarCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { BookingCard } from "@/components/dashboard/BookingCard";
import { EmptyState } from "@/components/common/EmptyState";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import { DEMO_USERS } from "@/data/dashboardData";
import { cn } from "@/lib/utils";

type FilterStatus = "all" | "pending" | "confirmed" | "completed" | "declined";

export default function HostBookingsPage() {
  const { toast } = useToast();
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const updateHostBookingStatus = useBookingStore(
    (s) => s.updateHostBookingStatus
  );
  const [filter, setFilter] = useState<FilterStatus>("all");

  const pendingCount = hostBookings.filter((b) => b.status === "pending").length;
  const filteredBookings =
    filter === "all"
      ? hostBookings
      : hostBookings.filter((b) => b.status === filter);

  const handleAccept = (id: string) => {
    updateHostBookingStatus(id, "confirmed");
    toast({
      title: "Booking Confirmed",
      description: "Traveler has been notified with farm arrival details.",
    });
  };

  const handleDecline = (id: string) => {
    updateHostBookingStatus(id, "declined");
    toast({
      title: "Booking Declined",
      description: "The dates are now open for other guests.",
      variant: "info",
    });
  };

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingCount)}
      headerBadge="Reservations"
      headerTitle="Booking Requests & Stays"
      headerSubtitle="Review incoming guest requests and manage upcoming farm arrivals."
    >
      {/* Status Filters */}
      <div className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 border border-[#1B4332]/10 shadow-xs">
        {(
          [
            { id: "all", label: "All Bookings" },
            { id: "pending", label: "Pending Requests" },
            { id: "confirmed", label: "Confirmed" },
            { id: "completed", label: "Completed" },
            { id: "declined", label: "Declined" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={cn(
              "rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              filter === tab.id
                ? "bg-[#1B4332] text-white"
                : "text-[#1F2937]/75 hover:bg-[#F8F5EC]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filteredBookings.length === 0 ? (
        <EmptyState
          icon={CalendarCheck}
          title="No bookings in this view"
          description="Try switching filters to inspect other reservation statuses."
          actionLabel="Show All Bookings"
          onAction={() => setFilter("all")}
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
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
    </DashboardShell>
  );
}
