"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Calendar,
  MapPin,
  Users,
  Check,
  X,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { DashboardBooking } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn, formatCurrency } from "@/lib/utils";

interface BookingCardProps {
  booking: DashboardBooking;
  mode?: "tourist" | "host";
  onAccept?: (id: string) => void;
  onDecline?: (id: string) => void;
  onCancel?: (id: string) => void;
}

const STATUS_BADGE: Record<
  DashboardBooking["status"],
  { label: string; className: string }
> = {
  upcoming: {
    label: "Upcoming",
    className: "bg-[#D8F3DC] text-[#1B4332]",
  },
  confirmed: {
    label: "Confirmed",
    className: "bg-[#D8F3DC] text-[#1B4332]",
  },
  completed: {
    label: "Completed",
    className: "bg-[#1B4332]/10 text-[#1B4332]",
  },
  pending: {
    label: "Action Needed",
    className: "bg-amber-100 text-amber-800",
  },
  declined: {
    label: "Declined",
    className: "bg-red-100 text-red-700",
  },
  cancelled: {
    label: "Cancelled",
    className: "bg-gray-100 text-gray-600",
  },
};

export function BookingCard({
  booking,
  mode = "tourist",
  onAccept,
  onDecline,
  onCancel,
}: BookingCardProps) {
  const statusInfo = STATUS_BADGE[booking.status];

  return (
    <article className="rounded-3xl bg-white border border-[#1B4332]/10 p-4 sm:p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col sm:flex-row gap-5">
      {/* Thumbnail */}
      <div className="relative h-40 sm:h-auto sm:w-44 shrink-0 overflow-hidden rounded-2xl">
        <Image
          src={booking.farmImage}
          alt={booking.farmTitle}
          fill
          sizes="(max-width: 640px) 100vw, 180px"
          className="object-cover"
        />
        <span className="absolute top-2.5 left-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#1B4332]">
          {booking.confirmationCode}
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col justify-between gap-3 min-w-0">
        <div className="space-y-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-sans text-[20px] font-semibold tracking-[-0.01em] leading-snug text-[#1B4332] truncate">
                {booking.farmTitle}
              </h3>
              <p className="text-xs text-[#1F2937]/65 flex items-center gap-1 mt-0.5">
                <MapPin className="h-3.5 w-3.5 text-[#A47148] shrink-0" />
                <span className="truncate">{booking.farmLocation}</span>
              </p>
            </div>
            <Badge className={cn("shrink-0", statusInfo.className)}>
              {statusInfo.label}
            </Badge>
          </div>

          {mode === "host" && (
            <p className="text-xs font-medium text-[#1B4332] bg-[#F8F5EC] rounded-xl px-3 py-1.5 inline-block">
              Guest: <span className="font-semibold">{booking.guestName}</span> ·{" "}
              <span className="text-[#1F2937]/70">{booking.guestEmail}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#1F2937]/80">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
              {booking.checkIn} → {booking.checkOut} ({booking.nights} nights)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-[#52B788]" />
              {booking.guests} Guests
            </span>
          </div>

          {booking.experiences.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <Sparkles className="h-3.5 w-3.5 text-[#A47148]" />
              {booking.experiences.map((exp) => (
                <span
                  key={exp}
                  className="rounded-full bg-[#F8F5EC] px-2.5 py-0.5 text-[11px] font-medium text-[#1B4332]"
                >
                  {exp}
                </span>
              ))}
            </div>
          )}

          {booking.specialRequest && (
            <p className="text-xs italic text-[#1F2937]/70 bg-[#F8F5EC]/70 rounded-xl px-3 py-2">
              &ldquo;{booking.specialRequest}&rdquo;
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-[#1B4332]/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#A47148] font-semibold">
              Total Amount
            </p>
            <p className="font-serif text-lg font-bold text-[#1B4332]">
              {formatCurrency(booking.totalAmount)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mode === "host" && booking.status === "pending" && (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onDecline?.(booking.id)}
                  className="border-red-200 text-red-700 hover:bg-red-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Decline
                </Button>
                <Button size="sm" onClick={() => onAccept?.(booking.id)}>
                  <Check className="h-3.5 w-3.5" />
                  Approve Stay
                </Button>
              </>
            )}

            {mode === "tourist" && booking.status === "upcoming" && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => onCancel?.(booking.id)}
                className="text-red-700 border-red-200 hover:bg-red-50"
              >
                Cancel Booking
              </Button>
            )}

            <Button asChild size="sm" variant="ghost">
              <Link href={`/farms/${booking.farmId}`}>
                <span>View Farm</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
