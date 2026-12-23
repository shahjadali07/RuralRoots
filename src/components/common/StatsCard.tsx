import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatsCardProps {
  label: string;
  value: string | number;
  helper?: string;
  trend?: string;
  trendUp?: boolean;
  icon: LucideIcon;
  accent?: "forest" | "sage" | "earth" | "cream";
}

export function StatsCard({
  label,
  value,
  helper,
  trend,
  trendUp = true,
  icon: Icon,
  accent = "sage",
}: StatsCardProps) {
  const iconStyles = {
    forest: "bg-[#1B4332] text-[#D8F3DC]",
    sage: "bg-[#D8F3DC] text-[#1B4332]",
    earth: "bg-[#A47148]/15 text-[#A47148]",
    cream: "bg-[#F8F5EC] text-[#1B4332] border border-[#1B4332]/10",
  }[accent];

  return (
    <div className="rounded-3xl bg-white p-5 sm:p-6 border border-[#1B4332]/10 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            {label}
          </p>
          <p className="font-serif text-2xl sm:text-3xl font-bold text-[#1B4332] tracking-tight truncate">
            {value}
          </p>
        </div>
        <div
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl",
            iconStyles
          )}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {(helper || trend) && (
        <div className="mt-4 pt-3 border-t border-[#1B4332]/8 flex items-center justify-between gap-2 text-xs">
          {trend ? (
            <span
              className={cn(
                "inline-flex items-center rounded-full px-2.5 py-0.5 font-semibold",
                trendUp
                  ? "bg-[#D8F3DC] text-[#1B4332]"
                  : "bg-amber-100 text-amber-800"
              )}
            >
              {trend}
            </span>
          ) : (
            <span />
          )}
          {helper && <span className="text-[#1F2937]/65 truncate">{helper}</span>}
        </div>
      )}
    </div>
  );
}
