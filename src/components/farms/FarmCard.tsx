"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Star, MapPin, Heart, Leaf, ArrowRight, Sparkles } from "lucide-react";
import { FarmStay } from "@/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatCurrency } from "@/lib/utils";
import { useBookingStore } from "@/store/useBookingStore";

interface FarmCardProps {
  farm: FarmStay;
}

export function FarmCard({ farm }: FarmCardProps) {
  const { savedFarmIds, toggleSavedFarm } = useBookingStore();
  const isSaved = savedFarmIds.includes(farm._id);

  const visibleActivities = farm.activities.slice(0, 2);
  const extraActivitiesCount = Math.max(0, farm.activities.length - 2);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white border border-[#1B4332]/8 shadow-[0_8px_30px_-14px_rgba(27,67,50,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(27,67,50,0.2)]">
      {/* Large Property Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8F3DC]/30">
        <Link href={`/farms/${farm.slug}`} className="relative block h-full w-full">
          <Image
            src={farm.image}
            alt={farm.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top badges & Wishlist */}
        <div className="absolute top-3.5 inset-x-3.5 flex items-start justify-between gap-2 pointer-events-none">
          <Badge
            variant="outline"
            className="bg-white/92 backdrop-blur-sm text-[#1B4332] border-white/60 shadow-sm pointer-events-auto"
          >
            <Leaf className="h-3 w-3 text-[#52B788]" />
            <span className="truncate max-w-[165px]">{farm.farmType}</span>
          </Badge>

          <button
            type="button"
            onClick={() => toggleSavedFarm(farm._id)}
            aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
            className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-white/90 backdrop-blur-sm text-[#1F2937] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Heart
              className={cn(
                "h-4 w-4 transition-colors",
                isSaved ? "fill-[#A47148] text-[#A47148]" : "text-[#1F2937]/75"
              )}
            />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#1F2937]/70 mb-2">
          <span className="inline-flex items-center gap-1 truncate">
            <MapPin className="h-3.5 w-3.5 text-[#A47148] shrink-0" />
            <span className="truncate">{farm.location}</span>
          </span>
          <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-[#1B4332]">
            <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
            <span>{farm.rating.toFixed(2)}</span>
            <span className="font-normal text-[#1F2937]/50">({farm.reviewCount})</span>
          </span>
        </div>

        <Link href={`/farms/${farm.slug}`} className="group/title">
          <h3 className="font-sans text-[20px] font-semibold tracking-[-0.01em] leading-snug text-[#1B4332] group-hover/title:text-[#52B788] transition-colors line-clamp-1">
            {farm.title}
          </h3>
        </Link>

        <p className="mt-2 text-sm text-[#1F2937]/75 leading-relaxed line-clamp-2 flex-1">
          {farm.shortDescription}
        </p>

        {/* Available Experiences */}
        <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
          {visibleActivities.map((activity) => (
            <span
              key={activity}
              className="inline-flex items-center gap-1 rounded-full bg-[#F8F5EC] border border-[#1B4332]/10 px-2.5 py-0.5 text-[11px] font-medium text-[#1B4332]"
            >
              <Sparkles className="h-2.5 w-2.5 text-[#52B788]" />
              {activity}
            </span>
          ))}
          {extraActivitiesCount > 0 && (
            <span className="rounded-full bg-[#D8F3DC]/60 px-2 py-0.5 text-[11px] font-semibold text-[#1B4332]">
              +{extraActivitiesCount}
            </span>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-[#1B4332]/8 flex items-center justify-between gap-3">
          <div>
            <span className="text-lg font-bold text-[#1B4332]">
              {formatCurrency(farm.pricePerNight)}
            </span>
            <span className="text-xs text-[#1F2937]/60"> / night</span>
          </div>

          <Button asChild size="sm" variant="secondary" className="group/btn">
            <Link href={`/farms/${farm.slug}`}>
              <span>View Details</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover/btn:translate-x-0.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
