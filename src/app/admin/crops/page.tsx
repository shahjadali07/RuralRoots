"use client";

import React, { useEffect, useState } from "react";
import {
  Sprout,
  Wheat,
  Users,
  ShieldCheck,
  Check,
  X,
  Calendar,
  Loader2,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { CropListingRecord, farmerApi } from "@/lib/api/farmerApi";
import { cn, formatCurrency } from "@/lib/utils";

function AdminCropsContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("Pending Approval");
  const [crops, setCrops] = useState<CropListingRecord[]>([]);

  const [rejectTarget, setRejectTarget] = useState<CropListingRecord | null>(
    null
  );
  const [rejectionReason, setRejectionReason] = useState("");
  const [actingId, setActingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    farmerApi
      .adminGetCrops(statusFilter)
      .then((res) => {
        if (active) setCrops(res.crops);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Crops",
          description:
            err instanceof ApiClientError ? err.message : "Could not load queue.",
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

  const handleApprove = async (crop: CropListingRecord) => {
    setActingId(crop._id);
    try {
      const res = await farmerApi.adminApproveCrop(crop._id);
      setCrops((prev) =>
        statusFilter === "Pending Approval"
          ? prev.filter((c) => c._id !== crop._id)
          : prev.map((c) => (c._id === crop._id ? res.crop : c))
      );
      toast({
        title: "Crop Listing Approved",
        description: `${crop.cropName} is now visible in the buyer marketplace.`,
      });
    } catch (err) {
      toast({
        title: "Approval Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not approve crop.",
        variant: "error",
      });
    } finally {
      setActingId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectionReason.trim().length < 5) {
      toast({
        title: "Rejection Reason Required",
        description: "Please enter at least 5 characters.",
        variant: "error",
      });
      return;
    }

    setActingId(rejectTarget._id);
    try {
      const res = await farmerApi.adminRejectCrop(
        rejectTarget._id,
        rejectionReason.trim()
      );
      setCrops((prev) =>
        statusFilter === "Pending Approval"
          ? prev.filter((c) => c._id !== rejectTarget._id)
          : prev.map((c) => (c._id === rejectTarget._id ? res.crop : c))
      );
      toast({
        title: "Crop Listing Rejected",
        description: `Feedback sent for ${rejectTarget.cropName}.`,
        variant: "info",
      });
      setRejectTarget(null);
      setRejectionReason("");
    } catch (err) {
      toast({
        title: "Rejection Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not reject crop.",
        variant: "error",
      });
    } finally {
      setActingId(null);
    }
  };

  const navItems: SidebarNavItem[] = [
    { label: "Farm Verification", href: "/admin/farms", icon: Sprout },
    { label: "Crop Approvals", href: "/admin/crops", icon: Wheat, exact: true },
    { label: "User Management", href: "/dashboard/admin", icon: Users },
    { label: "Platform Overview", href: "/admin", icon: ShieldCheck },
  ];

  return (
    <DashboardShell
      portalTitle="Admin Verification"
      portalSubtitle={user?.email || "Admin"}
      navItems={navItems}
      headerBadge="Marketplace Moderation"
      headerTitle="Crop Listing Approval Queue"
      headerSubtitle="Review farmer crop submissions before they appear in the public buyer marketplace."
    >
      <div className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 border border-[#1B4332]/10 shadow-xs">
        {["Pending Approval", "Approved", "Rejected", "all"].map((status) => (
          <button
            key={status}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={cn(
              "rounded-2xl px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              statusFilter === status
                ? "bg-[#1B4332] text-white"
                : "text-[#1F2937]/75 hover:bg-[#F8F5EC]"
            )}
          >
            {status === "all" ? "All Crops" : status}
          </button>
        ))}
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : crops.length === 0 ? (
        <EmptyState
          icon={Wheat}
          title="No crop listings in this queue"
          description="All crop listings matching this filter have been reviewed."
        />
      ) : (
        <div className="space-y-4">
          {crops.map((crop) => {
            const farmer =
              typeof crop.farmerId === "object" ? crop.farmerId : null;
            const farm = typeof crop.farmId === "object" ? crop.farmId : null;
            return (
              <article
                key={crop._id}
                className="rounded-3xl bg-white border border-[#1B4332]/10 p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-sans text-lg font-bold text-[#1B4332]">
                      {crop.cropName}
                    </h2>
                    <Badge variant="cream">{crop.category}</Badge>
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

                  <p className="text-xs font-medium text-[#1B4332]">
                    {farmer ? `Farmer: ${farmer.fullName}` : "Farmer"} ·{" "}
                    {farm ? `Farm: ${farm.farmName}` : ""} · Quality:{" "}
                    {crop.quality}
                  </p>

                  <p className="text-sm text-[#1F2937]/75">
                    {crop.description}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#1F2937]/75">
                    <span className="font-semibold text-[#1B4332]">
                      {crop.quantity} {crop.quantityUnit} @{" "}
                      {formatCurrency(crop.expectedPrice)} {crop.priceUnit}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                      Harvest: {new Date(crop.harvestDate).toLocaleDateString()}
                    </span>
                  </div>

                  {crop.rejectionReason && (
                    <p className="text-xs text-red-700 bg-red-50 rounded-xl px-3 py-2">
                      <strong>Rejection Reason:</strong> {crop.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  {crop.listingStatus !== "Rejected" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={actingId === crop._id}
                      onClick={() => {
                        setRejectTarget(crop);
                        setRejectionReason("");
                      }}
                      className="border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </Button>
                  )}
                  {crop.listingStatus !== "Approved" && (
                    <Button
                      size="sm"
                      disabled={actingId === crop._id}
                      onClick={() => void handleApprove(crop)}
                    >
                      {actingId === crop._id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>Approve Crop</span>
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-bold text-[#1B4332]">
              Reject {rejectTarget?.cropName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#1F2937]/70">
              Provide a clear reason so the farmer can update and resubmit.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-4 pt-2">
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g. Please attach clear harvest images and verify grade..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937]"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRejectTarget(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={Boolean(actingId)}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                Confirm Rejection
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function AdminCropsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminCropsContent />
    </ProtectedRoute>
  );
}
