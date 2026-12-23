"use client";

import React, { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { adminApi, AdminActivityLogRecord } from "@/lib/api/adminApi";

function AdminLogsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState<AdminActivityLogRecord[]>([]);

  useEffect(() => {
    let active = true;
    adminApi
      .getActivityLogs(1)
      .then((res) => {
        if (active) setLogs(res.logs);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load activity logs",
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
  }, [toast]);

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle="Audit Trail"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Admin Activity Logs"
      headerSubtitle="Immutable audit trail of farmer verifications, farm approvals, and account status updates."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No activity logs yet"
          description="Administrative actions will be recorded here automatically."
        />
      ) : (
        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                <th className="py-2.5 pr-3">Timestamp</th>
                <th className="py-2.5 pr-3">Admin</th>
                <th className="py-2.5 pr-3">Action</th>
                <th className="py-2.5 pr-3">Target</th>
                <th className="py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3EFE4]">
              {logs.map((log) => (
                <tr key={log._id}>
                  <td className="py-3 pr-3 text-[#6B7280] whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-[#1B4332]">
                    {log.adminId?.name || "Admin"}
                  </td>
                  <td className="py-3 pr-3">
                    <Badge variant="cream">{log.actionType}</Badge>
                  </td>
                  <td className="py-3 pr-3 text-[#4B5563]">
                    {log.targetModel}
                  </td>
                  <td className="py-3 text-[#1F2937]">{log.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}

export default function AdminLogsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminLogsContent />
    </ProtectedRoute>
  );
}
