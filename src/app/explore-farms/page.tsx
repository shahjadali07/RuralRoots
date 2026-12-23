"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  X,
  Sprout,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  buildExploreQueryString,
  exploreApi,
  ExploreCategoryCount,
  ExploreFarmItem,
  ExploreFiltersMetadata,
  ExplorePagination,
  ExploreQueryParams,
  FarmSizeFilter,
  FarmSortOption,
} from "@/lib/api/exploreApi";
import { ExploreFarmCard } from "@/components/explore/ExploreFarmCard";
import { ExploreFilterSidebar } from "@/components/explore/ExploreFilterSidebar";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";

function parseParamsFromUrl(sp: URLSearchParams): ExploreQueryParams {
  return {
    search: sp.get("search") || "",
    state: sp.get("state") || "all",
    district: sp.get("district") || "all",
    village: sp.get("village") || "all",
    category: sp.get("category") || "all",
    farmingType: sp.get("farmingType") || "all",
    minPrice: sp.get("minPrice") || "",
    maxPrice: sp.get("maxPrice") || "",
    availableOnly: sp.get("availableOnly") === "true",
    farmSize: (sp.get("farmSize") as FarmSizeFilter) || "all",
    verifiedOnly: sp.get("verifiedOnly") !== "false",
    sort: (sp.get("sort") as FarmSortOption) || "recent",
    page: Math.max(1, Number(sp.get("page")) || 1),
    limit: 9,
  };
}

function ExploreFarmsContent() {
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const toastRef = useRef(toast);
  useEffect(() => {
    toastRef.current = toast;
  }, [toast]);

  const [filters, setFilters] = useState<ExploreQueryParams>(() =>
    parseParamsFromUrl(searchParams)
  );
  const [searchInput, setSearchInput] = useState(filters.search || "");

  const [farms, setFarms] = useState<ExploreFarmItem[]>([]);
  const [pagination, setPagination] = useState<ExplorePagination>({
    total: 0,
    page: 1,
    limit: 9,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [metadata, setMetadata] = useState<ExploreFiltersMetadata | null>(null);
  const [categories, setCategories] = useState<ExploreCategoryCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Debounce search input -> filters.search
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if ((prev.search || "") === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim(), page: 1 };
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Load filter metadata & categories once
  useEffect(() => {
    Promise.all([exploreApi.getFilters(), exploreApi.getCategories()])
      .then(([fRes, cRes]) => {
        setMetadata(fRes.filters);
        setCategories(cRes.categories);
      })
      .catch(() => {});
  }, []);

  // Sync URL query params (without triggering Next.js RSC route navigation) and fetch farms from MongoDB
  useEffect(() => {
    let active = true;
    const qs = buildExploreQueryString({ ...filters, limit: undefined });
    const nextUrl = qs ? `/explore-farms?${qs}` : "/explore-farms";
    if (
      typeof window !== "undefined" &&
      `${window.location.pathname}${window.location.search}` !== nextUrl
    ) {
      window.history.replaceState(null, "", nextUrl);
    }

    exploreApi
      .getFarms(filters)
      .then((res) => {
        if (!active) return;
        setFarms(res.farms);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (!active) return;
        toastRef.current({
          title: "Search Error",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Could not load farms.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters]);

  const updateFilters = (patch: Partial<ExploreQueryParams>) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const clearAllFilters = () => {
    setSearchInput("");
    setLoading(true);
    setFilters({
      search: "",
      state: "all",
      district: "all",
      village: "all",
      category: "all",
      farmingType: "all",
      minPrice: "",
      maxPrice: "",
      availableOnly: false,
      farmSize: "all",
      verifiedOnly: true,
      sort: "recent",
      page: 1,
      limit: 9,
    });
  };

  const activeChips: { label: string; clear: () => void }[] = [];
  if (filters.search)
    activeChips.push({
      label: `Search: "${filters.search}"`,
      clear: () => {
        setSearchInput("");
        updateFilters({ search: "", page: 1 });
      },
    });
  if (filters.state && filters.state !== "all")
    activeChips.push({
      label: `State: ${filters.state}`,
      clear: () => updateFilters({ state: "all", page: 1 }),
    });
  if (filters.district && filters.district !== "all")
    activeChips.push({
      label: `District: ${filters.district}`,
      clear: () => updateFilters({ district: "all", page: 1 }),
    });
  if (filters.village && filters.village !== "all")
    activeChips.push({
      label: `Village: ${filters.village}`,
      clear: () => updateFilters({ village: "all", page: 1 }),
    });
  if (filters.category && filters.category !== "all")
    activeChips.push({
      label: `Category: ${filters.category}`,
      clear: () => updateFilters({ category: "all", page: 1 }),
    });
  if (filters.farmingType && filters.farmingType !== "all")
    activeChips.push({
      label: `Farming: ${filters.farmingType}`,
      clear: () => updateFilters({ farmingType: "all", page: 1 }),
    });
  if (filters.minPrice || filters.maxPrice)
    activeChips.push({
      label: `Price: ₹${filters.minPrice || 0} – ₹${filters.maxPrice || "∞"}`,
      clear: () => updateFilters({ minPrice: "", maxPrice: "", page: 1 }),
    });
  if (filters.farmSize && filters.farmSize !== "all")
    activeChips.push({
      label: `Size: ${filters.farmSize}`,
      clear: () => updateFilters({ farmSize: "all", page: 1 }),
    });
  if (filters.availableOnly)
    activeChips.push({
      label: "Available Now",
      clear: () => updateFilters({ availableOnly: false, page: 1 }),
    });

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-8">
      {/* Page Header */}
      <div className="space-y-3 max-w-2xl">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Direct From Indian Farms
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Explore Verified Farms & Produce
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          Search registered farms by crop, farmer, location, or farming method
          and connect directly with verified growers.
        </p>
      </div>

      {/* Top Search + Sort Bar */}
      <div className="rounded-3xl bg-white p-3 sm:p-4 border border-[#1B4332]/10 shadow-sm flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4.5 w-4.5 text-[#1B4332]/50" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by farm name, farmer, state, district, crop, or category..."
            className="pl-11 h-12 rounded-2xl bg-[#F8F5EC]/70 border-[#1B4332]/15"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#1F2937]/50 hover:text-[#1B4332] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden h-12 rounded-2xl"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
          </Button>

          <select
            value={filters.sort || "recent"}
            onChange={(e) =>
              updateFilters({
                sort: e.target.value as FarmSortOption,
                page: 1,
              })
            }
            aria-label="Sort farms"
            className="h-12 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-xs sm:text-sm font-semibold text-[#1B4332]"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="size_desc">Farm Size: Largest First</option>
            <option value="alpha">Alphabetical (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Main Content Layout */}
      <div className="flex flex-col lg:flex-row gap-7 items-start">
        <ExploreFilterSidebar
          filters={filters}
          metadata={metadata}
          categories={categories}
          onChange={updateFilters}
          onClearAll={clearAllFilters}
          mobileOpen={mobileFiltersOpen}
          onCloseMobile={() => setMobileFiltersOpen(false)}
        />

        <div className="flex-1 w-full min-w-0 space-y-5">
          {/* Active Filter Indicators & Results Count */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-[#1F2937]/75">
              Showing{" "}
              <span className="font-bold text-[#1B4332]">
                {pagination.total}
              </span>{" "}
              {pagination.total === 1 ? "farm" : "farms"}
            </p>

            {activeChips.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeChips.map((chip) => (
                  <Badge
                    key={chip.label}
                    className="bg-[#D8F3DC] text-[#1B4332] gap-1.5 pr-2"
                  >
                    <span>{chip.label}</span>
                    <button
                      type="button"
                      onClick={chip.clear}
                      aria-label={`Remove ${chip.label}`}
                      className="hover:text-red-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="text-xs font-semibold text-[#A47148] hover:underline cursor-pointer"
                >
                  Clear all
                </button>
              </div>
            )}
          </div>

          {/* Grid / Loading Skeletons / Empty State */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="rounded-3xl bg-white p-4 border border-[#1B4332]/10 space-y-4"
                >
                  <Skeleton className="h-44 w-full rounded-2xl" />
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-16 w-full rounded-2xl" />
                </div>
              ))}
            </div>
          ) : farms.length === 0 ? (
            <EmptyState
              icon={Sprout}
              title="No matching farms found"
              description="Try adjusting your search keywords, expanding your price range, or clearing active filters."
              actionLabel="Clear All Filters"
              onAction={clearAllFilters}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {farms.map((farm) => (
                <ExploreFarmCard key={farm._id} farm={farm} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {!loading && pagination.totalPages > 1 && (
            <div className="pt-4 flex items-center justify-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasPrevPage}
                onClick={() => updateFilters({ page: pagination.page - 1 })}
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous</span>
              </Button>
              <span className="text-xs font-semibold text-[#1B4332]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!pagination.hasNextPage}
                onClick={() => updateFilters({ page: pagination.page + 1 })}
              >
                <span>Next</span>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ExploreFarmsPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-sm">Loading farms...</div>}>
      <ExploreFarmsContent />
    </Suspense>
  );
}
