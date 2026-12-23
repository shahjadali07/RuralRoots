"use client";

import React, { useState } from "react";
import Link from "next/link";
import { MapPin, Navigation, Star, ExternalLink } from "lucide-react";
import { RecommendedFarmItem } from "@/lib/api/aiPlannerApi";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface NearbyFarmsMapProps {
  farms: RecommendedFarmItem[];
  userLocation?: { lat: number; lng: number } | null;
}

export function NearbyFarmsMap({ farms, userLocation }: NearbyFarmsMapProps) {
  const withCoords = farms.filter((f) => Boolean(f.coordinates));
  const [selectedId, setSelectedId] = useState<string>(
    withCoords[0]?.farm._id || ""
  );

  const activeFarm =
    withCoords.find((f) => f.farm._id === selectedId) || withCoords[0] || null;

  const centerLat =
    activeFarm?.coordinates?.lat ?? userLocation?.lat ?? 25.3176;
  const centerLng =
    activeFarm?.coordinates?.lng ?? userLocation?.lng ?? 82.9739;

  const bbox = `${centerLng - 0.15}%2C${centerLat - 0.12}%2C${centerLng + 0.15}%2C${centerLat + 0.12}`;
  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${centerLat}%2C${centerLng}`;

  if (withCoords.length === 0) {
    return (
      <div className="rounded-3xl border border-[#E6DFD1] bg-white p-8 text-center text-sm text-[#6B7280]">
        No mapped farm coordinates available for the current filter.
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-[#E6DFD1] bg-white overflow-hidden shadow-sm space-y-4">
      <div className="relative h-80 w-full bg-[#EFECE3]">
        <iframe
          title="Nearby Verified Farms Map"
          src={osmUrl}
          className="h-full w-full border-0"
          loading="lazy"
        />
      </div>

      {/* Farm Marker Selector Pills */}
      <div className="px-5 space-y-3 pb-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
          Select Farm Marker ({withCoords.length})
        </p>
        <div className="flex flex-wrap gap-2">
          {withCoords.map((item) => {
            const selected = item.farm._id === activeFarm?.farm._id;
            return (
              <button
                key={item.farm._id}
                type="button"
                onClick={() => setSelectedId(item.farm._id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-colors ${
                  selected
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-[#FAF8F2] text-[#1B4332] border-[#D8D0C0] hover:border-[#1B4332]"
                }`}
              >
                <MapPin className="h-3.5 w-3.5" />
                <span>{item.farm.farmName}</span>
                {item.distanceKm !== null && item.distanceKm !== undefined && (
                  <span className="opacity-80">({item.distanceKm} km)</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Marker Details Card */}
        {activeFarm && (
          <div className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold text-[#1B4332]">
                  {activeFarm.farm.farmName}
                </h4>
                {activeFarm.distanceKm !== null &&
                  activeFarm.distanceKm !== undefined && (
                    <Badge variant="forest" className="text-[10px]">
                      {activeFarm.distanceKm} km away
                    </Badge>
                  )}
                {activeFarm.reviewCount > 0 && (
                  <span className="text-xs font-semibold text-[#1B4332] inline-flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {activeFarm.averageRating}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#6B7280]">
                {activeFarm.farm.location.village},{" "}
                {activeFarm.farm.location.district},{" "}
                {activeFarm.farm.location.state} • ₹{activeFarm.pricePerVisitor}
                /visitor
              </p>
            </div>

            <div className="flex flex-wrap gap-2 shrink-0">
              {activeFarm.coordinates && (
                <Button asChild size="sm" variant="outline">
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${activeFarm.coordinates.lat},${activeFarm.coordinates.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Navigation className="h-3.5 w-3.5 mr-1" />
                    Directions
                    <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                </Button>
              )}
              <Button asChild size="sm">
                <Link href={`/explore-farms/${activeFarm.farm._id}`}>
                  View Details
                </Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
