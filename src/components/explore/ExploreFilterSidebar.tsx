"use client";

import React from "react";
import { SlidersHorizontal, RotateCcw, X } from "lucide-react";
import {
  ExploreCategoryCount,
  ExploreFiltersMetadata,
  ExploreQueryParams,
  FarmSizeFilter,
} from "@/lib/api/exploreApi";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ExploreFilterSidebarProps {
  filters: ExploreQueryParams;
  metadata: ExploreFiltersMetadata | null;
  categories: ExploreCategoryCount[];
  onChange: (patch: Partial<ExploreQueryParams>) => void;
  onClearAll: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function ExploreFilterSidebar({
  filters,
  metadata,
  categories,
  onChange,
  onClearAll,
  mobileOpen = false,
  onCloseMobile,
}: ExploreFilterSidebarProps) {
  const content = (
    <div className="space-y-5">
      <div className="flex items-center justify-between pb-3 border-b border-[#1B4332]/10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#1B4332]" />
          <h2 className="font-sans text-base font-bold text-[#1B4332]">
            Filter Farms
          </h2>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#A47148] hover:text-[#1B4332] cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" />
          <span>Clear all</span>
        </button>
      </div>

      {/* Location: State, District, Village */}
      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Location
        </p>

        <div>
          <label className="block text-xs text-[#1F2937]/70 mb-1">State</label>
          <select
            value={filters.state || "all"}
            onChange={(e) => onChange({ state: e.target.value, page: 1 })}
            className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All States</option>
            {(metadata?.states || []).map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#1F2937]/70 mb-1">
            District
          </label>
          <select
            value={filters.district || "all"}
            onChange={(e) => onChange({ district: e.target.value, page: 1 })}
            className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All Districts</option>
            {(metadata?.districts || []).map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-[#1F2937]/70 mb-1">
            Village
          </label>
          <select
            value={filters.village || "all"}
            onChange={(e) => onChange({ village: e.target.value, page: 1 })}
            className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All Villages</option>
            {(metadata?.villages || []).map((vil) => (
              <option key={vil} value={vil}>
                {vil}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Crop Category */}
      <div className="space-y-2 pt-3 border-t border-[#1B4332]/10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Crop Category
        </p>
        <select
          value={filters.category || "all"}
          onChange={(e) => onChange({ category: e.target.value, page: 1 })}
          className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.name} value={cat.name}>
              {cat.name} ({cat.count})
            </option>
          ))}
        </select>
      </div>

      {/* Farming Type */}
      <div className="space-y-2 pt-3 border-t border-[#1B4332]/10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Farming Type
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {["all", "Organic", "Conventional"].map((type) => {
            const active = (filters.farmingType || "all") === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => onChange({ farmingType: type, page: 1 })}
                className={`rounded-xl py-2 px-2 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1B4332] text-white"
                    : "bg-[#F8F5EC] text-[#1F2937]/80 hover:bg-[#D8F3DC]/60"
                }`}
              >
                {type === "all" ? "All" : type}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-2 pt-3 border-t border-[#1B4332]/10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Produce Price Range (INR)
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min={0}
            value={filters.minPrice || ""}
            onChange={(e) => onChange({ minPrice: e.target.value, page: 1 })}
            placeholder="Min ₹"
            className="h-10 text-xs"
          />
          <Input
            type="number"
            min={0}
            value={filters.maxPrice || ""}
            onChange={(e) => onChange({ maxPrice: e.target.value, page: 1 })}
            placeholder="Max ₹"
            className="h-10 text-xs"
          />
        </div>
      </div>

      {/* Farm Size */}
      <div className="space-y-2 pt-3 border-t border-[#1B4332]/10">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Farm Size
        </p>
        <select
          value={filters.farmSize || "all"}
          onChange={(e) =>
            onChange({
              farmSize: e.target.value as FarmSizeFilter,
              page: 1,
            })
          }
          className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
        >
          <option value="all">All Sizes</option>
          <option value="small">Small (&lt; 5 Acres)</option>
          <option value="medium">Medium (5 – 20 Acres)</option>
          <option value="large">Large (&gt; 20 Acres)</option>
        </select>
      </div>

      {/* Toggles: Availability & Verification */}
      <div className="space-y-2.5 pt-3 border-t border-[#1B4332]/10">
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
          <span>Currently available produce</span>
          <input
            type="checkbox"
            checked={Boolean(filters.availableOnly)}
            onChange={(e) =>
              onChange({ availableOnly: e.target.checked, page: 1 })
            }
            className="h-4 w-4 accent-[#1B4332] rounded cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-2 text-xs font-medium text-[#1F2937] cursor-pointer">
          <span>Verified farms only</span>
          <input
            type="checkbox"
            checked={filters.verifiedOnly !== false}
            onChange={(e) =>
              onChange({ verifiedOnly: e.target.checked, page: 1 })
            }
            className="h-4 w-4 accent-[#1B4332] rounded cursor-pointer"
          />
        </label>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:block w-72 shrink-0">
        <div className="sticky top-24 rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm">
          {content}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#1B4332]/40 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white h-full p-5 shadow-2xl overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-sans text-base font-bold text-[#1B4332]">
                Search Filters
              </span>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close filters"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F8F5EC] text-[#1B4332]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {content}
            <Button className="w-full" onClick={onCloseMobile}>
              Apply Filters
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
