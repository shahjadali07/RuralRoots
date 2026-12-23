"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Sprout, ArrowRight, ArrowLeft } from "lucide-react";
import { FARM_STAYS } from "@/data/mockData";
import { FarmCard } from "@/components/farms/FarmCard";
import { MotionReveal } from "@/components/common/MotionReveal";
import { Button } from "@/components/ui/button";

type SortKey = "rating" | "reviews" | "price_asc" | "price_desc";

export default function PopularFarmStaysPage() {
  const [selectedRegion, setSelectedRegion] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortKey>("rating");

  const regions = useMemo(
    () => ["All", ...Array.from(new Set(FARM_STAYS.map((f) => f.region)))],
    []
  );

  const displayedFarms = useMemo(() => {
    const filtered =
      selectedRegion === "All"
        ? FARM_STAYS
        : FARM_STAYS.filter((f) => f.region === selectedRegion);

    return [...filtered].sort((a, b) => {
      if (sortBy === "price_asc") return a.pricePerNight - b.pricePerNight;
      if (sortBy === "price_desc") return b.pricePerNight - a.pricePerNight;
      if (sortBy === "reviews") return b.reviewCount - a.reviewCount;
      return b.rating - a.rating;
    });
  }, [selectedRegion, sortBy]);

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#1B4332]/10 pb-8">
          <div className="space-y-3 max-w-2xl">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]/75 hover:text-[#1B4332]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Home
            </Link>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1B4332] ml-3">
              <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
              <span>{FARM_STAYS.length} Curated Farm Stays</span>
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1B4332] leading-tight">
              Popular Farm Stays
            </h1>
            <p className="text-sm sm:text-base text-[#1F2937]/75 leading-relaxed">
              Explore all of RuralRoots&apos; most-loved village homestays,
              coffee &amp; tea estates, Himalayan stone cottages, and coastal
              orchards hosted by verified farming families.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild variant="outline" className="rounded-full">
              <Link href="/farms">
                Advanced Farm Filters <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        {/* Region Filter Pills + Sort */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {regions.map((region) => {
              const active = selectedRegion === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setSelectedRegion(region)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                    active
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-white text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                  }`}
                >
                  {region}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label
              htmlFor="popular-sort"
              className="text-xs font-medium text-[#6B7280]"
            >
              Sort by:
            </label>
            <select
              id="popular-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 rounded-full border border-[#D8D0C0] bg-white px-3.5 text-xs font-medium text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#1B4332]/20"
            >
              <option value="rating">Top Rated</option>
              <option value="reviews">Most Reviewed</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Farm Stays Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {displayedFarms.map((farm, idx) => (
            <MotionReveal key={farm._id} delay={Math.min(idx * 0.04, 0.25)}>
              <FarmCard farm={farm} />
            </MotionReveal>
          ))}
        </div>
      </div>
    </div>
  );
}
