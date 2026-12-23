"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, PlusCircle, Edit3, AlertCircle } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { EmptyState } from "@/components/common/EmptyState";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  unifiedApi,
  UnifiedApplicationRecord,
} from "@/lib/api/unifiedApi";

function MyApplicationsContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [applications, setApplications] = useState<UnifiedApplicationRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    unifiedApi
      .getMyApplications()
      .then((res) => {
        if (active) setApplications(res.applications || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Applications",
          description:
            err instanceof ApiClientError ? err.message : "Try again.",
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

  return (
    <DashboardShell
      portalTitle="Farmer & Business Portal"
      portalSubtitle={user?.email || "Owner"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Unified Tracking"
      headerTitle="My Applications"
      headerSubtitle="Track verification status for all your registered farms and handloom/artisan businesses in one place."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farmer/farms/add">
            <PlusCircle className="h-4 w-4" />
            <span>New Registration</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No applications submitted yet"
          description="Register an agricultural, dairy, poultry, fishery, sericulture, or artisan & handicraft business."
          actionLabel="Start Registration"
          actionHref="/farmer/farms/add"
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const editHref =
              app.businessModel === "Farm"
                ? `/farmer/farms/add?edit=${app.businessId}`
                : `/farmer/artisan-businesses/add?edit=${app.businessId}`;

            return (
              <div
                key={app._id}
                className="rounded-3xl bg-white border border-[#1B4332]/10 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-sans text-lg font-bold text-[#1B4332]">
                      {app.businessName}
                    </h2>
                    <Badge variant="cream">{app.businessType}</Badge>
                    <Badge
                      className={
                        app.verificationStatus === "approved"
                          ? "bg-[#D8F3DC] text-[#1B4332]"
                          : app.verificationStatus === "rejected"
                            ? "bg-red-100 text-red-800"
                            : app.verificationStatus === "changes_requested"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-[#F8F5EC] text-[#A47148]"
                      }
                    >
                      {app.verificationStatus.replace("_", " ")}
                    </Badge>
                  </div>

                  <p className="text-xs text-[#1F2937]/70">
                    {app.location.villageOrCity}, {app.location.district},{" "}
                    {app.location.state} · Submitted{" "}
                    {new Date(app.submittedAt).toLocaleDateString()}
                  </p>

                  {(app.rejectionReason || app.requestedChanges) && (
                    <p className="text-xs text-red-700 flex items-center gap-1.5 pt-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        {app.requestedChanges || app.rejectionReason}
                      </span>
                    </p>
                  )}
                </div>

                <Button asChild size="sm" variant="outline">
                  <Link href={editHref}>
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit &amp; Resubmit</span>
                  </Link>
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerApplicationsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <MyApplicationsContent />
    </ProtectedRoute>
  );
}
