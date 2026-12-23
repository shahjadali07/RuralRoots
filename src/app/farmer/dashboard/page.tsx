"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Sprout,
  Wheat,
  CheckCircle2,
  Clock,
  PlusCircle,
  PackagePlus,
  AlertCircle,
  ArrowRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  CropListingRecord,
  farmerApi,
  FarmRecord,
} from "@/lib/api/farmerApi";

function FarmerDashboardContent() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [profileCompleted, setProfileCompleted] = useState(false);
  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [crops, setCrops] = useState<CropListingRecord[]>([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      farmerApi.getProfile(),
      farmerApi.getMyFarms(),
      farmerApi.getMyCrops(),
    ])
      .then(([profRes, farmsRes, cropsRes]) => {
        if (!active) return;
        setProfileCompleted(Boolean(profRes.profile?.profileCompleted));
        setFarms(farmsRes.farms);
        setCrops(cropsRes.crops);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const approvedListings = crops.filter(
    (c) => c.listingStatus === "Approved"
  ).length;
  const pendingListings = crops.filter(
    (c) => c.listingStatus === "Pending Approval"
  ).length;

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Farmer Workspace"
      headerTitle={`Namaste, ${user?.name || "Farmer"}!`}
      headerSubtitle="Manage your farmer profile, registered farms, and marketplace crop listings."
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/farmer/farms/add">
              <PlusCircle className="h-4 w-4" />
              <span>Register Farm</span>
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/farmer/crops/add">
              <PackagePlus className="h-4 w-4" />
              <span>Add Crop</span>
            </Link>
          </Button>
        </div>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Profile Completion Indicator */}
          <div className="rounded-3xl bg-white p-5 sm:p-6 border border-[#1B4332]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              {profileCompleted ? (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
                  <AlertCircle className="h-5 w-5" />
                </div>
              )}
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="font-sans text-base font-semibold text-[#1B4332]">
                    Farmer Profile Status
                  </h2>
                  <Badge
                    className={
                      profileCompleted
                        ? "bg-[#D8F3DC] text-[#1B4332]"
                        : "bg-amber-100 text-amber-800"
                    }
                  >
                    {profileCompleted ? "100% Complete" : "Incomplete"}
                  </Badge>
                </div>
                <p className="text-xs text-[#1F2937]/70 mt-1">
                  {profileCompleted
                    ? "Your farmer profile is complete and verified for farm & crop submissions."
                    : "Complete your farmer profile before registering farms or publishing crops."}
                </p>
              </div>
            </div>

            <Button asChild size="sm" variant={profileCompleted ? "outline" : "default"}>
              <Link href="/farmer/profile">
                <span>{profileCompleted ? "Edit Profile" : "Complete Profile"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {/* KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatsCard
              label="Registered Farms"
              value={farms.length}
              helper={`${farms.filter((f) => f.verificationStatus === "Approved").length} approved`}
              icon={Sprout}
              accent="forest"
            />
            <StatsCard
              label="Total Crop Listings"
              value={crops.length}
              helper="Across all farms"
              icon={Wheat}
              accent="sage"
            />
            <StatsCard
              label="Approved Listings"
              value={approvedListings}
              helper="Live in marketplace"
              icon={CheckCircle2}
              accent="earth"
            />
            <StatsCard
              label="Pending Listings"
              value={pendingListings}
              helper="Awaiting admin review"
              icon={Clock}
              accent="cream"
            />
          </div>

          {/* Recent Farms & Crops Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-lg font-semibold text-[#1B4332]">
                  My Registered Farms
                </h3>
                <Link
                  href="/farmer/farms"
                  className="text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  View all →
                </Link>
              </div>

              {farms.length === 0 ? (
                <EmptyState
                  icon={Sprout}
                  title="No farms registered yet"
                  description="Register your first farm to start publishing verified crops."
                  actionLabel="Register Farm"
                  actionHref="/farmer/farms/add"
                />
              ) : (
                <div className="space-y-3">
                  {farms.slice(0, 3).map((farm) => (
                    <div
                      key={farm._id}
                      className="rounded-2xl bg-[#F8F5EC] p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#1B4332]">
                          {farm.farmName}
                        </p>
                        <p className="text-xs text-[#1F2937]/65">
                          {farm.location.village}, {farm.location.district} ·{" "}
                          {farm.landArea} {farm.landAreaUnit}
                        </p>
                      </div>
                      <Badge
                        className={
                          farm.verificationStatus === "Approved"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : farm.verificationStatus === "Rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {farm.verificationStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-lg font-semibold text-[#1B4332]">
                  Recent Crop Listings
                </h3>
                <Link
                  href="/farmer/crops"
                  className="text-xs font-semibold text-[#1B4332] hover:underline"
                >
                  View all →
                </Link>
              </div>

              {crops.length === 0 ? (
                <EmptyState
                  icon={Wheat}
                  title="No crop listings yet"
                  description="List your harvested produce from any registered farm."
                  actionLabel="Add Crop Listing"
                  actionHref="/farmer/crops/add"
                />
              ) : (
                <div className="space-y-3">
                  {crops.slice(0, 3).map((crop) => (
                    <div
                      key={crop._id}
                      className="rounded-2xl bg-[#F8F5EC] p-4 flex items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-semibold text-sm text-[#1B4332]">
                          {crop.cropName}
                        </p>
                        <p className="text-xs text-[#1F2937]/65">
                          {crop.quantity} {crop.quantityUnit} · ₹
                          {crop.expectedPrice} {crop.priceUnit}
                        </p>
                      </div>
                      <Badge
                        className={
                          crop.listingStatus === "Approved"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : crop.listingStatus === "Rejected"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {crop.listingStatus}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerDashboardContent />
    </ProtectedRoute>
  );
}
