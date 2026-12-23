"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  MapPin,
  Sparkles,
  ArrowRight,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Compass,
} from "lucide-react";
import {
  MarketplaceListingRecord,
  unifiedApi,
} from "@/lib/api/unifiedApi";
import { ARTISAN_CATEGORY_CONFIGS } from "@/data/artisanCategories";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn, formatCurrency } from "@/lib/utils";

const CATEGORY_TABS = [
  { value: "all", label: "All Experiences" },
  { value: "Agricultural Farm", label: "Agriculture" },
  { value: "Dairy Farm", label: "Dairy" },
  { value: "Poultry Farm", label: "Poultry" },
  { value: "Fishery", label: "Fishery" },
  { value: "Sericulture Farm", label: "Sericulture" },
  {
    value: "Artisan & Handicraft Business",
    label: "Artisan & Handicraft",
  },
];

export default function ExploreRuralExperiencesPage() {
  const [category, setCategory] = useState("all");
  const [artisanCategory, setArtisanCategory] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [districtFilter, setDistrictFilter] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [listings, setListings] = useState<MarketplaceListingRecord[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    unifiedApi
      .getMarketplaceListings({
        category,
        artisanCategory:
          category === "Artisan & Handicraft Business"
            ? artisanCategory
            : "all",
        state: stateFilter,
        district: districtFilter,
        minPrice,
        maxPrice,
        search,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setListings(res.listings || []);
        setStates(res.filters?.states || []);
        setDistricts(res.filters?.districts || []);
        setPagination(res.pagination);
      })
      .catch(() => {
        if (active) setListings([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    category,
    artisanCategory,
    stateFilter,
    districtFilter,
    minPrice,
    maxPrice,
    search,
    page,
  ]);

  const resetFilters = () => {
    setCategory("all");
    setArtisanCategory("all");
    setStateFilter("all");
    setDistrictFilter("all");
    setMinPrice("");
    setMaxPrice("");
    setSearchInput("");
    setSearch("");
    setPage(1);
    setLoading(true);
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-8">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Unified Tourist Marketplace
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Explore Rural Experiences
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          Discover verified agricultural farms, dairy homesteads, poultry &amp;
          fishery units, sericulture estates, and authentic handloom &amp;
          artisan weaving studios across India.
        </p>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_TABS.map((tab) => {
          const active = category === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => {
                setLoading(true);
                setCategory(tab.value);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold border transition-colors cursor-pointer",
                active
                  ? "bg-[#1B4332] text-white border-[#1B4332]"
                  : "bg-white text-[#1B4332] border-[#1B4332]/15 hover:bg-[#D8F3DC]/40"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Search & Location/Price Filters */}
      <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-center">
        <div className="lg:col-span-2 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
          <Input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search farms, Banarasi saree, dairy..."
            className="pl-10 h-10"
          />
        </div>

        <select
          value={stateFilter}
          onChange={(e) => {
            setLoading(true);
            setStateFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
        >
          <option value="all">All States</option>
          {states.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          value={districtFilter}
          onChange={(e) => {
            setLoading(true);
            setDistrictFilter(e.target.value);
            setPage(1);
          }}
          className="h-10 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
        >
          <option value="all">All Districts</option>
          {districts.map((dist) => (
            <option key={dist} value={dist}>
              {dist}
            </option>
          ))}
        </select>

        {category === "Artisan & Handicraft Business" && (
          <select
            value={artisanCategory}
            onChange={(e) => {
              setLoading(true);
              setArtisanCategory(e.target.value);
              setPage(1);
            }}
            className="h-10 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All Craft Categories</option>
            {ARTISAN_CATEGORY_CONFIGS.map((cfg) => (
              <option key={cfg.id} value={cfg.id}>
                {cfg.label}
              </option>
            ))}
          </select>
        )}

        <Input
          type="number"
          min={0}
          value={minPrice}
          onChange={(e) => {
            setLoading(true);
            setMinPrice(e.target.value);
            setPage(1);
          }}
          placeholder="Min ₹"
          className="h-10 text-xs"
        />

        <div className="flex gap-2">
          <Input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => {
              setLoading(true);
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            placeholder="Max ₹"
            className="h-10 text-xs flex-1"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetFilters}
            title="Reset filters"
            className="h-10 px-3"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-96 rounded-3xl" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No rural experiences match your filters"
          description="Try selecting All Experiences or clearing location and price filters."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {listings.map((item) => (
              <article
                key={item._id}
                className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 bg-[#F8F5EC]">
                    {item.coverImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.coverImage}
                        alt={item.businessName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                        <Sparkles className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                        {item.businessType}
                      </Badge>
                    </div>
                    {item.priceRange && (
                      <div className="absolute bottom-3 right-3 rounded-full bg-[#1B4332]/90 px-3 py-1 text-xs font-bold text-white">
                        From {formatCurrency(item.priceRange.min)}
                      </div>
                    )}
                  </div>

                  {item.images.length > 1 && (
                    <div className="flex gap-1.5 px-5 pt-3 overflow-x-auto">
                      {item.images.slice(1, 4).map((img, idx) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          key={idx}
                          src={img}
                          alt={`${item.businessName} ${idx + 2}`}
                          className="h-11 w-14 rounded-lg object-cover border border-[#1B4332]/10 shrink-0"
                        />
                      ))}
                    </div>
                  )}

                  <div className="p-6 space-y-2.5">
                    <h2 className="font-sans text-xl font-bold text-[#1B4332]">
                      {item.businessName}
                    </h2>

                    <p className="text-xs text-[#1F2937]/70 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
                      <span>
                        {item.location.villageOrCity}, {item.location.district},{" "}
                        {item.location.state}
                      </span>
                    </p>

                    <p className="text-sm text-[#1F2937]/75 line-clamp-2">
                      {item.shortDescription}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.experiences.slice(0, 3).map((exp) => (
                        <Badge key={exp} variant="cream">
                          {exp}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <Button asChild className="w-full">
                    <Link href={`/explore/${item._id}`}>
                      <span>View Details</span>
                      <ArrowRight className="h-4 w-4 ml-auto" />
                    </Link>
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 text-xs">
              <span className="text-[#1F2937]/70">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} experiences)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
