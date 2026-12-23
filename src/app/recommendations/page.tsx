"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sparkles,
  MapPin,
  Star,
  ArrowRight,
  Search,
  Sprout,
  LocateFixed,
  List,
  Map as MapIcon,
  AlertCircle,
} from "lucide-react";
import {
  aiPlannerApi,
  RecommendedFarmItem,
} from "@/lib/api/aiPlannerApi";
import { AiChatWidget } from "@/components/ai/AiChatWidget";
import { NearbyFarmsMap } from "@/components/ai/NearbyFarmsMap";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function RecommendationsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<RecommendedFarmItem[]>([]);

  const [destination, setDestination] = useState("");
  const [budget, setBudget] = useState("");
  const [activities, setActivities] = useState("");
  const [date, setDate] = useState("");
  const [travelers, setTravelers] = useState("2");
  const [radius, setRadius] = useState("50");
  const [userLocation, setUserLocation] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [viewMode, setViewMode] = useState<"list" | "map">("list");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [bookingFarm, setBookingFarm] = useState<{
    _id: string;
    farmName: string;
  } | null>(null);

  const fetchWithLocation = async (
    coords: { lat: number; lng: number },
    radiusKm: number
  ) => {
    setLoading(true);
    try {
      const res = await aiPlannerApi.getNearbyFarms({
        lat: coords.lat,
        lng: coords.lng,
        radius: radiusKm,
        activities: activities.trim() || undefined,
        budget: budget ? Number(budget) : undefined,
        travelers: travelers ? Number(travelers) : 1,
      });
      setItems(res.farms);
    } catch (err) {
      toast({
        title: "Nearby farm search failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUseMyLocation = () => {
    setLocationError("");
    if (userLocation) {
      setUserLocation(null);
      runSearch(true);
      return;
    }
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError(
        "Browser geolocation is not supported. Please enter a destination manually."
      );
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setUserLocation(coords);
        setDestination("");
        setLocating(false);
        fetchWithLocation(coords, Number(radius));
      },
      (err) => {
        setLocating(false);
        if (err.code === 1) {
          setLocationError(
            "Location permission was denied. You can still search by entering a city or district above."
          );
        } else {
          setLocationError(
            "Could not detect your current location. Please enter a destination manually."
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  };

  const runSearch = async (ignoreGps = false) => {
    if (!ignoreGps && userLocation && !destination.trim()) {
      await fetchWithLocation(userLocation, Number(radius));
      return;
    }
    if (destination.trim()) {
      setUserLocation(null);
    }
    setLoading(true);
    try {
      const res = await aiPlannerApi.getRecommendations({
        destination: destination.trim() || undefined,
        radius: Number(radius),
        budget: budget ? Number(budget) : undefined,
        activities: activities.trim() || undefined,
        date: date || undefined,
        travelers: travelers ? Number(travelers) : 1,
      });
      setItems(res.recommendations);
    } catch (err) {
      toast({
        title: "Recommendation lookup failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    aiPlannerApi
      .getRecommendations({ travelers: 2 })
      .then((res) => {
        if (active) setItems(res.recommendations);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              <Sparkles className="h-3.5 w-3.5 text-[#52B788]" />
              AI-Powered Matching
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
              Personalized Farm Recommendations
            </h1>
            <p className="text-sm text-[#4B5563]">
              Ranked by destination match, preferred crops &amp; activities,
              live slot availability, budget fit, and verified guest ratings.
            </p>
          </div>
          <Button asChild>
            <Link href="/trip-planner">
              Open AI Trip Planner <ArrowRight className="ml-1.5 h-4 w-4" />
            </Link>
          </Button>
        </div>

        {/* Filter Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runSearch();
          }}
          className="rounded-3xl border border-[#E6DFD1] bg-white p-5 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            <Input
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              placeholder="Destination (e.g. Varanasi)"
            />
            <Input
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              placeholder="Activities / Crops (Organic)"
            />
            <Input
              type="number"
              min={0}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Max Budget (₹)"
            />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <Input
              type="number"
              min={1}
              value={travelers}
              onChange={(e) => setTravelers(e.target.value)}
              placeholder="Travelers"
            />
            <select
              value={radius}
              onChange={(e) => {
                const next = e.target.value;
                setRadius(next);
                if (userLocation && !destination.trim()) {
                  fetchWithLocation(userLocation, Number(next));
                }
              }}
              aria-label="Search radius"
              className="h-10 rounded-xl border border-[#E6DFD1] bg-white px-3 text-sm text-[#1B4332] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
            >
              {[5, 10, 20, 50, 100].map((r) => (
                <option key={r} value={String(r)}>
                  Within {r} km
                </option>
              ))}
            </select>
            <Button type="submit" className="w-full">
              <Search className="h-4 w-4 mr-1.5" />
              Find Matches
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#F3EFE4]">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant={userLocation ? "default" : "outline"}
                size="sm"
                onClick={handleUseMyLocation}
                disabled={locating}
              >
                <LocateFixed className="h-4 w-4 mr-1.5" />
                {locating
                  ? "Detecting location..."
                  : userLocation
                  ? `Using Your Location (${radius} km) ×`
                  : "Use My Location"}
              </Button>
              {userLocation && (
                <span className="text-xs text-[#52B788] font-medium">
                  GPS active ({userLocation.lat.toFixed(2)},{" "}
                  {userLocation.lng.toFixed(2)})
                </span>
              )}
            </div>

            <div className="inline-flex rounded-xl border border-[#E6DFD1] bg-[#FAF8F2] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === "list"
                    ? "bg-[#1B4332] text-white"
                    : "text-[#4B5563] hover:text-[#1B4332]"
                }`}
              >
                <List className="h-3.5 w-3.5" />
                List View
              </button>
              <button
                type="button"
                onClick={() => setViewMode("map")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  viewMode === "map"
                    ? "bg-[#1B4332] text-white"
                    : "text-[#4B5563] hover:text-[#1B4332]"
                }`}
              >
                <MapIcon className="h-3.5 w-3.5" />
                Map View
              </button>
            </div>
          </div>

          {locationError && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {locationError}
              </span>
              <button
                type="button"
                onClick={() => setLocationError("")}
                className="underline font-medium shrink-0"
              >
                Dismiss
              </button>
            </div>
          )}
        </form>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8">
            {loading ? (
              <DashboardSkeleton />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Sprout}
                title="No approved farms found yet"
                description="Try increasing your search radius, clearing filters, or searching another destination."
                actionLabel="Explore Farm Stays"
                actionHref="/farms"
              />
            ) : viewMode === "map" ? (
              <NearbyFarmsMap farms={items} userLocation={userLocation} />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {items.map((item) => {
                  const f = item.farm;
                  const img = f.farmImages?.[0] || "/images/farm-coorg.jpg";
                  return (
                    <div
                      key={f._id}
                      className="rounded-2xl border border-[#E6DFD1] bg-white overflow-hidden flex flex-col hover:shadow-md transition-shadow"
                    >
                      <div className="relative h-44 bg-[#EFECE3]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img}
                          alt={f.farmName}
                          className="h-full w-full object-cover"
                        />
                        <Badge
                          variant="forest"
                          className="absolute top-3 left-3"
                        >
                          {item.matchScore}% Match
                        </Badge>
                        {item.reviewCount > 0 && (
                          <span className="absolute top-3 right-3 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-bold text-[#1B4332] inline-flex items-center gap-1">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {item.averageRating} ({item.reviewCount})
                          </span>
                        )}
                      </div>

                      <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                        <div className="space-y-1.5">
                          <h3 className="font-semibold text-base text-[#1B4332]">
                            {f.farmName}
                          </h3>
                          <p className="text-xs text-[#6B7280] flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-[#52B788]" />
                            {f.location.village}, {f.location.district},{" "}
                            {f.location.state}
                            {typeof item.distanceKm === "number" && (
                              <span className="ml-1 inline-flex items-center rounded-full bg-[#D8F3DC] px-2 py-0.5 text-[10px] font-semibold text-[#1B4332]">
                                {item.distanceKm} km away
                              </span>
                            )}
                          </p>
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {f.cultivatedCrops.slice(0, 3).map((c) => (
                              <Badge key={c} variant="cream" className="text-[10px]">
                                {c}
                              </Badge>
                            ))}
                          </div>
                          {item.matchReasons.length > 0 && (
                            <p className="text-[11px] text-[#52B788] font-medium pt-1">
                              {item.matchReasons.slice(0, 2).join(" • ")}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#F3EFE4] gap-2">
                          <span className="text-sm font-bold text-[#1B4332]">
                            ₹{item.pricePerVisitor}
                            <span className="text-xs font-normal text-[#6B7280]">
                              /visitor
                            </span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setBookingFarm({
                                  _id: f._id,
                                  farmName: f.farmName,
                                })
                              }
                            >
                              Book Now
                            </Button>
                            <Button asChild size="sm">
                              <Link href={`/explore-farms/${f._id}`}>
                                View Details
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4">
            <AiChatWidget
              selectedBookFarm={bookingFarm}
              onClearBookFarm={() => setBookingFarm(null)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
