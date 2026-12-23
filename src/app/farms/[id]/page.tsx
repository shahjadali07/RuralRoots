import React, { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MapPin,
  Star,
  Leaf,
  Users,
  BedDouble,
  Check,
  ArrowLeft,
  Wifi,
  Utensils,
  Flame,
  Sun,
  Bike,
  Car,
  Sparkles,
  Clock,
  Info,
} from "lucide-react";
import {
  FARM_LOCATIONS,
  FARM_REVIEWS,
  FARM_STAYS,
  RURAL_EXPERIENCES,
} from "@/data/mockData";
import { Badge } from "@/components/ui/badge";
import { FarmBookingCard } from "@/components/farms/FarmBookingCard";
import { FarmGallery } from "@/components/farms/FarmGallery";
import { FarmLocationMap } from "@/components/farms/FarmLocationMap";
import { FarmHostInquiry } from "@/components/farms/FarmHostInquiry";
import { FarmHeaderActions } from "@/components/farms/FarmHeaderActions";
import { MongoFarmDetailsClient } from "@/components/farms/MongoFarmDetailsClient";
import { formatCurrency } from "@/lib/utils";

const AMENITY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "Organic Meals": Utensils,
  "Wi-Fi": Wifi,
  "Woodfire Hearth": Flame,
  "Private Veranda": Sun,
  Bicycles: Bike,
  Parking: Car,
};

export async function generateStaticParams() {
  return FARM_STAYS.map((farm) => ({ id: farm.slug }));
}

async function FarmDetailsContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const farm = FARM_STAYS.find(
    (item) => item.slug === id || item._id === id
  );

  if (!farm) {
    if (/^[0-9a-fA-F]{24}$/.test(id)) {
      return <MongoFarmDetailsClient farmId={id} />;
    }
    notFound();
  }

  const locationMeta = FARM_LOCATIONS[farm._id] ?? {
    coordinates: "20.5937° N, 78.9629° E",
    elevation: "650 m above sea level",
    nearestTown: `${farm.region} Town (12 km)`,
    nearestTransit: `Regional Rail & Bus Hub`,
    neighborhoodSummary: `Situated in ${farm.location}, ${farm.state}, surrounded by family-tended farms and village trails.`,
  };

  const reviews = FARM_REVIEWS[farm._id] ?? [];
  const offeredExperiences = RURAL_EXPERIENCES.filter((exp) =>
    farm.activities.includes(exp.title)
  );

  const ratingMetrics = [
    { label: "Cleanliness", score: 4.9 },
    { label: "Farm-to-Table Food", score: 5.0 },
    { label: "Rural Authenticity", score: 4.95 },
    { label: "Host Warmth", score: 4.98 },
  ];

  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
      {/* Breadcrumb */}
      <Link
        href="/farms"
        className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#52B788] transition-colors mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Explore Farms</span>
      </Link>

      {/* Farm Name, Location, Ratings & Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{farm.farmType}</Badge>
            <Badge variant="earth">{farm.sustainabilityBadge}</Badge>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] text-[#1B4332] leading-[1.15]">
            {farm.title}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#1F2937]/80">
            <a
              href="#reviews"
              className="inline-flex items-center gap-1.5 font-semibold text-[#1B4332] hover:underline"
            >
              <Star className="h-4 w-4 fill-[#A47148] text-[#A47148]" />
              <span>{farm.rating.toFixed(2)}</span>
              <span className="font-normal text-[#1F2937]/65">
                ({farm.reviewCount} reviews)
              </span>
            </a>

            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#A47148]" />
              <span>
                {farm.location}, {farm.state}
              </span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#52B788]" />
              <span>Up to {farm.maxGuests} guests</span>
            </span>

            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="h-4 w-4 text-[#52B788]" />
              <span>{farm.bedrooms} bedrooms</span>
            </span>
          </div>
        </div>

        <FarmHeaderActions farmId={farm._id} title={farm.title} />
      </div>

      {/* Large Image Gallery */}
      <div className="mb-12">
        <FarmGallery title={farm.title} images={farm.gallery} />
      </div>

      {/* Main Content + Sticky Booking Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-7 space-y-10">
          {/* Host Information */}
          <FarmHostInquiry host={farm.host} farmTitle={farm.title} />

          {/* Property Description & Highlights */}
          <section className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332]">
              About This Homestead
            </h2>
            <p className="text-base leading-relaxed text-[#1F2937]/85">
              {farm.fullDescription}
            </p>

            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 space-y-3">
              <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                Stay Highlights
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {farm.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[#1F2937]"
                  >
                    <Leaf className="h-4 w-4 text-[#52B788] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Available Amenities */}
          <section className="space-y-4 pt-2 border-t border-[#1B4332]/10">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Available Amenities
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {farm.amenities.map((amenity) => {
                const Icon = AMENITY_ICONS[amenity] ?? Check;
                return (
                  <div
                    key={amenity}
                    className="flex items-center gap-3 rounded-2xl bg-white p-4 border border-[#1B4332]/10"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#D8F3DC]/70 text-[#1B4332]">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-medium text-[#1F2937]">
                      {amenity}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Activities Offered */}
          <section className="space-y-4 pt-2 border-t border-[#1B4332]/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                  Activities Offered
                </h2>
                <p className="text-sm text-[#1F2937]/70 mt-1">
                  Pair your stay with immersive agricultural & craft sessions led
                  by village hosts.
                </p>
              </div>
              <Link
                href="/experiences"
                className="text-xs font-semibold text-[#1B4332] hover:text-[#52B788]"
              >
                Explore all experiences →
              </Link>
            </div>

            {/* Included Stay Activities */}
            <div className="rounded-3xl bg-[#D8F3DC]/40 p-5 border border-[#1B4332]/10 space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
                Complimentary With Your Stay
              </p>
              <div className="flex flex-wrap gap-3">
                {farm.includedExperiences.map((inc) => (
                  <span
                    key={inc}
                    className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#1B4332] shadow-xs"
                  >
                    <Check className="h-3.5 w-3.5 text-[#52B788]" />
                    {inc}
                  </span>
                ))}
              </div>
            </div>

            {/* Bookable Rural Experiences */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {offeredExperiences.map((exp) => (
                <div
                  key={exp._id}
                  className="flex gap-4 rounded-2xl bg-white p-4 border border-[#1B4332]/10"
                >
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                    <Image
                      src={exp.image}
                      alt={exp.title}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-serif text-base font-semibold text-[#1B4332] truncate">
                        {exp.title}
                      </h3>
                      <span className="text-xs font-bold text-[#1B4332] shrink-0">
                        {formatCurrency(exp.pricePerPerson)}
                      </span>
                    </div>
                    <p className="text-xs text-[#1F2937]/70 line-clamp-2">
                      {exp.tagline}
                    </p>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A47148]">
                      <Clock className="h-3 w-3" />
                      {exp.duration}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Pricing Information */}
          <section className="space-y-4 pt-2 border-t border-[#1B4332]/10">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Pricing & Stay Policy
            </h2>
            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Nightly Rate
                </p>
                <p className="font-serif text-2xl font-bold text-[#1B4332] mt-1">
                  {formatCurrency(farm.pricePerNight)}
                </p>
                <p className="text-xs text-[#1F2937]/70 mt-1">
                  Includes cottage for 2 & farm breakfast
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Check-in / Out
                </p>
                <p className="text-sm font-semibold text-[#1B4332] mt-1.5">
                  1:00 PM · 11:00 AM
                </p>
                <p className="text-xs text-[#1F2937]/70 mt-1">
                  Flexible early harvest arrival on request
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Cancellation
                </p>
                <p className="text-sm font-semibold text-[#52B788] mt-1.5">
                  Free up to 48 hrs prior
                </p>
                <p className="text-xs text-[#1F2937]/70 mt-1 flex items-center gap-1">
                  <Info className="h-3.5 w-3.5 shrink-0" />
                  100% transparent farmer payout
                </p>
              </div>
            </div>
          </section>

          {/* Location Map Placeholder */}
          <section className="space-y-4 pt-2 border-t border-[#1B4332]/10">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Where You&apos;ll Stay
            </h2>
            <FarmLocationMap
              location={farm.location}
              state={farm.state}
              meta={locationMeta}
            />
          </section>

          {/* Guest Reviews */}
          <section
            id="reviews"
            className="space-y-6 pt-2 border-t border-[#1B4332]/10"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1B4332] text-white font-serif text-xl font-bold">
                  {farm.rating.toFixed(1)}
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    Guest Reviews
                  </h2>
                  <p className="text-xs text-[#1F2937]/70">
                    Based on {farm.reviewCount} verified farm stays
                  </p>
                </div>
              </div>
            </div>

            {/* Category Breakdown Bars */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-3xl bg-white p-6 border border-[#1B4332]/10">
              {ratingMetrics.map((metric) => (
                <div key={metric.label} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-[#1B4332]">
                    <span>{metric.label}</span>
                    <span>{metric.score.toFixed(2)}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#D8F3DC]">
                    <div
                      className="h-2 rounded-full bg-[#1B4332]"
                      style={{ width: `${(metric.score / 5) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Individual Reviews */}
            <div className="space-y-4">
              {reviews.map((review) => (
                <article
                  key={review._id}
                  className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                        {review.guestName}
                      </h3>
                      <p className="text-xs text-[#A47148] font-medium">
                        {review.guestOrigin} · {review.visitDate}
                      </p>
                    </div>
                    <Badge variant="cream">
                      <Sparkles className="h-3 w-3 text-[#52B788]" />
                      {review.stayHighlight}
                    </Badge>
                  </div>

                  <p className="text-sm text-[#1F2937]/85 leading-relaxed">
                    &ldquo;{review.comment}&rdquo;
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Booking Card */}
        <aside className="lg:col-span-5">
          <FarmBookingCard farm={farm} />
        </aside>
      </div>
    </div>
  );
}

export default function FarmDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="pt-32 pb-20 text-center text-sm text-[#1B4332]">
          Loading farmstay details...
        </div>
      }
    >
      <FarmDetailsContent params={params} />
    </Suspense>
  );
}
