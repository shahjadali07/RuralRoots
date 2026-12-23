"use client";

import React, { useMemo, useState } from "react";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AvailabilityRecord } from "@/lib/api/bookingApi";
import { cn } from "@/lib/utils";

interface AvailabilityCalendarProps {
  records: AvailabilityRecord[];
  selectedDate: string;
  onSelectDate: (ymd: string) => void;
  /** If true (farmer mode), all future/present dates are clickable even if unconfigured */
  allowUnconfigured?: boolean;
}

export function AvailabilityCalendar({
  records,
  selectedDate,
  onSelectDate,
  allowUnconfigured = false,
}: AvailabilityCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState<Date>(() =>
    startOfMonth(new Date())
  );

  const recordMap = useMemo(() => {
    const map = new Map<string, AvailabilityRecord>();
    for (const r of records) {
      map.set(r.date, r);
    }
    return map;
  }, [records]);

  const today = startOfDay(new Date());

  const days = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const calStart = startOfWeek(monthStart);
    const calEnd = endOfWeek(monthEnd);
    return eachDayOfInterval({ start: calStart, end: calEnd });
  }, [currentMonth]);

  return (
    <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
          className="h-8 w-8 rounded-full border border-[#D8D0C0] flex items-center justify-center text-[#1B4332] hover:bg-[#F8F5EC]"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
          {format(currentMonth, "MMMM yyyy")}
        </h3>
        <button
          type="button"
          onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
          className="h-8 w-8 rounded-full border border-[#D8D0C0] flex items-center justify-center text-[#1B4332] hover:bg-[#F8F5EC]"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {days.map((day) => {
          const ymd = format(day, "yyyy-MM-dd");
          const inMonth = isSameMonth(day, currentMonth);
          const isPast = isBefore(day, today);
          const rec = recordMap.get(ymd);
          const isSelected = selectedDate === ymd;

          const hasOpenSlot =
            rec &&
            rec.isAvailable &&
            rec.timeSlots.some(
              (s) => s.isSlotAvailable && s.maxCapacity - s.bookedVisitors > 0
            );

          const isBlocked = rec && !rec.isAvailable;
          const isFull = rec && rec.isAvailable && !hasOpenSlot;

          const disabled =
            isPast ||
            (!allowUnconfigured && (!rec || !rec.isAvailable || !hasOpenSlot));

          return (
            <button
              key={ymd}
              type="button"
              disabled={disabled}
              onClick={() => onSelectDate(ymd)}
              className={cn(
                "relative h-11 rounded-xl text-xs font-medium flex flex-col items-center justify-center border transition-all",
                !inMonth && "opacity-35",
                isSelected
                  ? "bg-[#1B4332] text-white border-[#1B4332] shadow-sm"
                  : disabled
                    ? "bg-[#FAF8F2] text-[#9CA3AF] border-transparent cursor-not-allowed"
                    : hasOpenSlot
                      ? "bg-[#D8F3DC]/45 text-[#1B4332] border-[#52B788]/40 hover:bg-[#D8F3DC]"
                      : "bg-white text-[#1F2937] border-[#E6DFD1] hover:border-[#1B4332]"
              )}
              title={
                isBlocked
                  ? `Blocked: ${rec?.blockReason || "Unavailable"}`
                  : isFull
                    ? "Fully booked"
                    : rec
                      ? `₹${rec.pricePerVisitor}/visitor`
                      : "Not configured"
              }
            >
              <span>{format(day, "d")}</span>
              {rec && !isPast && (
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full mt-0.5",
                    isSelected
                      ? "bg-white"
                      : isBlocked
                        ? "bg-red-400"
                        : isFull
                          ? "bg-amber-400"
                          : "bg-[#52B788]"
                  )}
                />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#F3EFE4] text-[11px] text-[#6B7280]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#52B788]" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" /> Full
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400" /> Blocked
        </span>
      </div>
    </div>
  );
}
