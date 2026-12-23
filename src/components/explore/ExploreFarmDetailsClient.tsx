"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  MapPin,
  Sprout,
  ShieldCheck,
  User,
  Droplets,
  Maximize2,
  Wheat,
  Calendar,
  AlertCircle,
  BedDouble,
  DoorOpen,
  Users,
  Clock,
} from "lucide-react";
import { exploreApi, ExploreFarmItem } from "@/lib/api/exploreApi";
import { stayApi, StayRecord } from "@/lib/api/stayApi";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FarmBookingSection } from "@/components/booking/FarmBookingSection";
import { FarmReviewsSection } from "@/components/reviews/FarmReviewsSection";
import { ApiClientError } from "@/lib/api/authApi";
import { formatCurrency } from "@/lib/utils";

export function ExploreFarmDetailsClient({ farmId }: { farmId: string }) {
  const [loading, setLoading] = useState(true);
  const [farm, setFarm] = useState<ExploreFarmItem | null>(null);
  const [stays, setStays] = useState<StayRecord[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!farmId) return;
    let active = true;
    Promise.all([
      exploreApi.getFarmById(farmId),
      stayApi.getPublicStaysByFarm(farmId).catch(() => ({ stays: [] })),
    ])
      .then(([res, stayRes]) => {
        if (!active) return;
        setFarm(res.farm);
        setStays(stayRes.stays || []);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Could not load farm details."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmId]);

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl space-y-6">
      <Button asChild variant="outline" size="sm">
        <Link href="/explore-farms">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Farm Exploration</span>
        </Link>
      </Button>

      {loading ? (
        <DashboardSkeleton />
      ) : error || !farm ? (
        <EmptyState
          icon={AlertCircle}
          title="Farm Details Unavailable"
          description={error || "This farm could not be found."}
          actionLabel="Browse Approved Farms"
          actionHref="/explore-farms"
        />
      ) : (
        <div className="space-y-8">
          <div className="overflow-hidden rounded-[2rem] bg-white border border-[#1B4332]/10 shadow-sm grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] bg-[#D8F3DC]/30">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={farm.farmImages[0] || "/images/farm-coorg.jpg"}
                alt={farm.farmName}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    <span>{farm.verificationStatus} Farm</span>
                  </Badge>
                  <Badge variant="cream">
                    <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
                    <span>{farm.farmingType || "Organic"}</span>
                  </Badge>
                </div>

                <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
                  {farm.farmName}
                </h1>

                <p className="text-sm text-[#1F2937]/75 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[#A47148] shrink-0" />
                  <span>
                    {farm.location.village}, {farm.location.district},{" "}
                    {farm.location.state}
                  </span>
                </p>

                <div className="grid grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
                    <span className="text-[#A47148] font-semibold block">
                      Farmer
                    </span>
                    <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                      <User className="h-3.5 w-3.5 text-[#52B788]" />
                      {farm.farmerName}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
                    <span className="text-[#A47148] font-semibold block">
                      Total Land Area
                    </span>
                    <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                      <Maximize2 className="h-3.5 w-3.5 text-[#52B788]" />
                      {farm.landArea} {farm.landAreaUnit}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
                    <span className="text-[#A47148] font-semibold block">
                      Soil & Irrigation
                    </span>
                    <span className="font-bold text-[#1B4332] mt-0.5 block">
                      {farm.soilType} · {farm.irrigationType}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
                    <span className="text-[#A47148] font-semibold block">
                      Water Sources
                    </span>
                    <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                      <Droplets className="h-3.5 w-3.5 text-[#52B788]" />
                      {farm.waterSources.join(", ")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Cultivated Crops
                </p>
                <div className="flex flex-wrap gap-2">
                  {farm.cultivatedCrops.map((crop) => (
                    <Badge key={crop} variant="cream">
                      {crop}
                    </Badge>
                  ))}
                </div>
                <div className="pt-2">
                  <Button asChild size="lg" className="w-full sm:w-auto">
                    <a href="#book-farm-visit">
                      <Calendar className="h-4 w-4 mr-2" />
                      Book Now
                    </a>
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332]">
              Farm Stay Accommodations
            </h2>

            {stays.length === 0 ? (
              <EmptyState
                icon={BedDouble}
                title="No overnight stays currently listed"
                description="This farm hosts day visits and agricultural experiences above."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {stays.map((stay) => (
                  <article
                    key={stay._id}
                    className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-52 bg-[#F8F5EC]">
                        {stay.images?.[0] ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={stay.images[0]}
                            alt={stay.stayName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                            <BedDouble className="h-12 w-12" />
                          </div>
                        )}
                        <div className="absolute top-3 left-3 flex gap-1.5">
                          <Badge variant="cream">{stay.stayType}</Badge>
                          <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                            Available
                          </Badge>
                        </div>
                        <div className="absolute bottom-3 right-3 rounded-full bg-[#1B4332]/90 px-3.5 py-1 text-xs font-bold text-white">
                          {formatCurrency(stay.pricePerNight)} / night
                        </div>
                      </div>

                      {stay.images?.length > 1 && (
                        <div className="flex gap-2 px-5 pt-3 overflow-x-auto">
                          {stay.images.slice(1, 5).map((imgUrl, idx) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={idx}
                              src={imgUrl}
                              alt={`${stay.stayName} ${idx + 2}`}
                              className="h-12 w-16 rounded-lg object-cover border border-[#1B4332]/10 shrink-0"
                            />
                          ))}
                        </div>
                      )}

                      <div className="p-5 space-y-3">
                        <h3 className="font-sans text-xl font-semibold text-[#1B4332]">
                          {stay.stayName}
                        </h3>
                        <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                          {stay.description}
                        </p>

                        <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F8F5EC] p-3 text-xs">
                          <div className="flex items-center gap-1.5 text-[#1B4332]">
                            <DoorOpen className="h-3.5 w-3.5 text-[#52B788]" />
                            <span className="font-semibold">
                              {stay.totalRooms}{" "}
                              {stay.totalRooms === 1 ? "Room" : "Rooms"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1B4332]">
                            <Users className="h-3.5 w-3.5 text-[#52B788]" />
                            <span className="font-semibold">
                              Up to {stay.maxGuests} Guests
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1F2937]/75">
                            <Clock className="h-3.5 w-3.5 text-[#A47148]" />
                            <span>Check-in: {stay.checkInTime}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1F2937]/75">
                            <Clock className="h-3.5 w-3.5 text-[#A47148]" />
                            <span>Check-out: {stay.checkOutTime}</span>
                          </div>
                        </div>

                        {stay.amenities?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {stay.amenities.map((amenity) => (
                              <Badge key={amenity} variant="cream">
                                {amenity}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-2">
                      <Button asChild className="w-full">
                        <a href="#book-farm-visit">
                          <Calendar className="h-4 w-4 mr-2" />
                          Book This Stay
                        </a>
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <FarmBookingSection farmId={farm._id} farmName={farm.farmName} />

          <FarmReviewsSection farmId={farm._id} />

          <section className="space-y-4">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332]">
              Available Produce From This Farm
            </h2>

            {farm.availableProduce.length === 0 ? (
              <EmptyState
                icon={Wheat}
                title="No approved produce listings currently available"
                description="Check back soon for upcoming seasonal harvests from this farm."
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {farm.availableProduce.map((crop) => (
                  <article
                    key={crop._id}
                    className="rounded-3xl bg-white border border-[#1B4332]/10 p-6 shadow-sm space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="cream">{crop.category}</Badge>
                      <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                        {crop.quality}
                      </Badge>
                    </div>

                    <h3 className="font-sans text-xl font-semibold text-[#1B4332]">
                      {crop.cropName}
                    </h3>

                    <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                      {crop.description}
                    </p>

                    <div className="rounded-2xl bg-[#F8F5EC] p-3.5 flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A47148] block">
                          Quantity
                        </span>
                        <span className="font-bold text-sm text-[#1B4332]">
                          {crop.quantity} {crop.quantityUnit}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#A47148] block">
                          Price
                        </span>
                        <span className="font-bold text-base text-[#1B4332]">
                          {formatCurrency(crop.expectedPrice)} {crop.priceUnit}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#1F2937]/65 flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                      <span>
                        Available from{" "}
                        {new Date(crop.availabilityDate).toLocaleDateString()}
                      </span>
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
