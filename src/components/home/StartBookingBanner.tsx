"use client";

import React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MotionReveal } from "@/components/common/MotionReveal";
import { Button } from "@/components/ui/button";

const ClientFarmVideo = dynamic(
  () =>
    Promise.resolve(function FarmVideo() {
      return (
        <video
          src="/videos/rr-farm.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="absolute inset-0 h-full w-full object-cover"
        />
      );
    }),
  { ssr: false }
);

export function StartBookingBanner() {
  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl">
      <MotionReveal>
        <div className="overflow-hidden rounded-[2rem] bg-[#0B3B24] shadow-[0_24px_60px_-20px_rgba(11,59,36,0.45)] grid grid-cols-1 lg:grid-cols-12">
          {/* Left Copy */}
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-16 flex flex-col justify-center space-y-5 text-white">
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-[-0.02em] leading-[1.15] text-white">
              Start with one booking.
            </h2>

            <p className="text-sm sm:text-base text-[#D8F3DC]/85 leading-relaxed max-w-md">
              Pick an experience, an expert or a stay. Cancel free up to 48
              hours before an experience or a call.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              <Button
                asChild
                size="lg"
                className="bg-white hover:bg-[#F8F5EC] text-[#0B3B24] font-semibold rounded-xl px-6 shadow-sm"
              >
                <Link href="/experiences">
                  <span>Explore experiences</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white rounded-xl px-6"
              >
                <Link href="/host">Start hosting</Link>
              </Button>
            </div>
          </div>

          {/* Right Animated Video */}
          <div className="lg:col-span-6 relative min-h-[260px] sm:min-h-[340px] lg:min-h-[380px] overflow-hidden bg-[#1B4332]">
            <ClientFarmVideo />
            <div className="hidden lg:block absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#0B3B24] to-transparent pointer-events-none" />
          </div>
        </div>
      </MotionReveal>
    </section>
  );
}
