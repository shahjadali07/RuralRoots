"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  Search,
  Eye,
  Check,
  X,
  MessageSquareWarning,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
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
  unifiedApi,
  UnifiedApplicationCounts,
  UnifiedApplicationRecord,
  UnifiedApplicationStatus,
} from "@/lib/api/unifiedApi";
import { formatCurrency } from "@/lib/utils";

const STATUS_TABS: { value: "all" | UnifiedApplicationStatus; label: string }[] = [
  { value: "all", label: "All Applications" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "changes_requested", label: "Changes Requested" },
];

function StatusBadge({ status }: { status: UnifiedApplicationStatus }) {
  switch (status) {
    case "approved":
      return (
        <Badge className="bg-[#D8F3DC] text-[#1B4332]">Approved</Badge>
      );
    case "rejected":
      return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
    case "changes_requested":
      return (
        <Badge className="bg-amber-100 text-amber-800">
          Changes Requested
        </Badge>
      );
    case "pending":
    default:
      return <Badge className="bg-[#F8F5EC] text-[#A47148]">Pending</Badge>;
  }
}

function UnifiedApplicationsContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [applications, setApplications] = useState<UnifiedApplicationRecord[]>(
    []
  );
  const [counts, setCounts] = useState<UnifiedApplicationCounts>({
    all: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    changes_requested: 0,
  });
  const [states, setStates] = useState<string[]>([]);
  const [businessTypes, setBusinessTypes] = useState<string[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const [statusTab, setStatusTab] = useState<"all" | UnifiedApplicationStatus>(
    "all"
  );
  const [businessType, setBusinessType] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Details modal
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedApp, setSelectedApp] =
    useState<UnifiedApplicationRecord | null>(null);
  const [selectedDetails, setSelectedDetails] = useState<Record<
    string,
    unknown
  > | null>(null);

  // Action modal (reject / request changes)
  const [actionMode, setActionMode] = useState<
    "reject" | "changes" | null
  >(null);
  const [actionNote, setActionNote] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchApplications = useCallback(async () => {
    try {
      const res = await unifiedApi.getApplications({
        status: statusTab,
        businessType,
        state: stateFilter,
        dateFrom,
        dateTo,
        search,
        page,
        limit: 12,
      });
      setApplications(res.applications || []);
      setCounts(res.counts);
      setStates(res.filters?.states || []);
      setBusinessTypes(res.filters?.businessTypes || []);
      setPagination(res.pagination);
    } catch (err) {
      toast({
        title: "Failed to Load Applications",
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [
    statusTab,
    businessType,
    stateFilter,
    dateFrom,
    dateTo,
    search,
    page,
    toast,
  ]);

  useEffect(() => {
    let active = true;
    unifiedApi
      .getApplications({
        status: statusTab,
        businessType,
        state: stateFilter,
        dateFrom,
        dateTo,
        search,
        page,
        limit: 12,
      })
      .then((res) => {
        if (!active) return;
        setApplications(res.applications || []);
        setCounts(res.counts);
        setStates(res.filters?.states || []);
        setBusinessTypes(res.filters?.businessTypes || []);
        setPagination(res.pagination);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to Load Applications",
          description:
            err instanceof ApiClientError ? err.message : "Please try again.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    statusTab,
    businessType,
    stateFilter,
    dateFrom,
    dateTo,
    search,
    page,
    toast,
  ]);

  const openDetails = async (app: UnifiedApplicationRecord) => {
    setSelectedApp(app);
    setSelectedDetails(null);
    setDetailLoading(true);
    try {
      const res = await unifiedApi.getApplicationById(app._id);
      setSelectedApp(res.application);
      setSelectedDetails(res.businessDetails);
    } catch (err) {
      toast({
        title: "Could Not Load Details",
        description:
          err instanceof ApiClientError ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async (app: UnifiedApplicationRecord) => {
    setBusyId(app._id);
    try {
      const res = await unifiedApi.approveApplication(app._id);
      toast({ title: "Approved", description: res.message });
      setSelectedApp(null);
      await fetchApplications();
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

  const handleSubmitAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedApp || !actionMode) return;
    if (actionNote.trim().length < 5) {
      toast({
        title: "Feedback Required",
        description: "Please enter at least 5 characters.",
        variant: "error",
      });
      return;
    }

    setBusyId(selectedApp._id);
    try {
      if (actionMode === "reject") {
        const res = await unifiedApi.rejectApplication(
          selectedApp._id,
          actionNote.trim()
        );
        toast({ title: "Rejected", description: res.message });
      } else {
        const res = await unifiedApi.requestApplicationChanges(
          selectedApp._id,
          actionNote.trim()
        );
        toast({ title: "Changes Requested", description: res.message });
      }
      setActionMode(null);
      setActionNote("");
      setSelectedApp(null);
      await fetchApplications();
    } catch (err) {
      toast({
        title: "Action Failed",
        description:
          err instanceof ApiClientError ? err.message : "Try again.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const resetFilters = () => {
    setStatusTab("all");
    setBusinessType("all");
    setStateFilter("all");
    setDateFrom("");
    setDateTo("");
    setSearchInput("");
    setSearch("");
    setPage(1);
    setLoading(true);
  };

  return (
    <DashboardShell
      portalTitle="Admin Console"
      portalSubtitle={user?.email || "Admin"}
      navItems={ADMIN_NAV_ITEMS}
      headerBadge="Unified Verification"
      headerTitle="Farm & Business Verification"
      headerSubtitle="Review, approve, reject, or request changes for all agricultural, dairy, poultry, fishery, sericulture, and artisan applications."
    >
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {STATUS_TABS.map((tab) => {
          const active = statusTab === tab.value;
          return (
            <Button
              key={tab.value}
              type="button"
              size="sm"
              variant={active ? "default" : "outline"}
              onClick={() => {
                setLoading(true);
                setStatusTab(tab.value);
                setPage(1);
              }}
            >
              <span>{tab.label}</span>
              <span
                className={
                  active
                    ? "ml-1.5 rounded-full bg-white/20 px-2 py-0.5 text-[11px]"
                    : "ml-1.5 rounded-full bg-[#D8F3DC] px-2 py-0.5 text-[11px] text-[#1B4332]"
                }
              >
                {counts[tab.value]}
              </span>
            </Button>
          );
        })}
      </div>

      {/* Filters */}
      <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div className="lg:col-span-2">
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
            Search Business / Owner
          </label>
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search business or owner..."
              className="pl-10 h-10"
            />
          </div>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
            Business Type
          </label>
          <select
            value={businessType}
            onChange={(e) => {
              setLoading(true);
              setBusinessType(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All Categories</option>
            {businessTypes.map((bt) => (
              <option key={bt} value={bt}>
                {bt}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
            State
          </label>
          <select
            value={stateFilter}
            onChange={(e) => {
              setLoading(true);
              setStateFilter(e.target.value);
              setPage(1);
            }}
            className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium text-[#1F2937]"
          >
            <option value="all">All States</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
            From Date
          </label>
          <Input
            type="date"
            value={dateFrom}
            onChange={(e) => {
              setLoading(true);
              setDateFrom(e.target.value);
              setPage(1);
            }}
            className="h-10 text-xs"
          />
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
              To Date
            </label>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setLoading(true);
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="h-10 text-xs"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetFilters}
            title="Reset filters"
            className="h-10 px-3"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>

      {/* Applications Table */}
      {loading ? (
        <DashboardSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No matching applications found"
          description="Try switching status tabs or adjusting your filters."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F5EC] text-xs uppercase tracking-wider text-[#A47148]">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Business Name</th>
                  <th className="px-5 py-3.5 font-semibold">Business Type</th>
                  <th className="px-5 py-3.5 font-semibold">Owner</th>
                  <th className="px-5 py-3.5 font-semibold">Location</th>
                  <th className="px-5 py-3.5 font-semibold">Submitted Date</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B4332]/10">
                {applications.map((app) => {
                  const ownerLabel =
                    app.ownerName ||
                    (typeof app.ownerId === "object" ? app.ownerId.name : "");
                  return (
                    <tr
                      key={app._id}
                      className="hover:bg-[#FAF8F2]/80 transition-colors"
                    >
                      <td className="px-5 py-4 font-semibold text-[#1B4332]">
                        {app.businessName}
                      </td>
                      <td className="px-5 py-4">
                        <Badge variant="cream">{app.businessType}</Badge>
                      </td>
                      <td className="px-5 py-4 text-[#1F2937]/80">
                        {ownerLabel || "Owner"}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#1F2937]/75">
                        {app.location.district}, {app.location.state}
                      </td>
                      <td className="px-5 py-4 text-xs text-[#1F2937]/70">
                        {new Date(app.submittedAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={app.verificationStatus} />
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => openDetails(app)}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Details</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 && (
            <div className="px-5 py-4 border-t border-[#1B4332]/10 flex items-center justify-between text-xs">
              <span className="text-[#1F2937]/70">
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} applications)
              </span>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Prev</span>
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dynamic Category-Specific Details Modal */}
      <Dialog
        open={Boolean(selectedApp)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedApp(null);
            setSelectedDetails(null);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-[#1B4332]">
              {selectedApp?.businessName}
            </DialogTitle>
          </DialogHeader>

          {detailLoading ? (
            <DashboardSkeleton />
          ) : (
            selectedApp && (
              <div className="space-y-4 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="cream">{selectedApp.businessType}</Badge>
                  <StatusBadge status={selectedApp.verificationStatus} />
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F5EC] p-4 text-xs">
                  <div>
                    <span className="font-semibold text-[#A47148] block">
                      Owner
                    </span>
                    <span className="font-semibold text-[#1B4332]">
                      {selectedApp.ownerName ||
                        (typeof selectedApp.ownerId === "object"
                          ? selectedApp.ownerId.name
                          : "")}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-[#A47148] block">
                      Location
                    </span>
                    <span className="font-semibold text-[#1B4332]">
                      {selectedApp.location.villageOrCity},{" "}
                      {selectedApp.location.district},{" "}
                      {selectedApp.location.state}
                    </span>
                  </div>
                </div>

                {selectedApp.businessModel === "Farm" && selectedDetails && (
                  <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#1B4332]/10 p-4">
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Area
                        </span>
                        <span className="font-semibold text-[#1B4332]">
                          {String(selectedDetails.landArea || "")}{" "}
                          {String(selectedDetails.landAreaUnit || "")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Primary Type / Soil
                        </span>
                        <span className="font-semibold text-[#1B4332]">
                          {String(selectedDetails.soilType || "")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          System / Irrigation
                        </span>
                        <span className="font-semibold text-[#1B4332]">
                          {String(selectedDetails.irrigationType || "")}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Water / Feed Sources
                        </span>
                        <span className="font-semibold text-[#1B4332]">
                          {Array.isArray(selectedDetails.waterSources)
                            ? selectedDetails.waterSources.join(", ")
                            : ""}
                        </span>
                      </div>
                    </div>

                    <div>
                      <span className="text-[#A47148] font-semibold uppercase tracking-wider block mb-1">
                        Crops / Produce
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {Array.isArray(selectedDetails.cultivatedCrops) &&
                          selectedDetails.cultivatedCrops.map((c: string) => (
                            <Badge key={c} variant="cream">
                              {c}
                            </Badge>
                          ))}
                      </div>
                    </div>

                    {Array.isArray(selectedDetails.farmImages) &&
                      selectedDetails.farmImages.length > 0 && (
                        <div className="grid grid-cols-3 gap-2">
                          {selectedDetails.farmImages.map(
                            (img: string, idx: number) => (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                key={idx}
                                src={img}
                                alt="Farm submission"
                                className="h-24 w-full rounded-xl object-cover"
                              />
                            )
                          )}
                        </div>
                      )}
                  </div>
                )}

                {selectedApp.businessModel === "ArtisanBusiness" &&
                  selectedDetails && (
                    <div className="space-y-3 text-xs">
                      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[#1B4332]/10 p-4">
                        <div>
                          <span className="text-[#A47148] font-semibold block">
                            Price Range
                          </span>
                          <span className="font-semibold text-[#1B4332]">
                            {formatCurrency(
                              Number(selectedDetails.minPrice || 0)
                            )}{" "}
                            –{" "}
                            {formatCurrency(
                              Number(selectedDetails.maxPrice || 0)
                            )}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#A47148] font-semibold block">
                            Artisans &amp; Capacity
                          </span>
                          <span className="font-semibold text-[#1B4332]">
                            {String(selectedDetails.numberOfArtisans || 0)}{" "}
                            artisans ·{" "}
                            {String(selectedDetails.monthlyCapacity || 0)}{" "}
                            {String(selectedDetails.productionUnit || "Pieces")}/mo
                          </span>
                        </div>
                        {Boolean(selectedDetails.businessPhone) && (
                          <div>
                            <span className="text-[#A47148] font-semibold block">
                              Business Phone
                            </span>
                            <span className="font-semibold text-[#1B4332]">
                              {String(selectedDetails.businessPhone)}
                            </span>
                          </div>
                        )}
                        {Boolean(selectedDetails.workshopName) && (
                          <div>
                            <span className="text-[#A47148] font-semibold block">
                              Workshop Name
                            </span>
                            <span className="font-semibold text-[#1B4332]">
                              {String(selectedDetails.workshopName)}
                              {selectedDetails.workshopSize
                                ? ` (${String(selectedDetails.workshopSize)})`
                                : ""}
                            </span>
                          </div>
                        )}
                      </div>

                      {Array.isArray(selectedDetails.products) &&
                        selectedDetails.products.length > 0 && (
                          <div>
                            <span className="text-[#A47148] font-semibold uppercase tracking-wider block mb-1">
                              Products ({selectedDetails.products.length})
                            </span>
                            <div className="space-y-1.5">
                              {(
                                selectedDetails.products as {
                                  name: string;
                                  description?: string;
                                  manufacturingMethod?: string;
                                }[]
                              ).map((p, idx) => (
                                <div
                                  key={idx}
                                  className="rounded-xl bg-[#FAF8F2] p-2.5"
                                >
                                  <span className="font-bold text-[#1B4332]">
                                    {p.name}
                                  </span>
                                  {p.manufacturingMethod && (
                                    <span className="text-[#A47148] ml-2">
                                      ({p.manufacturingMethod})
                                    </span>
                                  )}
                                  {p.description && (
                                    <p className="text-[#1F2937]/75 mt-0.5">
                                      {p.description}
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                      <div>
                        <span className="text-[#A47148] font-semibold uppercase tracking-wider block mb-1">
                          Product Categories
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {Array.isArray(selectedDetails.productCategories) &&
                            selectedDetails.productCategories.map(
                              (c: string) => (
                                <Badge key={c} variant="cream">
                                  {c}
                                </Badge>
                              )
                            )}
                        </div>
                      </div>

                      <div>
                        <span className="text-[#A47148] font-semibold uppercase tracking-wider block mb-1">
                          Materials Used
                        </span>
                        <p className="text-[#1F2937]/80">
                          {Array.isArray(selectedDetails.materialsUsed)
                            ? selectedDetails.materialsUsed.join(", ")
                            : ""}
                        </p>
                      </div>

                      <div>
                        <span className="text-[#A47148] font-semibold uppercase tracking-wider block mb-1">
                          Workshop Description
                        </span>
                        <p className="text-[#1F2937]/80">
                          {String(selectedDetails.workshopDescription || "")}
                        </p>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {[
                          ...(Array.isArray(selectedDetails.productImages)
                            ? selectedDetails.productImages
                            : []),
                          ...(Array.isArray(selectedDetails.workshopImages)
                            ? selectedDetails.workshopImages
                            : []),
                        ]
                          .slice(0, 6)
                          .map((img: string, idx: number) => (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              key={idx}
                              src={img}
                              alt="Artisan upload"
                              className="h-24 w-full rounded-xl object-cover"
                            />
                          ))}
                      </div>
                    </div>
                  )}

                <div className="pt-4 border-t border-[#1B4332]/10 flex flex-wrap justify-end gap-2">
                  {selectedApp.verificationStatus !== "approved" && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyId === selectedApp._id}
                      onClick={() => handleApprove(selectedApp)}
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Approve</span>
                    </Button>
                  )}
                  {selectedApp.verificationStatus !== "changes_requested" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === selectedApp._id}
                      onClick={() => {
                        setActionMode("changes");
                        setActionNote("");
                      }}
                    >
                      <MessageSquareWarning className="h-3.5 w-3.5" />
                      <span>Request Changes</span>
                    </Button>
                  )}
                  {selectedApp.verificationStatus !== "rejected" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busyId === selectedApp._id}
                      onClick={() => {
                        setActionMode("reject");
                        setActionNote("");
                      }}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </Button>
                  )}
                </div>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>

      {/* Reject / Request Changes Modal */}
      <Dialog
        open={Boolean(actionMode)}
        onOpenChange={(open) => !open && setActionMode(null)}
      >
        <DialogContent className="bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl text-[#1B4332]">
              {actionMode === "reject"
                ? "Reject Application"
                : "Request Changes from Owner"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmitAction} className="space-y-4">
            <textarea
              rows={3}
              required
              value={actionNote}
              onChange={(e) => setActionNote(e.target.value)}
              placeholder={
                actionMode === "reject"
                  ? "Provide rejection reason (min 5 characters)..."
                  : "Describe what changes are needed before approval..."
              }
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActionMode(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busyId === selectedApp?._id}
                className={
                  actionMode === "reject"
                    ? "bg-red-600 hover:bg-red-700 text-white"
                    : ""
                }
              >
                Submit
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function UnifiedAdminApplicationsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <UnifiedApplicationsContent />
    </ProtectedRoute>
  );
}
