"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Palette,
  Search,
  Check,
  X,
  Eye,
  MapPin,
  Users,
  Sparkles,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { EmptyState } from "@/components/common/EmptyState";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  artisanBusinessApi,
  ArtisanBusinessRecord,
} from "@/lib/api/artisanBusinessApi";
import { formatCurrency } from "@/lib/utils";

function AdminArtisanBusinessesContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [businesses, setBusinesses] = useState<ArtisanBusinessRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("Pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ArtisanBusinessRecord | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<ArtisanBusinessRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const loadList = useCallback(async () => {
    try {
      const res = await artisanBusinessApi.adminList({
        status: statusFilter,
        search: search.trim() || undefined,
      });
      setBusinesses(res.businesses || []);
    } catch (err) {
      toast({
        title: "Could Not Load Artisan Businesses",
        description:
          err instanceof ApiClientError ? err.message : "Try again shortly.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    let active = true;
    artisanBusinessApi
      .adminList({
        status: statusFilter,
        search: search.trim() || undefined,
      })
      .then((res) => {
        if (active) setBusinesses(res.businesses || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Artisan Businesses",
          description:
            err instanceof ApiClientError ? err.message : "Try again shortly.",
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

  const handleApprove = async (biz: ArtisanBusinessRecord) => {
    setBusyId(biz._id);
    try {
      await artisanBusinessApi.adminApprove(biz._id);
      toast({
        title: "Business Approved",
        description: `"${biz.businessName}" is now visible in the Artisan & Crafts marketplace.`,
      });
      setSelected(null);
      await loadList();
    } catch (err) {
      toast({
        title: "Approval Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not approve.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    if (rejectionReason.trim().length < 5) {
      toast({
        title: "Rejection Reason Required",
        description: "Please provide at least 5 characters of feedback.",
        variant: "error",
      });
      return;
    }

    setBusyId(rejectTarget._id);
    try {
      await artisanBusinessApi.adminReject(
        rejectTarget._id,
        rejectionReason.trim()
      );
      toast({
        title: "Business Rejected",
        description: `Feedback sent to "${rejectTarget.businessName}".`,
      });
      setRejectTarget(null);
      setRejectionReason("");
      setSelected(null);
      await loadList();
    } catch (err) {
      toast({
        title: "Rejection Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not reject.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="Admin Console"
      portalSubtitle={user?.email || "Admin"}
      navItems={ADMIN_NAV_ITEMS}
      headerBadge="Artisan Verification"
      headerTitle="Artisan & Crafts Approvals"
      headerSubtitle="Review workshop photos, weaving processes, and saree collections before publishing to the marketplace."
    >
      <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
          <Input
            value={search}
            onChange={(e) => {
              setLoading(true);
              setSearch(e.target.value);
            }}
            placeholder="Search business name, artisan, city..."
            className="pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { value: "Pending", label: "Pending Applications" },
            { value: "Approved", label: "Approved Businesses" },
            { value: "Rejected", label: "Rejected Businesses" },
            { value: "all", label: "All Applications" },
          ].map((tab) => (
            <Button
              key={tab.value}
              type="button"
              size="sm"
              variant={statusFilter === tab.value ? "default" : "outline"}
              onClick={() => {
                setLoading(true);
                setStatusFilter(tab.value);
              }}
            >
              {tab.label}
            </Button>
          ))}
        </div>
      </div>

      {loading ? (
        <DashboardSkeleton />
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No artisan businesses in this view"
          description="Try switching status filters or clearing your search."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {businesses.map((biz) => (
            <article
              key={biz._id}
              className="rounded-3xl bg-white border border-[#1B4332]/10 p-6 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {biz.businessLogo ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={biz.businessLogo}
                      alt={biz.businessName}
                      className="h-12 w-12 rounded-2xl object-cover border border-[#1B4332]/15 shrink-0"
                    />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332] shrink-0">
                      <Palette className="h-6 w-6" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="font-sans text-lg font-bold text-[#1B4332] truncate">
                      {biz.businessName}
                    </h2>
                    <p className="text-xs text-[#A47148] font-medium">
                      {biz.ownerName} · Est. {biz.establishmentYear}
                    </p>
                  </div>
                </div>

                <Badge
                  className={
                    biz.verificationStatus === "Approved"
                      ? "bg-[#D8F3DC] text-[#1B4332]"
                      : biz.verificationStatus === "Rejected"
                        ? "bg-red-100 text-red-800"
                        : "bg-amber-100 text-amber-800"
                  }
                >
                  {biz.verificationStatus}
                </Badge>
              </div>

              <p className="text-xs text-[#1F2937]/70 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
                  <span>
                    {biz.location.villageOrCity}, {biz.location.district},{" "}
                    {biz.location.state} - {biz.location.pincode}
                  </span>
                </span>
                <span className="shrink-0 text-[#1F2937]/55">
                  {new Date(biz.createdAt).toLocaleDateString()}
                </span>
              </p>

              <p className="text-sm text-[#1F2937]/80 line-clamp-2">
                {biz.businessDescription}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {biz.productCategories.map((cat) => (
                  <Badge key={cat} variant="cream">
                    {cat}
                  </Badge>
                ))}
              </div>

              {(biz.workshopImages?.length > 0 ||
                biz.productImages?.length > 0) && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {[...(biz.productImages || []), ...(biz.workshopImages || [])]
                    .slice(0, 5)
                    .map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={img}
                        alt="Artisan submission"
                        className="h-16 w-20 rounded-xl object-cover border border-[#1B4332]/10 shrink-0"
                      />
                    ))}
                </div>
              )}

              <div className="pt-3 border-t border-[#1B4332]/10 flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setSelected(biz)}
                >
                  <Eye className="h-3.5 w-3.5" />
                  <span>View Details</span>
                </Button>

                {biz.verificationStatus !== "Approved" && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === biz._id}
                    onClick={() => handleApprove(biz)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Approve</span>
                  </Button>
                )}

                {biz.verificationStatus !== "Rejected" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === biz._id}
                    onClick={() => {
                      setRejectTarget(biz);
                      setRejectionReason("");
                    }}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Inspect Business Dialog */}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-[#1B4332]">
              {selected?.businessName}
            </DialogTitle>
          </DialogHeader>

          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F5EC] p-4 text-xs">
                <div>
                  <span className="font-semibold text-[#A47148] block">
                    Artisan / Owner
                  </span>
                  <span className="text-[#1B4332] font-semibold">
                    {selected.ownerName}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#A47148] block">
                    Price Range
                  </span>
                  <span className="text-[#1B4332] font-semibold">
                    {formatCurrency(selected.minPrice)} –{" "}
                    {formatCurrency(selected.maxPrice)}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#A47148] block">
                    Workshop Team
                  </span>
                  <span className="text-[#1B4332] font-semibold flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {selected.numberOfArtisans} Artisans ·{" "}
                    {selected.yearsOfExperience} yrs exp
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-[#A47148] block">
                    Monthly Capacity
                  </span>
                  <span className="text-[#1B4332] font-semibold flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" />
                    {selected.monthlyCapacity} units / month
                  </span>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Business Description
                </p>
                <p className="text-[#1F2937]/80">{selected.businessDescription}</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Materials Used
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selected.materialsUsed.map((mat) => (
                    <Badge key={mat} variant="cream">
                      {mat}
                    </Badge>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Workshop Description
                </p>
                <p className="text-[#1F2937]/80">{selected.workshopDescription}</p>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Manufacturing Process
                </p>
                <p className="text-[#1F2937]/80">
                  {selected.manufacturingProcess}
                </p>
              </div>

              {selected.workshopImages?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-2">
                    Workshop Images
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {selected.workshopImages.map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={img}
                        alt="Workshop"
                        className="h-24 w-full rounded-xl object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}

              {selected.productImages?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-2">
                    Product Images
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {selected.productImages.map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={img}
                        alt="Product"
                        className="h-24 w-full rounded-xl object-cover"
                      />
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-[#1B4332]/10 flex flex-wrap justify-end gap-2">
                {selected.verificationStatus !== "Approved" && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={busyId === selected._id}
                    onClick={() => handleApprove(selected)}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Approve Application</span>
                  </Button>
                )}
                {selected.verificationStatus !== "Rejected" && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busyId === selected._id}
                    onClick={() => {
                      setRejectTarget(selected);
                      setRejectionReason("");
                    }}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject Application</span>
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => !open && setRejectTarget(null)}
      >
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#1B4332]">
              Reject Artisan Business
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleReject} className="space-y-4">
            <p className="text-xs text-[#1F2937]/75">
              Provide clear feedback for{" "}
              <span className="font-semibold">{rejectTarget?.businessName}</span>
              .
            </p>
            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Explain what needs to be updated or verified..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3 text-sm"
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
                disabled={busyId === rejectTarget?._id}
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

export default function AdminArtisanBusinessesPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminArtisanBusinessesContent />
    </ProtectedRoute>
  );
}
