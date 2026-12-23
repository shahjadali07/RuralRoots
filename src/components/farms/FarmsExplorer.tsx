"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Search,
  SlidersHorizontal,
  Heart,
  X,
  Star,
  MapPin,
  Check,
  RotateCcw,
} from "lucide-react";
import { FARM_STAYS } from "@/data/mockData";
import { FarmCard } from "@/components/farms/FarmCard";
import { ExploreFarmCard } from "@/components/explore/ExploreFarmCard";
import { exploreApi, ExploreFarmItem } from "@/lib/api/exploreApi";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useBookingStore } from "@/store/useBookingStore";
import { cn, formatCurrency } from "@/lib/utils";

const LOCATIONS = ["All", "Coorg", "Himachal", "Wayanad", "Udaipur", "Birbhum"];

const FARM_TYPES = [
  "Coffee & Spice Plantation",
  "Mountain Orchard Farm",
  "Heritage Courtyard & Herb Farm",
  "Tropical Spice & Coconut Farm",
  "Permaculture & Apiary Homestead",
  "Ethical Dairy & Craft Village",
];

const ACTIVITIES = [
  "Organic Farming",
  "Village Cooking",
  "Pottery Workshops",
  "Bullock Cart Rides",
  "Dairy Farming",
  "Nature Walks",
];

const AMENITIES = [
  "Organic Meals",
  "Wi-Fi",
  "Woodfire Hearth",
  "Private Veranda",
  "Bicycles",
  "Parking",
];

const RATING_OPTIONS = [
  { label: "Any rating", value: 0 },
  { label: "4.8+ Stars", value: 4.8 },
  { label: "4.9+ Stars", value: 4.9 },
];

export function FarmsExplorer() {
  const searchParams = useSearchParams();
  const initialLocation = searchParams.get("location") ?? "";
  const initialSaved = searchParams.get("saved") === "true";

  const [query, setQuery] = useState(initialLocation);
  const [selectedLocation, setSelectedLocation] = useState("All");
  const [maxPrice, setMaxPrice] = useState(5000);
  const [minRating, setMinRating] = useState(0);
  const [selectedFarmTypes, setSelectedFarmTypes] = useState<string[]>([]);
  const [selectedActivities, setSelectedActivities] = useState<string[]>([]);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState("featured");
  const [onlySaved, setOnlySaved] = useState(initialSaved);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [approvedDbFarms, setApprovedDbFarms] = useState<ExploreFarmItem[]>([]);

  useEffect(() => {
    let active = true;
    exploreApi
      .getFarms({
        search: query.trim() || undefined,
        limit: 24,
      })
      .then((res) => {
        if (active) setApprovedDbFarms(res.farms || []);
      })
      .catch(() => {
        if (active) setApprovedDbFarms([]);
      });
    return () => {
      active = false;
    };
  }, [query]);

  const savedFarmIds = useBookingStore((state) => state.savedFarmIds);

  const toggleItem = (
    value: string,
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => {
    setter((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const activeFilterCount =
    (selectedLocation !== "All" ? 1 : 0) +
    (maxPrice < 5000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    selectedFarmTypes.length +
    selectedActivities.length +
    selectedAmenities.length +
    (onlySaved ? 1 : 0);

  const clearAll = () => {
    setQuery("");
    setSelectedLocation("All");
    setMaxPrice(5000);
    setMinRating(0);
    setSelectedFarmTypes([]);
    setSelectedActivities([]);
    setSelectedAmenities([]);
    setSortBy("featured");
    setOnlySaved(false);
  };

  const filteredFarms = useMemo(() => {
    return FARM_STAYS.filter((farm) => {
      if (onlySaved && !savedFarmIds.includes(farm._id)) return false;

      if (
        selectedLocation !== "All" &&
        farm.region.toLowerCase() !== selectedLocation.toLowerCase()
      ) {
        return false;
      }

      if (farm.pricePerNight > maxPrice) return false;
      if (farm.rating < minRating) return false;

      if (
        selectedFarmTypes.length > 0 &&
        !selectedFarmTypes.includes(farm.farmType)
      ) {
        return false;
      }

      if (
        selectedActivities.length > 0 &&
        !selectedActivities.every((act) => farm.activities.includes(act))
      ) {
        return false;
      }

      if (
        selectedAmenities.length > 0 &&
        !selectedAmenities.every((am) => farm.amenities.includes(am))
      ) {
        return false;
      }

      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay =
          `${farm.title} ${farm.location} ${farm.state} ${farm.region} ${farm.farmType} ${farm.activities.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    }).sort((a, b) => {
      if (sortBy === "price-asc") return a.pricePerNight - b.pricePerNight;
      if (sortBy === "price-desc") return b.pricePerNight - a.pricePerNight;
      if (sortBy === "rating") return b.rating - a.rating;
      if (sortBy === "reviews") return b.reviewCount - a.reviewCount;
      return Number(Boolean(b.featured)) - Number(Boolean(a.featured));
    });
  }, [
    query,
    selectedLocation,
    maxPrice,
    minRating,
    selectedFarmTypes,
    selectedActivities,
    selectedAmenities,
    sortBy,
    onlySaved,
    savedFarmIds,
  ]);

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-[#1B4332]/10">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-[#1B4332]" />
          <h2 className="font-serif text-lg font-semibold text-[#1B4332]">
            Filter Farms
          </h2>
          {activeFilterCount > 0 && (
            <Badge className="px-2 py-0.5 text-[11px]">{activeFilterCount}</Badge>
          )}
        </div>
        {(activeFilterCount > 0 || query) && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#A47148] hover:text-[#1B4332] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        )}
      </div>

      {/* 1. Location */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          <MapPin className="h-3.5 w-3.5" />
          Location
        </label>
        <div className="flex flex-wrap gap-1.5">
          {LOCATIONS.map((loc) => {
            const active = selectedLocation === loc;
            return (
              <button
                key={loc}
                type="button"
                onClick={() => setSelectedLocation(loc)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "bg-[#1B4332] text-white"
                    : "bg-[#F8F5EC] text-[#1F2937]/80 hover:bg-[#D8F3DC] hover:text-[#1B4332]"
                )}
              >
                {loc}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Price Range */}
      <div className="space-y-2.5 pt-4 border-t border-[#1B4332]/8">
        <div className="flex items-center justify-between">
          <label
            htmlFor="price-range"
            className="text-xs font-semibold uppercase tracking-wider text-[#A47148]"
          >
            Max Price / Night
          </label>
          <span className="text-sm font-bold text-[#1B4332]">
            {formatCurrency(maxPrice)}
          </span>
        </div>
        <input
          id="price-range"
          type="range"
          min={2500}
          max={5000}
          step={100}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#1B4332] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-[#1F2937]/60">
          <span>{formatCurrency(2500)}</span>
          <span>{formatCurrency(5000)}+</span>
        </div>
      </div>

      {/* 3. Rating */}
      <div className="space-y-2.5 pt-4 border-t border-[#1B4332]/8">
        <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          <Star className="h-3.5 w-3.5" />
          Guest Rating
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {RATING_OPTIONS.map((opt) => {
            const active = minRating === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setMinRating(opt.value)}
                className={cn(
                  "rounded-xl py-2 px-2 text-xs font-semibold border transition-colors cursor-pointer",
                  active
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-[#F8F5EC]/70 text-[#1F2937]/80 border-[#1B4332]/10 hover:bg-[#D8F3DC]/60"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Farm Type */}
      <div className="space-y-2.5 pt-4 border-t border-[#1B4332]/8">
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Farm Type
        </span>
        <div className="space-y-2">
          {FARM_TYPES.map((type) => {
            const checked = selectedFarmTypes.includes(type);
            return (
              <button
                key={type}
                type="button"
                onClick={() => toggleItem(type, setSelectedFarmTypes)}
                className="flex w-full items-center gap-2.5 text-left text-xs text-[#1F2937]/85 hover:text-[#1B4332] cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                    checked
                      ? "bg-[#1B4332] border-[#1B4332] text-white"
                      : "border-[#1B4332]/25 bg-white"
                  )}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span className={cn(checked && "font-semibold text-[#1B4332]")}>
                  {type}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Available Activities */}
      <div className="space-y-2.5 pt-4 border-t border-[#1B4332]/8">
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Available Activities
        </span>
        <div className="space-y-2">
          {ACTIVITIES.map((activity) => {
            const checked = selectedActivities.includes(activity);
            return (
              <button
                key={activity}
                type="button"
                onClick={() => toggleItem(activity, setSelectedActivities)}
                className="flex w-full items-center gap-2.5 text-left text-xs text-[#1F2937]/85 hover:text-[#1B4332] cursor-pointer"
              >
                <span
                  className={cn(
                    "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                    checked
                      ? "bg-[#52B788] border-[#52B788] text-white"
                      : "border-[#1B4332]/25 bg-white"
                  )}
                >
                  {checked && <Check className="h-3 w-3" />}
                </span>
                <span className={cn(checked && "font-semibold text-[#1B4332]")}>
                  {activity}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Amenities */}
      <div className="space-y-2.5 pt-4 border-t border-[#1B4332]/8">
        <span className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Amenities
        </span>
        <div className="flex flex-wrap gap-1.5">
          {AMENITIES.map((amenity) => {
            const checked = selectedAmenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                onClick={() => toggleItem(amenity, setSelectedAmenities)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer",
                  checked
                    ? "bg-[#D8F3DC] border-[#52B788] text-[#1B4332] font-semibold"
                    : "bg-white border-[#1B4332]/15 text-[#1F2937]/80 hover:bg-[#F8F5EC]"
                )}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* Top Search & Sort Bar */}
      <div className="rounded-3xl bg-white p-4 sm:p-5 border border-[#1B4332]/10 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search farm name, village, crop, or activity..."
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

          <div className="md:col-span-3">
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Sort: Recommended</SelectItem>
                <SelectItem value="rating">Sort: Highest Rated</SelectItem>
                <SelectItem value="reviews">Sort: Most Reviewed</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="md:col-span-3 flex items-center gap-2 md:justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden flex-1"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Filters {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span>
            </Button>

            <Button
              type="button"
              variant={onlySaved ? "default" : "outline"}
              size="sm"
              onClick={() => setOnlySaved((prev) => !prev)}
              className="flex-1 md:flex-initial"
            >
              <Heart className="h-3.5 w-3.5" />
              <span>Wishlist ({savedFarmIds.length})</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Main Split Layout: Filter Sidebar + Listings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-24 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm">
          {filterSidebarContent}
        </aside>

        {/* Results Column */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#1F2937]/75">
              Showing{" "}
              <span className="font-semibold text-[#1B4332]">
                {filteredFarms.length}
              </span>{" "}
              verified farm {filteredFarms.length === 1 ? "stay" : "stays"}
            </p>

            {(query || activeFilterCount > 0) && (
              <div className="flex flex-wrap items-center gap-2">
                {query && <Badge variant="cream">Search: {query}</Badge>}
                {selectedLocation !== "All" && (
                  <Badge variant="cream">{selectedLocation}</Badge>
                )}
                {maxPrice < 5000 && (
                  <Badge variant="cream">Up to {formatCurrency(maxPrice)}</Badge>
                )}
                {minRating > 0 && <Badge variant="cream">{minRating}+ Stars</Badge>}
                {selectedActivities.map((act) => (
                  <Badge key={act} variant="default">
                    {act}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {filteredFarms.length === 0 ? (
            <div className="rounded-3xl bg-white p-14 text-center border border-[#1B4332]/10 space-y-4">
              <h3 className="font-serif text-2xl font-semibold text-[#1B4332]">
                No matching farm stays found
              </h3>
              <p className="text-sm text-[#1F2937]/70 max-w-md mx-auto">
                Try relaxing a few activity, amenity, or price filters to view
                more verified village homesteads.
              </p>
              <Button onClick={clearAll}>Reset All Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredFarms.map((farm) => (
                <FarmCard key={farm._id} farm={farm} />
              ))}
            </div>
          )}

          {approvedDbFarms.length > 0 && !onlySaved && (
            <div className="pt-8 border-t border-[#1B4332]/10 space-y-5">
              <div>
                <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
                  Verified Partner Farms
                </span>
                <h2 className="font-serif text-2xl font-semibold text-[#1B4332] mt-1">
                  Newly Approved Host Farms ({approvedDbFarms.length})
                </h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {approvedDbFarms.map((farm) => (
                  <ExploreFarmCard key={farm._id} farm={farm} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer Modal */}
      <Dialog open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="sr-only">Filter Farm Stays</DialogTitle>
          </DialogHeader>
          {filterSidebarContent}
          <div className="pt-4 sticky bottom-0 bg-white">
            <Button
              type="button"
              className="w-full"
              onClick={() => setMobileFiltersOpen(false)}
            >
              Show {filteredFarms.length} Farm Stays
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
