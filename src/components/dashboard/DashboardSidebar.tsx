"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LucideIcon, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badge?: string | number;
  exact?: boolean;
}

interface DashboardSidebarProps {
  portalTitle: string;
  portalSubtitle: string;
  items: SidebarNavItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function DashboardSidebar({
  portalTitle,
  portalSubtitle,
  items,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const pathname = usePathname();

  const isDense = items.length > 8;

  const renderLinks = () => (
    <div className="flex flex-col h-full justify-between">
      <div className={cn("flex flex-col h-full", isDense ? "gap-2.5" : "gap-4")}>
        <div
          className={cn(
            "rounded-2xl bg-[#F8F5EC] border border-[#1B4332]/10 shrink-0",
            isDense ? "p-2.5 xl:p-3" : "p-3.5"
          )}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                "flex shrink-0 items-center justify-center rounded-xl bg-white border border-[#1B4332]/10 p-1",
                isDense ? "h-8 w-8 xl:h-9 xl:w-9" : "h-9 w-9"
              )}
            >
              <Image
                src="/images/icon.png"
                alt="RuralRoots Icon"
                width={36}
                height={36}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <p className="font-serif text-sm xl:text-base font-bold text-[#1B4332] truncate leading-tight">
                {portalTitle}
              </p>
              <p className="text-[10px] xl:text-[11px] font-medium uppercase tracking-wider text-[#A47148] truncate">
                {portalSubtitle}
              </p>
            </div>
          </div>
        </div>

        <nav className={cn("flex-1 flex flex-col", isDense ? "space-y-0.5" : "space-y-1")}>
          {items.map((item) => {
            const isActive = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center justify-between gap-2.5 rounded-xl px-3 font-medium transition-all",
                  isDense
                    ? "py-1.5 xl:py-2 text-[13px] xl:text-sm"
                    : "py-2 xl:py-2.5 text-sm",
                  isActive
                    ? "bg-[#1B4332] text-white shadow-sm"
                    : "text-[#1F2937]/80 hover:bg-[#D8F3DC]/50 hover:text-[#1B4332]"
                )}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={cn(
                      "h-4 w-4 shrink-0",
                      isActive ? "text-[#52B788]" : "text-[#1B4332]/70"
                    )}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && Number(item.badge) > 0 && (
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[11px] font-bold",
                      isActive
                        ? "bg-[#52B788] text-[#1B4332]"
                        : "bg-[#D8F3DC] text-[#1B4332]"
                    )}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="dashboard-sidebar hidden lg:block w-72 shrink-0">
        <div
          className={cn(
            "rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm h-full",
            isDense ? "p-3.5 xl:p-4" : "p-4 xl:p-5"
          )}
        >
          {renderLinks()}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1B4332]/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full p-5 shadow-2xl overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="font-serif text-lg font-bold text-[#1B4332]">
                Menu
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close sidebar"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8F5EC] text-[#1B4332]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>
            {renderLinks()}
          </div>
        </div>
      )}
    </>
  );
}
