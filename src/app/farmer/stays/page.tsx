"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BedDouble,
  PlusCircle,
  Edit3,
  Trash2,
  Users,
  DoorOpen,
  IndianRupee,
  CalendarCheck,
  Clock,
  Power,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { EmptyState } from "@/components/common/EmptyState";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  stayApi,
  StayDashboardStats,
  StayRecord,
} from "@/lib/api/stayApi";
import { formatCurrency } from "@/lib/utils";

function ManageStaysContent() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [stays, setStays] = useState<StayRecord[]>([]);
  const [stats, setStats] = useState<StayDashboardStats>({
    totalStays: 0,
    availableStays: 0,
    totalRooms: 0,
    averagePrice: 0,
    totalFarmBookings: 0,
    confirmedBookings: 0,
    pendingBookings: 0,
  });
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadStays = useCallback(async () => {
    try {
      const res = await stayApi.getMyStays();
      setStays(res.stays || []);
      setStats(res.stats);
    } catch (err) {
      toast({
        title: "Could Not Load Farm Stays",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Please complete your farmer profile first.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    stayApi
      .getMyStays()
      .then((res) => {
        if (!active) return;
        setStays(res.stays || []);
        setStats(res.stats);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Farm Stays",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Please complete your farmer profile first.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleToggleAvailability = async (stay: StayRecord) => {
    setBusyId(stay._id);
    try {
      const res = await stayApi.toggleAvailability(stay._id, !stay.isAvailable);
      setStays((prev) =>
        prev.map((item) =>
          item._id === stay._id
            ? { ...item, isAvailable: res.stay.isAvailable }
            : item
        )
      );
      setStats((prev) => ({
        ...prev,
        availableStays: res.stay.isAvailable
          ? prev.availableStays + 1
          : Math.max(0, prev.availableStays - 1),
      }));
      toast({
        title: res.stay.isAvailable ? "Stay Enabled" : "Stay Disabled",
        description: res.message,
      });
    } catch (err) {
      toast({
        title: "Update Failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not update stay availability.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (stay: StayRecord) => {
    if (!window.confirm(`Delete "${stay.stayName}"? This cannot be undone.`)) {
      return;
    }
    setBusyId(stay._id);
    try {
      await stayApi.deleteStay(stay._id);
      toast({
        title: "Stay Deleted",
        description: `"${stay.stayName}" has been removed.`,
      });
      await loadStays();
    } catch (err) {
      toast({
        title: "Delete Failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not delete stay.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Accommodation"
      headerTitle="Manage Farm Stays"
      headerSubtitle="Create, edit, and manage cottages, farmhouses, tents, and guest rooms across your farms."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farmer/stays/add">
            <PlusCircle className="h-4 w-4" />
            <span>Add Farm Stay</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatsCard
              label="Total Stays"
              value={stats.totalStays}
              helper={`${stats.availableStays} available for booking`}
              icon={BedDouble}
            />
            <StatsCard
              label="Total Rooms"
              value={stats.totalRooms}
              helper="Across all accommodations"
              icon={DoorOpen}
            />
            <StatsCard
              label="Avg. Nightly Rate"
              value={formatCurrency(stats.averagePrice)}
              helper="Per night average"
              icon={IndianRupee}
            />
            <StatsCard
              label="Farm Bookings"
              value={stats.totalFarmBookings}
              helper={`${stats.confirmedBookings} confirmed · ${stats.pendingBookings} pending`}
              icon={CalendarCheck}
            />
          </div>

          {stays.length === 0 ? (
            <EmptyState
              icon={BedDouble}
              title="No farm stays added yet"
              description="Add a cottage, farmhouse, tent, mud house, or guest room to start hosting overnight guests."
              actionLabel="Add First Farm Stay"
              onAction={() => {
                router.push("/farmer/stays/add");
              }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stays.map((stay) => {
                const farmRef =
                  typeof stay.farmId === "object" ? stay.farmId : null;
                const bookingStats = stay.farmBookingStats;

                return (
                  <article
                    key={stay._id}
                    className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-48 bg-[#F8F5EC]">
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
                        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                          <Badge variant="cream">{stay.stayType}</Badge>
                          <Badge
                            className={
                              stay.isAvailable
                                ? "bg-[#D8F3DC] text-[#1B4332]"
                                : "bg-red-100 text-red-800"
                            }
                          >
                            {stay.isAvailable ? "Available" : "Unavailable"}
                          </Badge>
                        </div>
                        <div className="absolute bottom-3 right-3 rounded-full bg-[#1B4332]/90 px-3 py-1 text-xs font-bold text-white">
                          {formatCurrency(stay.pricePerNight)} / night
                        </div>
                      </div>

                      <div className="p-5 space-y-3">
                        <div>
                          <h2 className="font-sans text-lg font-bold text-[#1B4332]">
                            {stay.stayName}
                          </h2>
                          {farmRef && (
                            <p className="text-xs text-[#A47148] font-medium mt-0.5">
                              {farmRef.farmName}
                              {farmRef.location?.district
                                ? ` · ${farmRef.location.district}, ${farmRef.location.state}`
                                : ""}
                            </p>
                          )}
                        </div>

                        <p className="text-sm text-[#1F2937]/75 line-clamp-2">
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
                            <span>In: {stay.checkInTime}</span>
                          </div>
                          <div className="flex items-center gap-1.5 text-[#1F2937]/75">
                            <Clock className="h-3.5 w-3.5 text-[#A47148]" />
                            <span>Out: {stay.checkOutTime}</span>
                          </div>
                        </div>

                        {stay.amenities?.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {stay.amenities.slice(0, 5).map((amenity) => (
                              <Badge key={amenity} variant="cream">
                                {amenity}
                              </Badge>
                            ))}
                            {stay.amenities.length > 5 && (
                              <Badge variant="cream">
                                +{stay.amenities.length - 5} more
                              </Badge>
                            )}
                          </div>
                        )}

                        {bookingStats && (
                          <p className="text-[11px] text-[#1F2937]/65">
                            Farm bookings: {bookingStats.confirmed} confirmed ·{" "}
                            {bookingStats.pending} pending
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="px-5 pb-5 pt-3 border-t border-[#1B4332]/10 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={stay.isAvailable ? "outline" : "default"}
                        disabled={busyId === stay._id}
                        onClick={() => handleToggleAvailability(stay)}
                      >
                        <Power className="h-3.5 w-3.5" />
                        <span>{stay.isAvailable ? "Disable" : "Enable"}</span>
                      </Button>

                      <Button asChild size="sm" variant="outline">
                        <Link href={`/farmer/stays/add?edit=${stay._id}`}>
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                      </Button>

                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busyId === stay._id}
                        onClick={() => handleDelete(stay)}
                        className="text-red-600 border-red-200 hover:bg-red-50 ml-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function ManageStaysPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <ManageStaysContent />
    </ProtectedRoute>
  );
}
