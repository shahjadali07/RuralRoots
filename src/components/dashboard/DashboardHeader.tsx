"use client";

import React from "react";
import { Menu } from "lucide-react";

interface DashboardHeaderProps {
  title: string;
  subtitle: string;
  badge?: string;
  actions?: React.ReactNode;
  onOpenMobileSidebar: () => void;
}

export function DashboardHeader({
  title,
  subtitle,
  badge,
  actions,
  onOpenMobileSidebar,
}: DashboardHeaderProps) {
  return (
    <div className="rounded-3xl bg-white p-5 sm:p-7 border border-[#1B4332]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-3.5">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open dashboard menu"
          className="lg:hidden mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F8F5EC] text-[#1B4332] border border-[#1B4332]/10"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="space-y-1">
          {badge && (
            <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
              {badge}
            </span>
          )}
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332]">
            {title}
          </h1>
          <p className="text-sm text-[#1F2937]/70">{subtitle}</p>
        </div>
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {actions}
        </div>
      )}
    </div>
  );
}
