import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Sparkles, Clock, MapPin, ArrowRight } from "lucide-react";
import { ExperiencesExplorer } from "@/components/experiences/ExperiencesExplorer";
import { Button } from "@/components/ui/button";

export default function ExperiencesPage() {
  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-12">
      {/* Editorial Hero Banner */}
      <div className="relative overflow-hidden rounded-[2rem] bg-[#1B4332] text-white grid grid-cols-1 lg:grid-cols-12 shadow-xl">
        <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-5">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#D8F3DC]">
            <Sparkles className="h-3.5 w-3.5 text-[#52B788]" />
            <span>Curated Rural Experiences</span>
          </span>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-white">
            Live the Rhythm of the Village, Hands in the Soil
          </h1>

          <p className="text-sm sm:text-base text-[#D8F3DC]/90 leading-relaxed max-w-xl">
            From sowing heirloom seeds at dawn and slow-cooking over clay
            hearths to spinning terracotta pottery and forest birding—every
            activity is hosted by real rural artisans and farmers.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#D8F3DC]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#52B788]" />
              Half-day & full-day immersions
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#52B788]" />
              Coorg · Himachal · Wayanad · Udaipur · Birbhum
            </span>
          </div>

          <div className="pt-2">
            <Button asChild variant="accent" size="default">
              <Link href="/farms">
                <span>Pair With a Farm Stay</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
          <Image
            src="/images/exp-village-cooking.jpg"
            alt="Traditional rural clay hearth village cooking experience"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#1B4332] via-[#1B4332]/25 to-transparent" />
        </div>
      </div>

      {/* Interactive Category Filters & Cards Grid */}
      <Suspense
        fallback={
          <div className="rounded-3xl bg-white p-12 text-center text-sm text-[#1F2937]/60">
            Loading experiences...
          </div>
        }
      >
        <ExperiencesExplorer />
      </Suspense>
    </div>
  );
}
