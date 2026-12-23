import React from "react";
import Image from "next/image";
import Link from "next/link";
import { HandHeart, Leaf, ShieldCheck, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

const IMPACT_STATS = [
  { label: "Verified Family Farms", value: "60+" },
  { label: "Direct Farmer Payout", value: "88%" },
  { label: "Rural Villages Connected", value: "24" },
  { label: "Eco-Certified Stays", value: "100%" },
];

export default function AboutPage() {
  return (
    <div className="pt-28 pb-20">
      {/* Intro */}
      <section className="px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl mb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
              About RuralRoots
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] text-[#1B4332] leading-[1.15]">
              Reconnecting Urban Travelers With Living Soil & Rural Wisdom
            </h1>
            <p className="text-base text-[#1F2937]/80 leading-relaxed">
              RuralRoots was founded on a simple conviction: regenerative farmers
              and village artisans deserve dignified, year-round livelihoods—and
              city dwellers deserve spaces to slow down, breathe clean air, and
              remember where real food comes from.
            </p>
            <p className="text-base text-[#1F2937]/80 leading-relaxed">
              Unlike conventional resorts that pave over farmland, every listing
              on RuralRoots is a working family farm, orchard, or craft
              homestead where hospitality supports sustainable agriculture.
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <Button asChild>
                <Link href="/farms">
                  <span>Explore Farm Stays</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/host">Partner as a Farmer Host</Link>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 relative aspect-[4/3] overflow-hidden rounded-3xl shadow-xl">
            <Image
              src="/images/exp-organic-farming.jpg"
              alt="Harvesting fresh organic tomatoes with village farmers"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Impact Metrics */}
      <section
        id="impact"
        className="py-16 bg-[#1B4332] text-white px-4 sm:px-6 lg:px-8"
      >
        <div className="mx-auto max-w-7xl grid grid-cols-2 lg:grid-cols-4 gap-8 text-center">
          {IMPACT_STATS.map((stat) => (
            <div key={stat.label} className="space-y-1.5">
              <p className="font-serif text-4xl sm:text-5xl font-bold text-[#52B788]">
                {stat.value}
              </p>
              <p className="text-sm text-[#D8F3DC] font-medium">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Pillars */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
          <div className="rounded-3xl bg-white p-7 border border-[#1B4332]/10 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-[#D8F3DC] text-[#1B4332] flex items-center justify-center">
              <HandHeart className="h-5 w-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Fair Direct Economics
            </h3>
            <p className="text-sm text-[#1F2937]/75 leading-relaxed">
              88% of stay and workshop revenue goes directly to farming families
              and local kitchen/craft collectives, reducing distress migration.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-7 border border-[#1B4332]/10 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-[#D8F3DC] text-[#1B4332] flex items-center justify-center">
              <Leaf className="h-5 w-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Ecological Stewardship
            </h3>
            <p className="text-sm text-[#1F2937]/75 leading-relaxed">
              We audit every partner homestead for water conservation, native seed
              preservation, and zero single-use plastics.
            </p>
          </div>

          <div className="rounded-3xl bg-white p-7 border border-[#1B4332]/10 space-y-3">
            <div className="h-11 w-11 rounded-2xl bg-[#D8F3DC] text-[#1B4332] flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Hospitality Standards
            </h3>
            <p className="text-sm text-[#1F2937]/75 leading-relaxed">
              Clean linen, hygienic farm-to-table kitchens, clear directions, and
              attentive safety checks ensure worry-free rural immersion.
            </p>
          </div>
        </div>
      </section>

      {/* Mission, Vision & Farmer Empowerment */}
      <section className="px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <div className="rounded-[2rem] bg-white border border-[#1B4332]/10 p-8 sm:p-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 relative aspect-[4/3] overflow-hidden rounded-3xl">
            <Image
              src="/images/exp-village-cooking.jpg"
              alt="Village hosts preparing traditional farm-to-table meals"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="rounded-2xl bg-[#F8F5EC] p-6 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                Our Mission
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
                Dignified Livelihoods Through Slow Travel
              </h3>
              <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                Empower smallholder farmers and rural women&apos;s collectives to
                earn resilient secondary income by sharing their land, harvests,
                and culinary heritage.
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F5EC] p-6 space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                Our Vision
              </p>
              <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
                1,000 Thriving Eco-Villages by 2030
              </h3>
              <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                Build India&apos;s most trusted regenerative agri-tourism
                network where every weekend getaway funds native seed banks and
                soil restoration.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
