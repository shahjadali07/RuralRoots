"use client";

import React from "react";
import { MonthlyRevenue } from "@/types";
import { formatCurrency } from "@/lib/utils";

interface RevenueChartProps {
  data: MonthlyRevenue[];
  title?: string;
  subtitle?: string;
}

export function RevenueChart({
  data,
  title = "Revenue Overview",
  subtitle = "Last 6 months earnings & bookings",
}: RevenueChartProps) {
  const maxAmount = Math.max(...data.map((d) => d.amount), 1);

  return (
    <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
            {title}
          </h3>
          <p className="text-xs text-[#1F2937]/65 mt-0.5">{subtitle}</p>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3 py-1 text-xs font-semibold text-[#1B4332]">
          6-Month Trend
        </span>
      </div>

      <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-52 pt-4">
        {data.map((item) => {
          const heightPct = Math.max(14, Math.round((item.amount / maxAmount) * 100));
          return (
            <div
              key={item.month}
              className="group flex flex-col items-center justify-end h-full gap-2"
            >
              <div className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] font-semibold text-[#1B4332] bg-[#F8F5EC] border border-[#1B4332]/10 rounded-lg px-2 py-0.5 whitespace-nowrap">
                {formatCurrency(item.amount)}
              </div>
              <div className="w-full max-w-[44px] flex-1 flex items-end">
                <div
                  style={{ height: `${heightPct}%` }}
                  className="w-full rounded-t-2xl bg-gradient-to-t from-[#1B4332] to-[#52B788] group-hover:from-[#1B4332] group-hover:to-[#67c799] transition-all duration-300 relative"
                />
              </div>
              <div className="text-center">
                <p className="text-xs font-semibold text-[#1B4332]">
                  {item.month}
                </p>
                <p className="text-[10px] text-[#1F2937]/55">
                  {item.bookings} stays
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
