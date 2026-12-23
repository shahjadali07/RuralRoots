"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ShieldCheck,
  Search,
  FileText,
  CheckCircle2,
  XCircle,
  Ban,
  RefreshCw,
  Loader2,
  Eye,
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
import {
  adminApi,
  AdminFarmerVerificationRecord,
} from "@/lib/api/adminApi";

function AdminFarmersContent() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<AdminFarmerVerificationRecord[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [reasonMap, setReasonMap] = useState<Record<string, string>>({});
  const [previewDoc, setPreviewDoc] = useState<{
    farmerId: string;
    docId: string;
    title: string;
    mimeType: string;
  } | null>(null);

  const loadFarmers = useCallback(async () => {
    try {
      const res = await adminApi.getFarmerVerifications({
        status: statusFilter,
        search: search.trim(),
      });
      setFarmers(res.farmers);
    } catch (err) {
      toast({
        title: "Failed to load farmer verifications",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, toast]);

  useEffect(() => {
    let active = true;
    adminApi
      .getFarmerVerifications({
        status: statusFilter,
        search: search.trim(),
      })
      .then((res) => {
        if (active) setFarmers(res.farmers);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load farmer verifications",
          description:
            err instanceof Error ? err.message : "Please try again.",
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

  const handleVerify = async (id: string) => {
    setBusyId(id);
    try {
      const res = await adminApi.verifyFarmer(id);
      toast({ title: "Farmer Verified", description: res.message, variant: "success" });
      await loadFarmers();
    } catch (err) {
      toast({
        title: "Verification failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = (reasonMap[id] || "").trim();
    if (reason.length < 5) {
      toast({
        title: "Rejection reason required",
        description: "Please enter a clear reason (at least 5 characters).",
        variant: "error",
      });
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.rejectFarmer(id, reason);
      toast({ title: "Farmer Rejected", description: res.message, variant: "info" });
      await loadFarmers();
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

  const handleRequestDocs = async (id: string) => {
    const note = (reasonMap[id] || "").trim();
    if (note.length < 5) {
      toast({
        title: "Document request note required",
        description: "Specify which additional documents are needed.",
        variant: "error",
      });
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.requestFarmerDocs(id, note);
      toast({ title: "Documents Requested", description: res.message, variant: "info" });
      await loadFarmers();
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

  const handleSuspendToggle = async (
    id: string,
    action: "suspend" | "reactivate"
  ) => {
    if (
      action === "suspend" &&
      !window.confirm("Suspend this farmer account?")
    ) {
      return;
    }
    setBusyId(id);
    try {
      const res = await adminApi.updateFarmerAccountStatus(id, action);
      toast({ title: "Status Updated", description: res.message, variant: "info" });
      await loadFarmers();
    } catch (err) {
      toast({
        title: "Action failed",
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
      portalSubtitle="Farmer Verification"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Farmer Verification Management"
      headerSubtitle="Review farmer profiles, inspect private identity documents, and approve or reject applications."
    >
      <div className="space-y-6">
        {/* Search & Filter */}
        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by farmer name, email, phone, or district..."
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {["all", "Pending", "Under Review", "Verified", "Rejected", "Suspended"].map(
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
        ) : farmers.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="No farmer verification requests"
            description="No farmer profiles match your current search or filter."
          />
        ) : (
          <div className="space-y-4">
            {farmers.map((f) => {
              const busy = busyId === f._id;
              return (
                <div
                  key={f._id}
                  className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F3EFE4] pb-3">
                    <div>
                      <h3 className="font-semibold text-base text-[#1B4332]">
                        {f.fullName}
                      </h3>
                      <p className="text-xs text-[#6B7280]">
                        {f.mobileNumber} • {f.email || f.userId?.email} •{" "}
                        {f.village}, {f.district}, {f.state} ({f.pincode})
                      </p>
                      <p className="text-xs text-[#4B5563] mt-1">
                        Address: {f.address}
                      </p>
                    </div>
                    <Badge
                      variant={
                        f.verificationStatus === "Verified"
                          ? "forest"
                          : f.verificationStatus === "Rejected" ||
                              f.verificationStatus === "Suspended"
                            ? "outline"
                            : "earth"
                      }
                    >
                      {f.verificationStatus}
                    </Badge>
                  </div>

                  {/* Submitted Private Identity Documents */}
                  <div className="space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                      Submitted Identity Documents ({f.identityDocuments?.length || 0})
                    </p>
                    {!f.identityDocuments || f.identityDocuments.length === 0 ? (
                      <p className="text-xs text-[#6B7280]">
                        No identity documents uploaded yet.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {f.identityDocuments.map((doc) => (
                          <Button
                            key={doc._id}
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              setPreviewDoc({
                                farmerId: f._id,
                                docId: doc._id,
                                title: `${doc.docType} (${doc.originalName || doc.filename})`,
                                mimeType: doc.mimeType,
                              })
                            }
                            className="text-xs"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1.5 text-[#52B788]" />
                            <FileText className="h-3.5 w-3.5 mr-1" />
                            {doc.docType}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>

                  {f.rejectionReason && (
                    <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2">
                      Rejection Reason: {f.rejectionReason}
                    </p>
                  )}
                  {f.requestedDocumentsNote && (
                    <p className="text-xs text-amber-800 bg-amber-50 rounded-lg px-3 py-2">
                      Requested Docs: {f.requestedDocumentsNote}
                    </p>
                  )}

                  {/* Admin Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Input
                      value={reasonMap[f._id] || ""}
                      onChange={(e) =>
                        setReasonMap((prev) => ({
                          ...prev,
                          [f._id]: e.target.value,
                        }))
                      }
                      placeholder="Rejection reason or document request note..."
                      className="max-w-sm h-9 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={busy}
                      onClick={() => handleVerify(f._id)}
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
                      onClick={() => handleRequestDocs(f._id)}
                    >
                      Request Docs
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleReject(f._id)}
                      className="text-red-600 border-red-200 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" />
                      Reject
                    </Button>
                    {f.verificationStatus === "Suspended" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() =>
                          handleSuspendToggle(f._id, "reactivate")
                        }
                      >
                        <RefreshCw className="h-3.5 w-3.5 mr-1" />
                        Reactivate
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleSuspendToggle(f._id, "suspend")}
                        className="text-amber-700 border-amber-200"
                      >
                        <Ban className="h-3.5 w-3.5 mr-1" />
                        Suspend
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Secure Document Preview Modal */}
      <Dialog
        open={Boolean(previewDoc)}
        onOpenChange={(open) => !open && setPreviewDoc(null)}
      >
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{previewDoc?.title || "Document Preview"}</DialogTitle>
          </DialogHeader>
          {previewDoc && (
            <div className="mt-2 rounded-xl overflow-hidden border border-[#E6DFD1] bg-[#FAF8F2] p-2">
              {previewDoc.mimeType === "application/pdf" ? (
                <iframe
                  src={`/api/admin/farmers/${previewDoc.farmerId}/documents/${previewDoc.docId}`}
                  className="w-full h-[460px]"
                  title={previewDoc.title}
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/admin/farmers/${previewDoc.farmerId}/documents/${previewDoc.docId}`}
                  alt={previewDoc.title}
                  className="max-h-[460px] mx-auto object-contain"
                />
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function AdminFarmersPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminFarmersContent />
    </ProtectedRoute>
  );
}
