import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { Destination } from "@/types";
import { Badge } from "@/components/ui/badge";

interface DestinationCardProps {
  destination: Destination;
}

export function DestinationCard({ destination }: DestinationCardProps) {
  return (
    <Link
      href={`/farms?location=${encodeURIComponent(destination.name)}`}
      className="group relative flex flex-col justify-end overflow-hidden rounded-3xl aspect-[4/5] bg-[#1B4332] shadow-[0_10px_30px_-14px_rgba(27,67,50,0.28)]"
    >
      <Image
        src={destination.image}
        alt={`${destination.name}, ${destination.state}`}
        fill
        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />

      {/* Natural Scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#1B4332]/92 via-[#1B4332]/35 to-transparent" />

      {/* Top Season Pill */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
        <Badge className="bg-white/90 backdrop-blur-sm text-[#1B4332]">
          Best: {destination.bestSeason}
        </Badge>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 backdrop-blur-sm text-white transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-[#52B788]">
          <ArrowRight className="h-4 w-4" />
        </span>
      </div>

      {/* Bottom Content */}
      <div className="relative z-10 p-6 text-white space-y-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#D8F3DC]">
          <MapPin className="h-3.5 w-3.5 text-[#52B788]" />
          <span>{destination.state}</span>
        </div>

        <h3 className="font-sans text-[20px] font-semibold tracking-[-0.01em] leading-snug text-white">
          {destination.name}
        </h3>

        <p className="text-sm text-white/85 leading-relaxed line-clamp-2">
          {destination.tagline}
        </p>

        <div className="pt-2 flex items-center gap-3 text-xs font-medium text-[#D8F3DC]">
          <span>{destination.farmCount} Farm Stays</span>
          <span className="h-1 w-1 rounded-full bg-[#52B788]" />
          <span>{destination.experienceCount} Experiences</span>
        </div>
      </div>
    </Link>
  );
}
