"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PackagePlus,
  Wheat,
  Calendar,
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
import {
  CropListingRecord,
  CropListingStatus,
  farmerApi,
} from "@/lib/api/farmerApi";
import { cn, formatCurrency } from "@/lib/utils";

const STATUS_TABS: ("all" | CropListingStatus)[] = [
  "all",
  "Pending Approval",
  "Approved",
  "Draft",
  "Rejected",
  "Sold Out",
];

function FarmerCropsContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"all" | CropListingStatus>(
    "all"
  );
  const [crops, setCrops] = useState<CropListingRecord[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<CropListingRecord | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    farmerApi
      .getMyCrops(statusFilter)
      .then((res) => {
        if (active) setCrops(res.crops);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Crops",
          description:
            err instanceof ApiClientError ? err.message : "Could not load crops.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, toast]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await farmerApi.deleteCrop(deleteTarget._id);
      setCrops((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      toast({
        title: "Crop Listing Deleted",
        description: `${deleteTarget.cropName} has been removed.`,
        variant: "info",
      });
      setDeleteTarget(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not delete listing.",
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
      headerBadge="Marketplace Produce"
      headerTitle="My Crop Listings"
      headerSubtitle="Track admin approval status, update prices or quantities, and manage drafts."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farmer/crops/add">
            <PackagePlus className="h-4 w-4" />
            <span>Add Crop Listing</span>
          </Link>
        </Button>
      }
    >
      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 border border-[#1B4332]/10 shadow-xs">
        {STATUS_TABS.map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={cn(
              "rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer capitalize",
              statusFilter === status
                ? "bg-[#1B4332] text-white"
                : "text-[#1F2937]/75 hover:bg-[#F8F5EC]"
            )}
          >
            {status === "all" ? "All Listings" : status}
          </button>
        ))}
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : crops.length === 0 ? (
        <EmptyState
          icon={Wheat}
          title="No crop listings found"
          description="Publish your harvested produce from any registered farm to reach buyers once approved."
          actionLabel="Add Crop Listing"
          actionHref="/farmer/crops/add"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {crops.map((crop) => {
            const farmName =
              typeof crop.farmId === "object" ? crop.farmId.farmName : "Farm";
            return (
              <article
                key={crop._id}
                className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col justify-between"
              >
                <div>
                  {crop.images[0] && (
                    <div className="relative h-44 w-full bg-[#D8F3DC]/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={crop.images[0]}
                        alt={crop.cropName}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}

                  <div className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="cream">{crop.category}</Badge>
                      <Badge
                        className={
                          crop.listingStatus === "Approved"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : crop.listingStatus === "Rejected"
                              ? "bg-red-100 text-red-700"
                              : crop.listingStatus === "Sold Out"
                                ? "bg-gray-100 text-gray-700"
                                : "bg-amber-100 text-amber-800"
                        }
                      >
                        {crop.listingStatus}
                      </Badge>
                    </div>

                    <div>
                      <h2 className="font-sans text-xl font-semibold text-[#1B4332]">
                        {crop.cropName}
                      </h2>
                      <p className="text-xs text-[#A47148] font-medium mt-0.5">
                        From {farmName} · {crop.quality}
                      </p>
                    </div>

                    <p className="text-sm text-[#1F2937]/75 line-clamp-2">
                      {crop.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F8F5EC] p-3 text-xs">
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Available Quantity
                        </span>
                        <span className="font-bold text-[#1B4332]">
                          {crop.quantity} {crop.quantityUnit}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Expected Price
                        </span>
                        <span className="font-bold text-[#1B4332]">
                          {formatCurrency(crop.expectedPrice)} {crop.priceUnit}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 text-xs text-[#1F2937]/65">
                      <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                      <span>
                        Harvest: {new Date(crop.harvestDate).toLocaleDateString()} ·
                        Available:{" "}
                        {new Date(crop.availabilityDate).toLocaleDateString()}
                      </span>
                    </div>

                    {crop.listingStatus === "Rejected" &&
                      crop.rejectionReason && (
                        <div className="rounded-2xl bg-red-50 border border-red-200 p-3 text-xs text-red-800 flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" />
                          <span>
                            <strong>Rejection Reason:</strong>{" "}
                            {crop.rejectionReason}
                          </span>
                        </div>
                      )}
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-[#1B4332]/10 flex items-center justify-end gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/farmer/crops/add?edit=${crop._id}`}>
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </Link>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleteTarget(crop)}
                    className="border-red-200 text-red-700 hover:bg-red-50"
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

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.cropName || "Crop Listing"}?`}
        description="This action permanently removes the crop listing from your portfolio and the marketplace."
        deleting={deleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardShell>
  );
}

export default function FarmerCropsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerCropsContent />
    </ProtectedRoute>
  );
}
