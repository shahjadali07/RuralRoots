"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Calendar, Users, Search, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBookingStore } from "@/store/useBookingStore";

const SUGGESTED_LOCATIONS = [
  "Coorg, Karnataka",
  "Tirthan Valley, Himachal",
  "Wayanad, Kerala",
  "Udaipur, Rajasthan",
  "Birbhum, West Bengal",
];

export function HeroSearchBar() {
  const router = useRouter();
  const { searchFilters, setSearchFilters } = useBookingStore();

  const [location, setLocation] = useState(searchFilters.location);
  const [checkIn, setCheckIn] = useState(searchFilters.checkIn);
  const [checkOut, setCheckOut] = useState(searchFilters.checkOut);
  const [guests, setGuests] = useState(searchFilters.guests || 2);
  const [locationOpen, setLocationOpen] = useState(false);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFilters({ location, checkIn, checkOut, guests });
    const params = new URLSearchParams();
    if (location.trim()) params.set("location", location.trim());
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    if (guests) params.set("guests", String(guests));
    router.push(`/farms${params.toString() ? `?${params.toString()}` : ""}`);
  };

  return (
    <form
      onSubmit={handleSearch}
      className="w-full max-w-5xl mx-auto rounded-3xl lg:rounded-full bg-white/95 backdrop-blur-md p-3 lg:p-2.5 shadow-[0_24px_60px_-15px_rgba(27,67,50,0.35)] border border-white/60"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 items-center gap-2 lg:gap-0">
        {/* Location */}
        <div className="lg:col-span-4 relative lg:border-r lg:border-[#1B4332]/10 px-4 py-2">
          <Popover open={locationOpen} onOpenChange={setLocationOpen}>
            <PopoverTrigger asChild>
              <div className="flex items-center gap-3 cursor-pointer text-left">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D8F3DC] text-[#1B4332]">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <label
                    htmlFor="hero-location"
                    className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148]"
                  >
                    Location
                  </label>
                  <input
                    id="hero-location"
                    type="text"
                    value={location}
                    onChange={(e) => {
                      setLocation(e.target.value);
                      setLocationOpen(true);
                    }}
                    placeholder="Where do you want to unwind?"
                    className="w-full bg-transparent text-sm font-medium text-[#1F2937] placeholder:text-[#1F2937]/45 focus:outline-none truncate"
                  />
                </div>
              </div>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-2">
              <p className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#A47148]">
                Popular Rural Regions
              </p>
              <div className="space-y-0.5">
                {SUGGESTED_LOCATIONS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => {
                      setLocation(item);
                      setLocationOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm text-[#1F2937] hover:bg-[#D8F3DC]/60 hover:text-[#1B4332] transition-colors cursor-pointer"
                  >
                    <MapPin className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
                    <span>{item}</span>
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Check-in */}
        <div className="lg:col-span-2 lg:border-r lg:border-[#1B4332]/10 px-4 py-2">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[#52B788] shrink-0" />
            <div className="min-w-0 flex-1">
              <label
                htmlFor="hero-checkin"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148]"
              >
                Check-in
              </label>
              <input
                id="hero-checkin"
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Check-out */}
        <div className="lg:col-span-2 lg:border-r lg:border-[#1B4332]/10 px-4 py-2">
          <div className="flex items-center gap-2.5">
            <Calendar className="h-4 w-4 text-[#52B788] shrink-0" />
            <div className="min-w-0 flex-1">
              <label
                htmlFor="hero-checkout"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148]"
              >
                Check-out
              </label>
              <input
                id="hero-checkout"
                type="date"
                min={checkIn || undefined}
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-[#1F2937] focus:outline-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Guests */}
        <div className="lg:col-span-2 px-4 py-2">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center gap-2.5 text-left cursor-pointer"
              >
                <Users className="h-4 w-4 text-[#52B788] shrink-0" />
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148]">
                    Guests
                  </span>
                  <span className="block text-sm font-medium text-[#1F2937]">
                    {guests} {guests === 1 ? "Guest" : "Guests"}
                  </span>
                </div>
              </button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-60">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-[#1B4332]">Travelers</p>
                  <p className="text-xs text-[#1F2937]/60">Adults & children</p>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Decrease guests"
                    onClick={() => setGuests((g) => Math.max(1, g - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1B4332]/20 text-[#1B4332] hover:bg-[#D8F3DC] transition-colors cursor-pointer"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm font-semibold text-[#1F2937]">
                    {guests}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase guests"
                    onClick={() => setGuests((g) => Math.min(10, g + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#1B4332]/20 text-[#1B4332] hover:bg-[#D8F3DC] transition-colors cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        {/* Search CTA */}
        <div className="sm:col-span-2 lg:col-span-2 flex justify-end lg:pl-2">
          <Button
            type="submit"
            size="lg"
            className="w-full h-12 lg:h-13 rounded-2xl lg:rounded-full bg-[#1B4332] hover:bg-[#143326] text-white font-semibold shadow-md"
          >
            <Search className="h-4 w-4" />
            <span>Search</span>
          </Button>
        </div>
      </div>
    </form>
  );
}
