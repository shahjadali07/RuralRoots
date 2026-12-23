"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Sprout,
  Search,
  CheckCircle2,
  XCircle,
  PauseCircle,
  Loader2,
  Eye,
  MapPin,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { adminApi, AdminFarmRecord } from "@/lib/api/adminApi";

function AdminFarmsContent() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState<AdminFarmRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [galleryFarm, setGalleryFarm] = useState<AdminFarmRecord | null>(null);

  const loadFarms = useCallback(async () => {
    try {
      const res = await adminApi.getAllFarms({
        status: statusFilter,
        search: search.trim(),
      });
      setFarms(res.farms);
    } catch (err) {
      toast({
        title: "Failed to load farms",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    let active = true;
    adminApi
      .getAllFarms({
        status: statusFilter,
        search: search.trim(),
      })
      .then((res) => {
        if (active) setFarms(res.farms);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load farms",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [statusFilter, search, toast]);

  const handleApprove = async (id: string) => {
    setBusyId(id);
    try {
      const res = await adminApi.approveFarm(id);
      toast({ title: "Farm Approved", description: res.message, variant: "success" });
      await loadFarms();
    } catch (err) {
      toast({
        title: "Approval failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = (noteMap[id] || "").trim();
    if (reason.length < 5) {
      toast({
        title: "Rejection reason required",
        description: "Please enter a mandatory rejection reason.",
        variant: "error",
      });
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.rejectFarm(id, reason);
      toast({ title: "Farm Rejected", description: res.message, variant: "info" });
      await loadFarms();
    } catch (err) {
      toast({
        title: "Rejection failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRequestMod = async (id: string) => {
    const note = (noteMap[id] || "").trim();
    if (note.length < 5) {
      toast({
        title: "Modification note required",
        description: "Describe what changes the farmer should make.",
        variant: "error",
      });
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.requestFarmModifications(id, note);
      toast({
        title: "Modifications Requested",
        description: res.message,
        variant: "info",
      });
      await loadFarms();
    } catch (err) {
      toast({
        title: "Request failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeactivate = async (id: string) => {
    if (!window.confirm("Temporarily deactivate this approved farm listing?")) {
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.deactivateFarm(id);
      toast({ title: "Farm Deactivated", description: res.message, variant: "info" });
      await loadFarms();
    } catch (err) {
      toast({
        title: "Deactivation failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle="Farm Approvals"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Farm Listing Verification"
      headerSubtitle="Review farm details, preview uploaded photos, and approve, reject, or deactivate listings."
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search farms by name, village, district, or state..."
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "Pending", "Under Review", "Approved", "Rejected", "Inactive"].map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium border ${
                    statusFilter === st
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-white text-[#1F2937] border-[#D8D0C0]"
                  }`}
                >
                  {st === "all" ? "All" : st}
                </button>
              )
            )}
          </div>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : farms.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title="No farms match your filter"
            description="Adjust the verification status or search query."
          />
        ) : (
          <div className="space-y-4">
            {farms.map((farm) => {
              const busy = busyId === farm._id;
              return (
                <div
                  key={farm._id}
                  className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F3EFE4] pb-3">
                    <div>
                      <h3 className="font-semibold text-base text-[#1B4332]">
                        {farm.farmName}
                      </h3>
                      <p className="text-xs text-[#6B7280] flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3.5 w-3.5 text-[#52B788]" />
                        {farm.location.village}, {farm.location.district},{" "}
                        {farm.location.state} • {farm.landArea}{" "}
                        {farm.landAreaUnit} ({farm.farmingType})
                      </p>
                      {farm.farmerId && (
                        <p className="text-xs text-[#4B5563] mt-1">
                          Farmer: <strong>{farm.farmerId.fullName}</strong> (
                          {farm.farmerId.mobileNumber})
                        </p>
                      )}
                    </div>
                    <Badge
                      variant={
                        farm.verificationStatus === "Approved"
                          ? "forest"
                          : farm.verificationStatus === "Rejected" ||
                              farm.verificationStatus === "Inactive"
                            ? "outline"
                            : "earth"
                      }
                    >
                      {farm.verificationStatus}
                    </Badge>
                  </div>

                  {farm.description && (
                    <p className="text-xs text-[#4B5563]">{farm.description}</p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-[#A47148]">Crops:</span>
                    {farm.cultivatedCrops.map((c) => (
                      <Badge key={c} variant="cream">
                        {c}
                      </Badge>
                    ))}
                    {farm.farmImages && farm.farmImages.length > 0 && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setGalleryFarm(farm)}
                        className="ml-auto text-xs"
                      >
                        <Eye className="h-3.5 w-3.5 mr-1.5" />
                        Preview {farm.farmImages.length} Image(s)
                      </Button>
                    )}
                  </div>

                  {farm.rejectionReason && (
                    <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
                      Rejection Reason: {farm.rejectionReason}
                    </p>
                  )}
                  {farm.modificationNote && (
                    <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
                      Modification Note: {farm.modificationNote}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      value={noteMap[farm._id] || ""}
                      onChange={(e) =>
                        setNoteMap((prev) => ({
                          ...prev,
                          [farm._id]: e.target.value,
                        }))
                      }
                      placeholder="Rejection reason or modification note..."
                      className="max-w-sm h-9 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleApprove(farm._id)}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                      )}
                      Approve
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleRequestMod(farm._id)}
                    >
                      Request Edits
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleReject(farm._id)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Reject
                    </Button>
                    {farm.verificationStatus === "Approved" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleDeactivate(farm._id)}
                        className="text-amber-700 border-amber-200"
                      >
                        <PauseCircle className="h-3.5 w-3.5 mr-1" />
                        Deactivate
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Image Preview Modal */}
      <Dialog
        open={Boolean(galleryFarm)}
        onOpenChange={(open) => !open && setGalleryFarm(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>{galleryFarm?.farmName} — Uploaded Images</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2 max-h-[480px] overflow-y-auto">
            {galleryFarm?.farmImages.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${src}-${i}`}
                src={src}
                alt={`${galleryFarm.farmName} ${i + 1}`}
                className="w-full h-48 object-cover rounded-xl border border-[#E6DFD1]"
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function AdminFarmsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminFarmsContent />
    </ProtectedRoute>
  );
}
