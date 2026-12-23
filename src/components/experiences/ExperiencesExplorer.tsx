"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  X,
  Sprout,
  Utensils,
  Home,
  Compass,
  Trees,
  Palette,
  Sparkles,
} from "lucide-react";
import { EXPERIENCE_CATEGORIES, RURAL_EXPERIENCES } from "@/data/mockData";
import { ExperienceCard } from "@/components/experiences/ExperienceCard";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  All: Sparkles,
  "Farming Experiences": Sprout,
  "Traditional Food": Utensils,
  "Village Lifestyle": Home,
  "Adventure Activities": Compass,
  "Nature and Wildlife": Trees,
  "Cultural Experiences": Palette,
};

export function ExperiencesExplorer() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "All";

  const [selectedCategory, setSelectedCategory] = useState<string>(
    EXPERIENCE_CATEGORIES.includes(
      initialCategory as (typeof EXPERIENCE_CATEGORIES)[number]
    )
      ? initialCategory
      : "All"
  );
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("featured");

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { All: RURAL_EXPERIENCES.length };
    for (const cat of EXPERIENCE_CATEGORIES) {
      if (cat !== "All") {
        map[cat] = RURAL_EXPERIENCES.filter((e) => e.category === cat).length;
      }
    }
    return map;
  }, []);

  const filtered = useMemo(() => {
    return RURAL_EXPERIENCES.filter((exp) => {
      if (selectedCategory !== "All" && exp.category !== selectedCategory) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay =
          `${exp.title} ${exp.category} ${exp.tagline} ${exp.location} ${exp.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.pricePerPerson - b.pricePerPerson;
      if (sortBy === "price-desc") return b.pricePerPerson - a.pricePerPerson;
      if (sortBy === "rating") return b.rating - a.rating;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [selectedCategory, query, sortBy]);

  return (
    <div className="space-y-8">
      {/* Search, Sort & Category Filter Bar */}
      <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-8 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workshops, cooking, cycling, pottery, birding, or region..."
              className="pl-10 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1F2937]/45 hover:text-[#1B4332] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-4">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort experiences" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Sort: Featured</SelectItem>
                <SelectItem value="rating">Sort: Highest Rated</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {EXPERIENCE_CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            const Icon = CATEGORY_ICONS[category] ?? Sparkles;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-semibold border transition-all cursor-pointer",
                  active
                    ? "bg-[#1B4332] text-white border-[#1B4332] shadow-sm"
                    : "bg-[#F8F5EC]/75 text-[#1F2937]/85 border-[#1B4332]/10 hover:bg-[#D8F3DC] hover:text-[#1B4332]"
                )}
              >
                <Icon
                  className={cn(
                    "h-3.5 w-3.5",
                    active ? "text-[#52B788]" : "text-[#A47148]"
                  )}
                />
                <span>{category}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px]",
                    active
                      ? "bg-white/15 text-[#D8F3DC]"
                      : "bg-white text-[#1B4332]/75"
                  )}
                >
                  {categoryCounts[category] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#1F2937]/75">
          Showing{" "}
          <span className="font-semibold text-[#1B4332]">{filtered.length}</span>{" "}
          curated rural {filtered.length === 1 ? "experience" : "experiences"}
          {selectedCategory !== "All" && (
            <>
              {" "}
              in <span className="font-semibold text-[#1B4332]">{selectedCategory}</span>
            </>
          )}
        </p>

        {(selectedCategory !== "All" || query) && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setSelectedCategory("All");
              setQuery("");
            }}
          >
            Show All
          </Button>
        )}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white p-14 text-center border border-[#1B4332]/10 space-y-4">
          <h3 className="font-serif text-2xl font-semibold text-[#1B4332]">
            No experiences match your search
          </h3>
          <p className="text-sm text-[#1F2937]/70 max-w-md mx-auto">
            Reset your search term or browse all six rural experience categories.
          </p>
          <Button
            onClick={() => {
              setSelectedCategory("All");
              setQuery("");
            }}
          >
            Reset Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((experience) => (
            <ExperienceCard key={experience._id} experience={experience} />
          ))}
        </div>
      )}
    </div>
  );
}
