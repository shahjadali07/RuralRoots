"use client";

import React from "react";
import Link from "next/link";
import {
  MapPin,
  Sprout,
  ShieldCheck,
  User,
  Wheat,
  ArrowRight,
  Maximize2,
} from "lucide-react";
import { ExploreFarmItem } from "@/lib/api/exploreApi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";

interface ExploreFarmCardProps {
  farm: ExploreFarmItem;
}

export function ExploreFarmCard({ farm }: ExploreFarmCardProps) {
  const coverImage = farm.farmImages[0] || "/images/farm-coorg.jpg";
  const producePreview = farm.availableProduce.slice(0, 2);

  return (
    <article className="group flex flex-col overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-[0_8px_30px_-14px_rgba(27,67,50,0.12)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-16px_rgba(27,67,50,0.2)]">
      {/* Farm Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#D8F3DC]/30">
        <Link href={`/farms/${farm._id}`} className="relative block h-full w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={coverImage}
            alt={farm.farmName}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        <div className="absolute top-3.5 inset-x-3.5 flex items-center justify-between gap-2 pointer-events-none">
          <Badge className="bg-white/95 backdrop-blur-sm text-[#1B4332] shadow-xs">
            <Sprout className="h-3 w-3 text-[#52B788]" />
            <span>{farm.farmingType || "Organic"}</span>
          </Badge>

          <Badge
            className={
              farm.verificationStatus === "Approved"
                ? "bg-[#D8F3DC]/95 text-[#1B4332]"
                : "bg-amber-100/95 text-amber-800"
            }
          >
            <ShieldCheck className="h-3 w-3" />
            <span>
              {farm.verificationStatus === "Approved" ? "Verified" : "Pending"}
            </span>
          </Badge>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-5 gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 text-xs text-[#1F2937]/70">
            <span className="inline-flex items-center gap-1 truncate">
              <MapPin className="h-3.5 w-3.5 text-[#A47148] shrink-0" />
              <span className="truncate">
                {farm.location.village}, {farm.location.district},{" "}
                {farm.location.state}
              </span>
            </span>
          </div>

          <Link href={`/farms/${farm._id}`} className="block">
            <h3 className="font-sans text-[20px] font-semibold tracking-[-0.01em] leading-snug text-[#1B4332] group-hover:text-[#52B788] transition-colors line-clamp-1">
              {farm.farmName}
            </h3>
          </Link>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#1F2937]/75">
            <span className="inline-flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-[#52B788]" />
              <span>{farm.farmerName}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Maximize2 className="h-3.5 w-3.5 text-[#52B788]" />
              <span>
                {farm.landArea} {farm.landAreaUnit}
              </span>
            </span>
          </div>

          {/* Cultivated Crops */}
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {farm.cultivatedCrops.slice(0, 3).map((crop) => (
              <Badge key={crop} variant="cream">
                {crop}
              </Badge>
            ))}
          </div>

          {/* Available Produce */}
          <div className="rounded-2xl bg-[#F8F5EC] p-3 space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A47148] flex items-center gap-1">
              <Wheat className="h-3.5 w-3.5" />
              <span>
                Available Produce ({farm.availableProduce.length})
              </span>
            </p>
            {producePreview.length === 0 ? (
              <p className="text-xs text-[#1F2937]/60">
                No active produce listings right now
              </p>
            ) : (
              <div className="space-y-1">
                {producePreview.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="font-medium text-[#1B4332] truncate pr-2">
                      {item.cropName}
                    </span>
                    <span className="font-bold text-[#1B4332] shrink-0">
                      {formatCurrency(item.expectedPrice)} {item.priceUnit}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-[#1B4332]/10 flex items-center justify-between gap-2">
          <div className="text-xs">
            {farm.minProducePrice !== null ? (
              <>
                <span className="text-[#1F2937]/60">From </span>
                <span className="font-bold text-sm text-[#1B4332]">
                  {formatCurrency(farm.minProducePrice)}
                </span>
              </>
            ) : (
              <span className="text-[#1F2937]/60">{farm.soilType}</span>
            )}
          </div>

          <Button asChild size="sm">
            <Link href={`/farms/${farm._id}`}>
              <span>View Farm Details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
