import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Sprout,
  HandHeart,
  Leaf,
  Wallet,
  Compass,
  Sparkles,
  CalendarCheck,
  Sun,
  Star,
  Quote,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  FARM_STAYS,
  RURAL_EXPERIENCES,
  FEATURED_DESTINATIONS,
  WHY_CHOOSE_US,
  HOW_IT_WORKS_STEPS,
  TESTIMONIALS,
} from "@/data/mockData";
import { HeroSearchBar } from "@/components/home/HeroSearchBar";
import {
  HeroAnimatedAccents,
  HeroScrollCue,
} from "@/components/home/HeroAnimatedBackdrop";
import {
  HeroParallaxSection,
  ScrollParallaxShift,
  ScrollProgressBar,
} from "@/components/home/ScrollEffects";
import { AgriStorefrontSection } from "@/components/home/AgriStorefrontSection";
import { StartBookingBanner } from "@/components/home/StartBookingBanner";
import { SectionHeading } from "@/components/common/SectionHeading";
import { MotionReveal } from "@/components/common/MotionReveal";
import { FarmCard } from "@/components/farms/FarmCard";
import { ExperienceCard } from "@/components/experiences/ExperienceCard";
import { DestinationCard } from "@/components/destinations/DestinationCard";

const WHY_ICONS = {
  Sprout,
  HandHeart,
  Leaf,
  Wallet,
};

const STEP_ICONS = {
  Compass,
  Sparkles,
  CalendarCheck,
  Sun,
};

export default function HomePage() {
  const popularFarms = FARM_STAYS.filter((farm) => farm.featured).slice(0, 8);

  return (
    <div className="flex flex-col">
      <ScrollProgressBar />

      {/* 1. HERO SECTION WITH SCROLL PARALLAX */}
      <HeroParallaxSection
        background={
          <>
            <Image
              src="/images/hero-farm.jpg"
              alt="Lush terraced organic farmstay cottage in golden morning light"
              fill
              priority
              sizes="100vw"
              className="object-cover object-center animate-ken-burns"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#1B4332]/65 via-[#1B4332]/45 to-[#1B4332]/75" />
            <HeroAnimatedAccents />
          </>
        }
      >
        <MotionReveal>
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md border border-white/25 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#D8F3DC] mb-5 shadow-sm">
            <Sprout className="h-3.5 w-3.5 text-[#52B788] animate-pulse" />
            <span>Verified Farm Stays &amp; Village Living</span>
          </div>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-[64px] font-bold tracking-[-0.02em] text-white leading-[1.1] max-w-4xl mx-auto drop-shadow-sm">
            Escape the City. Experience the Village.
          </h1>

          <p className="mt-5 text-base sm:text-lg text-[#F8F5EC]/90 max-w-2xl mx-auto leading-relaxed">
            Discover handpicked organic farm stays, harvest meals beside local
            growers, and immerse yourself in authentic rural traditions across
            India&apos;s most serene countryside.
          </p>
        </MotionReveal>

        <MotionReveal delay={0.14} direction="scale">
          <HeroSearchBar />
        </MotionReveal>

        <MotionReveal delay={0.24}>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 pt-2 text-xs sm:text-sm font-medium text-[#D8F3DC]">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 transition-colors hover:bg-white/18">
              <ShieldCheck className="h-4 w-4 text-[#52B788]" />
              60+ Verified Family Farms
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 transition-colors hover:bg-white/18">
              <HandHeart className="h-4 w-4 text-[#52B788]" />
              88% Direct Farmer Income
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1.5 transition-colors hover:bg-white/18">
              <Leaf className="h-4 w-4 text-[#52B788]" />
              100% Eco-Conscious Stays
            </span>
          </div>
          <HeroScrollCue />
        </MotionReveal>
      </HeroParallaxSection>

      {/* 2. POPULAR FARM STAYS */}
      <section
        id="popular-stays"
        className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl"
      >
        <MotionReveal>
          <SectionHeading
            eyebrow="Handpicked Sanctuaries"
            title="Popular Farm Stays"
            subtitle="Sleep in heritage stone cottages, orchard homesteads, and spice-estate retreats hosted by real farming families."
            actionLabel="Explore all farms"
            actionHref="/farms"
          />
        </MotionReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {popularFarms.map((farm, idx) => (
            <MotionReveal key={farm._id} delay={idx * 0.06} hoverLift>
              <FarmCard farm={farm} />
            </MotionReveal>
          ))}
        </div>

        <MotionReveal delay={0.15} className="mt-10 flex justify-center">
          <Button
            asChild
            size="lg"
            variant="outline"
            className="group rounded-full px-8 transition-all duration-300 hover:bg-[#1B4332] hover:text-white hover:shadow-lg"
          >
            <Link href="/popular-farm-stays">
              <span>See More Popular Farm Stays</span>
              <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </Button>
        </MotionReveal>
      </section>

      {/* 3. EXPLORE RURAL EXPERIENCES */}
      <section className="py-20 sm:py-24 bg-white border-y border-[#1B4332]/8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <MotionReveal>
            <SectionHeading
              eyebrow="Hands-On Village Life"
              title="Explore Rural Experiences"
              subtitle="Step beyond sightseeing. Join farmers, potters, and home cooks in meaningful daily rural traditions."
              actionLabel="View all experiences"
              actionHref="/experiences"
            />
          </MotionReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {RURAL_EXPERIENCES.filter((e) => e.featured).map((experience, idx) => (
              <MotionReveal key={experience._id} delay={idx * 0.06} hoverLift>
                <ExperienceCard experience={experience} />
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* ALL-IN-ONE AGRI EXPERIENCE */}
      <div className="pt-16 sm:pt-20">
        <AgriStorefrontSection />
      </div>

      {/* FEATURED DESTINATIONS */}
      <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl overflow-hidden">
        <ScrollParallaxShift offsetY={16}>
          <MotionReveal>
            <SectionHeading
              eyebrow="Where Roots Run Deep"
              title="Featured Destinations"
              subtitle="From misty Western Ghats coffee hills to Himalayan apple valleys and sunlit Aravalli hamlets."
              actionLabel="All destinations"
              actionHref="/destinations"
            />
          </MotionReveal>
        </ScrollParallaxShift>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURED_DESTINATIONS.map((destination, idx) => (
            <MotionReveal key={destination._id} delay={idx * 0.06} hoverLift>
              <DestinationCard destination={destination} />
            </MotionReveal>
          ))}
        </div>
      </section>

      {/* 5. WHY CHOOSE US */}
      <section className="py-20 sm:py-24 bg-[#D8F3DC]/35 border-y border-[#1B4332]/8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <MotionReveal>
            <SectionHeading
              eyebrow="Our Promise"
              title="Why Choose RuralRoots"
              subtitle="Travel that restores your spirit while nourishing local agricultural ecosystems and rural livelihoods."
              align="center"
            />
          </MotionReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {WHY_CHOOSE_US.map((item, idx) => {
              const Icon = WHY_ICONS[item.icon];
              return (
                <MotionReveal key={item.id} delay={idx * 0.07} hoverLift>
                  <div className="group relative h-full overflow-hidden rounded-3xl bg-white p-7 border border-[#1B4332]/8 shadow-[0_8px_28px_-14px_rgba(27,67,50,0.1)] transition-all duration-300 hover:shadow-[0_20px_40px_-18px_rgba(27,67,50,0.22)] hover:border-[#52B788]/40">
                    <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#1B4332] via-[#52B788] to-[#A47148] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332] mb-5 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                      <Icon className="h-6 w-6" />
                    </div>
                    <h3 className="font-serif text-xl font-semibold text-[#1B4332] mb-2.5">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </MotionReveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS */}
      <section className="py-20 sm:py-24 px-4 sm:px-6 lg:px-8 mx-auto w-full max-w-7xl">
        <MotionReveal>
          <SectionHeading
            eyebrow="Simple & Seamless"
            title="How It Works"
            subtitle="Four effortless steps from city desk to sunlit village veranda."
            align="center"
          />
        </MotionReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          <div
            aria-hidden="true"
            className="hidden lg:block absolute top-14 left-16 right-16 h-0.5 bg-gradient-to-r from-[#52B788]/20 via-[#1B4332]/25 to-[#A47148]/20"
          />
          {HOW_IT_WORKS_STEPS.map((step, idx) => {
            const Icon = STEP_ICONS[step.icon];
            return (
              <MotionReveal key={step.step} delay={idx * 0.08} hoverLift>
                <div className="group relative h-full rounded-3xl bg-white p-7 border border-[#1B4332]/8 shadow-[0_6px_26px_-14px_rgba(27,67,50,0.1)] transition-all duration-300 hover:shadow-[0_18px_36px_-16px_rgba(27,67,50,0.2)] hover:border-[#52B788]/40">
                  <div className="flex items-center justify-between mb-6">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B4332] text-[#D8F3DC] shadow-sm transition-transform duration-300 group-hover:scale-110 group-hover:bg-[#52B788] group-hover:text-[#1B4332]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-serif text-3xl font-bold text-[#A47148]/30 transition-colors duration-300 group-hover:text-[#52B788]/60">
                      {step.step}
                    </span>
                  </div>
                  <h3 className="font-serif text-xl font-semibold text-[#1B4332] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </MotionReveal>
            );
          })}
        </div>
      </section>

      {/* 7. TESTIMONIALS */}
      <section className="py-20 sm:py-24 bg-white border-t border-[#1B4332]/8 px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <MotionReveal>
            <SectionHeading
              eyebrow="Traveler Stories"
              title="Voices From the Countryside"
              subtitle="Reflections from families, remote workers, and slow travelers who traded city traffic for village mornings."
              align="center"
            />
          </MotionReveal>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {TESTIMONIALS.map((review, idx) => (
              <MotionReveal key={review._id} delay={idx * 0.08} hoverLift>
                <blockquote className="group flex flex-col justify-between h-full rounded-3xl bg-[#F8F5EC] p-7 border border-[#A47148]/15 transition-all duration-300 hover:bg-white hover:shadow-[0_18px_36px_-16px_rgba(27,67,50,0.16)] hover:border-[#52B788]/40">
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: review.rating }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-4 w-4 fill-[#A47148] text-[#A47148]"
                          />
                        ))}
                      </div>
                      <Quote className="h-6 w-6 text-[#52B788]/50 transition-transform duration-300 group-hover:scale-110 group-hover:text-[#52B788]" />
                    </div>
                    <p className="text-base text-[#1F2937] leading-relaxed">
                      &ldquo;{review.quote}&rdquo;
                    </p>
                  </div>

                  <footer className="mt-6 pt-5 border-t border-[#1B4332]/10">
                    <p className="font-serif text-base font-semibold text-[#1B4332]">
                      {review.guestName}
                    </p>
                    <p className="text-xs text-[#A47148] font-medium mt-0.5">
                      {review.guestOrigin} · {review.stayTitle}
                    </p>
                    <p className="text-[11px] text-[#1F2937]/50 mt-1">
                      Visited {review.visitDate}
                    </p>
                  </footer>
                </blockquote>
              </MotionReveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. START BOOKING VIDEO BANNER */}
      <StartBookingBanner />
    </div>
  );
}
