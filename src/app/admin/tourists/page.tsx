"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, Search, Ban, CheckCircle2, Eye } from "lucide-react";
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
import { authApi } from "@/lib/api/authApi";
import {
  adminApi,
  AdminBookingRecord,
  AdminTouristRecord,
} from "@/lib/api/adminApi";

function AdminTouristsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tourists, setTourists] = useState<AdminTouristRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [detailModal, setDetailModal] = useState<{
    tourist: AdminTouristRecord;
    bookings: AdminBookingRecord[];
  } | null>(null);

  const loadTourists = useCallback(async () => {
    try {
      const res = await adminApi.getTourists({
        status: statusFilter,
        search: search.trim(),
      });
      setTourists(res.tourists);
    } catch (err) {
      toast({
        title: "Failed to load tourists",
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
      .getTourists({
        status: statusFilter,
        search: search.trim(),
      })
      .then((res) => {
        if (active) setTourists(res.tourists);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load tourists",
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

  const handleToggleBlock = async (t: AdminTouristRecord) => {
    const next = t.accountStatus === "suspended" ? "active" : "suspended";
    try {
      const res = await authApi.adminUpdateUserStatus(t._id, next);
      toast({ title: "Account Updated", description: res.message, variant: "info" });
      await loadTourists();
    } catch (err) {
      toast({
        title: "Action failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const openDetails = async (id: string) => {
    try {
      const res = await adminApi.getTouristDetails(id);
      setDetailModal({ tourist: res.tourist, bookings: res.bookings });
    } catch (err) {
      toast({
        title: "Could not load tourist details",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle="Tourist Management"
      navItems={ADMIN_NAV_ITEMS}
      headerTitle="Tourist Management"
      headerSubtitle="View registered tourists, inspect booking histories, and manage account access."
    >
      <div className="space-y-6">
        <div className="rounded-2xl border border-[#E6DFD1] bg-white p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="h-4 w-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tourists by name, email, or phone..."
              className="pl-9"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 rounded-lg border border-[#D8D0C0] bg-white px-3 text-xs font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : tourists.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No tourists found"
            description="No registered tourists match your search."
          />
        ) : (
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 pr-3">Email &amp; Phone</th>
                  <th className="py-2.5 pr-3">Registered</th>
                  <th className="py-2.5 pr-3">Bookings</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3EFE4]">
                {tourists.map((t) => (
                  <tr key={t._id}>
                    <td className="py-3 pr-3 font-semibold text-[#1B4332]">
                      {t.name}
                    </td>
                    <td className="py-3 pr-3 text-[#4B5563]">
                      {t.email}
                      <span className="block text-[11px] text-[#6B7280]">
                        {t.phone}
                      </span>
                    </td>
                    <td className="py-3 pr-3 text-[#6B7280]">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pr-3 font-semibold text-[#1B4332]">
                      {t.bookingsCount}
                    </td>
                    <td className="py-3 pr-3">
                      <Badge
                        variant={
                          t.accountStatus === "active" ? "forest" : "outline"
                        }
                      >
                        {t.accountStatus}
                      </Badge>
                    </td>
                    <td className="py-3 text-right space-x-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => openDetails(t._id)}
                        className="h-7 text-[11px]"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        History
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleBlock(t)}
                        className={`h-7 text-[11px] ${
                          t.accountStatus === "suspended"
                            ? "text-[#1B4332]"
                            : "text-red-600 border-red-200"
                        }`}
                      >
                        {t.accountStatus === "suspended" ? (
                          <>
                            <CheckCircle2 className="h-3 w-3 mr-1" />
                            Unblock
                          </>
                        ) : (
                          <>
                            <Ban className="h-3 w-3 mr-1" />
                            Block
                          </>
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Dialog
        open={Boolean(detailModal)}
        onOpenChange={(open) => !open && setDetailModal(null)}
      >
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {detailModal?.tourist.name} — Booking History
            </DialogTitle>
          </DialogHeader>
          {detailModal && (
            <div className="space-y-3 mt-2 max-h-96 overflow-y-auto text-xs">
              {detailModal.bookings.length === 0 ? (
                <p className="text-[#6B7280]">No bookings recorded yet.</p>
              ) : (
                detailModal.bookings.map((b) => (
                  <div
                    key={b._id}
                    className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-3 flex justify-between"
                  >
                    <div>
                      <p className="font-semibold text-[#1B4332]">
                        {b.bookingCode} • {b.farm?.farmName || "Farm"}
                      </p>
                      <p className="text-[#6B7280]">
                        {b.bookingDate} • {b.timeSlot} • {b.visitors} guest(s)
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge variant="earth">{b.status}</Badge>
                      <p className="font-bold text-[#1B4332] mt-1">
                        ₹{b.totalAmount}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}

export default function AdminTouristsPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminTouristsContent />
    </ProtectedRoute>
  );
}
