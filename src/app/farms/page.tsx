import React, { Suspense } from "react";
import { FarmsExplorer } from "@/components/farms/FarmsExplorer";

export default function FarmsPage() {
  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
      <div className="max-w-2xl mb-10 space-y-3">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Explore Farms
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Verified Eco-Farm Stays
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          From shade-grown coffee plantations in Coorg to Himalayan apple
          orchards, every stay connects you directly with rural farming hosts.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="rounded-3xl bg-white p-12 text-center text-sm text-[#1F2937]/60">
            Loading verified farm stays...
          </div>
        }
      >
        <FarmsExplorer />
      </Suspense>
    </div>
  );
}
