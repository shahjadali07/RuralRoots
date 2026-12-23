import React from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowRight, Sprout } from "lucide-react";
import { FEATURED_DESTINATIONS } from "@/data/mockData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function DestinationsPage() {
  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
      <div className="max-w-2xl mb-12 space-y-3">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Countryside Regions
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Featured Agri-Tourism Destinations
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          Each region is shaped by distinct soil, crops, climate, and village
          hospitality. Explore farm stays rooted in local harvests.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {FEATURED_DESTINATIONS.map((dest) => (
          <article
            key={dest._id}
            className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col"
          >
            <div className="relative h-64 w-full">
              <Image
                src={dest.image}
                alt={`${dest.name}, ${dest.state}`}
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute top-4 left-4">
                <Badge className="bg-white/95 text-[#1B4332]">
                  Best Season: {dest.bestSeason}
                </Badge>
              </div>
            </div>

            <div className="p-7 flex-1 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  <MapPin className="h-3.5 w-3.5" />
                  <span>{dest.state}</span>
                </div>
                <h2 className="font-serif text-3xl font-semibold text-[#1B4332]">
                  {dest.name}
                </h2>
                <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                  {dest.description}
                </p>

                <div className="pt-2">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]/70 mb-2">
                    Signature Harvests & Crafts
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {dest.signatureProduce.map((item) => (
                      <Badge key={item} variant="cream">
                        <Sprout className="h-3 w-3 text-[#52B788]" />
                        {item}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-[#1B4332]/10 flex items-center justify-between">
                <span className="text-xs font-semibold text-[#1B4332]">
                  {dest.farmCount} Farm Stays · {dest.experienceCount} Experiences
                </span>
                <Button asChild size="sm">
                  <Link href={`/farms?location=${encodeURIComponent(dest.name)}`}>
                    <span>Browse Stays</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
