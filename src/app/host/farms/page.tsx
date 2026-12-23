"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { PlusCircle, MapPin, Star, Users, BedDouble, ArrowUpRight } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/useBookingStore";
import { DEMO_USERS } from "@/data/dashboardData";
import { formatCurrency } from "@/lib/utils";

export default function HostFarmsPage() {
  const hostFarms = useBookingStore((s) => s.hostFarms);
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const pendingCount = hostBookings.filter((b) => b.status === "pending").length;

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingCount)}
      headerBadge="Farm Listings"
      headerTitle="My Farm Listings"
      headerSubtitle="Manage your active homesteads, seasonal pricing, and farm experiences."
      headerActions={
        <Button asChild size="sm">
          <Link href="/host/farms/new">
            <PlusCircle className="h-4 w-4" />
            <span>Add New Farm</span>
          </Link>
        </Button>
      }
    >
      {hostFarms.length === 0 ? (
        <EmptyState
          icon={PlusCircle}
          title="No farm listings yet"
          description="List your first village homestead, orchard, or coffee estate to start welcoming travelers."
          actionLabel="Add New Farm"
          actionHref="/host/farms/new"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {hostFarms.map((farm) => (
            <article
              key={farm._id}
              className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col"
            >
              <div className="relative h-52 w-full">
                <Image
                  src={farm.image}
                  alt={farm.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover"
                />
                <div className="absolute top-3.5 left-3.5 flex gap-2">
                  <Badge className="bg-[#D8F3DC] text-[#1B4332]">Active</Badge>
                  <Badge className="bg-white/95 text-[#1B4332]">
                    {farm.sustainabilityBadge}
                  </Badge>
                </div>
              </div>

              <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#A47148] flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {farm.location}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1B4332]">
                      <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
                      {farm.rating.toFixed(1)} ({farm.reviewCount})
                    </span>
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
                    {farm.title}
                  </h3>
                  <p className="text-sm text-[#1F2937]/75 line-clamp-2">
                    {farm.shortDescription}
                  </p>

                  <div className="flex items-center gap-4 pt-1 text-xs text-[#1F2937]/70">
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#52B788]" />
                      Up to {farm.maxGuests} guests
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="h-3.5 w-3.5 text-[#52B788]" />
                      {farm.bedrooms} rooms
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#1B4332]/10 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[#A47148] font-semibold">
                      Nightly Rate
                    </p>
                    <p className="font-serif text-lg font-bold text-[#1B4332]">
                      {formatCurrency(farm.pricePerNight)}
                      <span className="text-xs font-normal text-[#1F2937]/60">
                        {" "}
                        / night
                      </span>
                    </p>
                  </div>

                  <Button asChild size="sm" variant="outline">
                    <Link href={`/farms/${farm._id}`}>
                      <span>Preview Public Page</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
