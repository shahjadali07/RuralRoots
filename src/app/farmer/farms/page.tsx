"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PlusCircle,
  MapPin,
  Droplets,
  Sprout,
  Pencil,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ConfirmDeleteDialog } from "@/components/farmer/ConfirmDeleteDialog";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { farmerApi, FarmRecord } from "@/lib/api/farmerApi";

function FarmerFarmsContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<FarmRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    farmerApi
      .getMyFarms()
      .then((res) => {
        if (active) setFarms(res.farms);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Farms",
          description:
            err instanceof ApiClientError ? err.message : "Could not load farms.",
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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await farmerApi.deleteFarm(deleteTarget._id);
      setFarms((prev) => prev.filter((f) => f._id !== deleteTarget._id));
      toast({
        title: "Farm Deleted",
        description: `${deleteTarget.farmName} and its crop listings were removed.`,
        variant: "info",
      });
      setDeleteTarget(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not delete farm.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Farm Management"
      headerTitle="My Registered Farms"
      headerSubtitle="View verification status, edit farm details, or register a new farm."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farmer/farms/add">
            <PlusCircle className="h-4 w-4" />
            <span>Add New Farm</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : farms.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No farms registered yet"
          description="Register your first farm with soil, irrigation, and crop details for admin verification."
          actionLabel="Register Your First Farm"
          actionHref="/farmer/farms/add"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {farms.map((farm) => (
            <article
              key={farm._id}
              className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col justify-between"
            >
              <div>
                {farm.farmImages[0] ? (
                  <div className="relative h-48 w-full bg-[#D8F3DC]/40">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={farm.farmImages[0]}
                      alt={farm.farmName}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute top-3.5 left-3.5">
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
                  </div>
                ) : (
                  <div className="p-5 pb-0 flex justify-between items-center">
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
                )}

                <div className="p-6 space-y-3">
                  <div>
                    <h2 className="font-sans text-xl font-semibold text-[#1B4332]">
                      {farm.farmName}
                    </h2>
                    <p className="text-xs text-[#1F2937]/70 flex items-center gap-1 mt-1">
                      <MapPin className="h-3.5 w-3.5 text-[#A47148] shrink-0" />
                      <span>
                        {farm.location.village}, {farm.location.district},{" "}
                        {farm.location.state}
                      </span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-[#F8F5EC] rounded-2xl p-3">
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Land Area
                      </span>
                      <span className="text-[#1B4332] font-semibold">
                        {farm.landArea} {farm.landAreaUnit}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Soil & Irrigation
                      </span>
                      <span className="text-[#1B4332] font-semibold">
                        {farm.soilType} · {farm.irrigationType}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="inline-flex items-center gap-1 text-[#1B4332] font-medium mr-1">
                      <Droplets className="h-3.5 w-3.5 text-[#52B788]" />
                      {farm.waterSources.join(", ")}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {farm.cultivatedCrops.map((crop) => (
                      <Badge key={crop} variant="cream">
                        {crop}
                      </Badge>
                    ))}
                  </div>

                  {farm.verificationStatus === "Rejected" &&
                    farm.rejectionReason && (
                      <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                        <span>
                          <strong>Rejection Reason:</strong>{" "}
                          {farm.rejectionReason}
                        </span>
                      </div>
                    )}
                </div>
              </div>

              <div className="px-6 py-4 border-t border-[#1B4332]/10 flex items-center justify-end gap-2">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/farmer/farms/add?edit=${farm._id}`}>
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Link>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setDeleteTarget(farm)}
                  className="border-red-200 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.farmName || "Farm"}?`}
        description="Deleting this farm will permanently remove the farm record and any crop listings linked to it."
        deleting={deleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardShell>
  );
}

export default function FarmerFarmsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerFarmsContent />
    </ProtectedRoute>
  );
}
