"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Tractor,
  Sprout,
  ShieldCheck,
  CalendarCheck,
  CheckCircle2,
  IndianRupee,
  Clock,
  Search,
  BarChart3,
  ClipboardList,
  ArrowRight,
  RefreshCw,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { ADMIN_NAV_ITEMS } from "@/components/admin/adminNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import {
  AccountStatus,
  ApiClientError,
  authApi,
  AuthenticatedUser,
} from "@/lib/api/authApi";
import { adminApi, AdminDashboardResponse } from "@/lib/api/adminApi";
import {
  artisanBusinessApi,
  ArtisanBusinessRecord,
} from "@/lib/api/artisanBusinessApi";
import { formatCurrency } from "@/lib/utils";

function AdminDashboardContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [dash, setDash] = useState<AdminDashboardResponse | null>(null);
  const [pendingArtisans, setPendingArtisans] = useState<
    ArtisanBusinessRecord[]
  >([]);
  const [users, setUsers] = useState<AuthenticatedUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [statsRes, usersRes, artisanRes] = await Promise.all([
        adminApi.getDashboardStats(),
        authApi.adminGetUsers({
          role: roleFilter,
          status: statusFilter,
          search: search.trim(),
        }),
        artisanBusinessApi.adminGetPending().catch(() => ({ businesses: [] })),
      ]);
      setDash(statsRes);
      setUsers(usersRes.users);
      setPendingArtisans(artisanRes.businesses || []);
    } catch (err) {
      toast({
        title: "Failed to load admin dashboard",
        description:
          err instanceof ApiClientError ? err.message : "Please refresh.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [roleFilter, statusFilter, search, toast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminApi.getDashboardStats(),
      authApi.adminGetUsers({
        role: roleFilter,
        status: statusFilter,
        search: search.trim(),
      }),
    ])
      .then(([statsRes, usersRes]) => {
        if (!active) return;
        setDash(statsRes);
        setUsers(usersRes.users);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load admin dashboard",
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
  }, [roleFilter, statusFilter, search, toast]);

  const handleStatusChange = async (
    targetUser: AuthenticatedUser,
    nextStatus: AccountStatus
  ) => {
    setUpdatingId(targetUser._id);
    try {
      const res = await authApi.adminUpdateUserStatus(
        targetUser._id,
        nextStatus
      );
      toast({
        title: "Account Updated",
        description: res.message,
        variant: "success",
      });
      await loadAll();
    } catch (err) {
      toast({
        title: "Action Blocked",
        description:
          err instanceof ApiClientError ? err.message : "Update failed.",
        variant: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const maxReg = Math.max(
    1,
    ...(dash?.charts.monthlyRegistrations.map(
      (m) => m.farmers + m.tourists
    ) || [1])
  );
  const maxBookStat = Math.max(
    1,
    ...(dash?.charts.bookingStatistics.map((b) => b.count) || [1])
  );

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle={user?.email || "Administrator"}
      navItems={ADMIN_NAV_ITEMS}
      headerBadge="Role: Admin"
      headerTitle="Platform Control & Verification"
      headerSubtitle="Monitor registrations, verify farmers, approve farm listings, and audit bookings."
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/farmers">Verify Farmers</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/admin/farms">
              Review Farms <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      }
    >
      {loading || !dash ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-8">
          {/* 8 KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Total Farmers"
              value={dash.stats.totalFarmers}
              icon={Tractor}
              accent="forest"
            />
            <StatsCard
              label="Total Tourists"
              value={dash.stats.totalTourists}
              icon={Users}
              accent="sage"
            />
            <StatsCard
              label="Total Farms"
              value={dash.stats.totalFarms}
              icon={Sprout}
              accent="earth"
            />
            <StatsCard
              label="Pending Farmer Verifications"
              value={dash.stats.pendingFarmerVerifications}
              icon={ShieldCheck}
              accent="cream"
            />
            <StatsCard
              label="Pending Farm Approvals"
              value={dash.stats.pendingFarmApprovals}
              icon={Clock}
              accent="earth"
            />
            <StatsCard
              label="Total Bookings"
              value={dash.stats.totalBookings}
              icon={CalendarCheck}
              accent="sage"
            />
            <StatsCard
              label="Completed Bookings"
              value={dash.stats.completedBookings}
              icon={CheckCircle2}
              accent="forest"
            />
            <StatsCard
              label="Total Revenue"
              value={formatCurrency(dash.stats.totalRevenue)}
              icon={IndianRupee}
              accent="forest"
            />
          </div>

          {/* Quick Actions */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#1B4332] mb-3">
              Quick Admin Actions
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/farmers">
                  <ShieldCheck className="mr-1.5 h-4 w-4 text-[#52B788]" />
                  Farmer Verifications ({dash.stats.pendingFarmerVerifications})
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/applications">
                  <ShieldCheck className="mr-1.5 h-4 w-4 text-[#52B788]" />
                  Farm &amp; Business Verification (
                  {dash.stats.pendingFarmApprovals + pendingArtisans.length})
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/tourists">
                  <Users className="mr-1.5 h-4 w-4 text-[#1B4332]" />
                  Manage Tourists
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/bookings">
                  <CalendarCheck className="mr-1.5 h-4 w-4 text-[#A47148]" />
                  All Bookings
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/analytics">
                  <BarChart3 className="mr-1.5 h-4 w-4 text-[#52B788]" />
                  Reports &amp; Analytics
                </Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href="/admin/logs">
                  <ClipboardList className="mr-1.5 h-4 w-4 text-[#1B4332]" />
                  Activity Logs
                </Link>
              </Button>
            </div>
          </section>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#1B4332]">
                Monthly Registrations
              </h2>
              {dash.charts.monthlyRegistrations.length === 0 ? (
                <p className="text-xs text-[#6B7280]">No registration data yet.</p>
              ) : (
                <div className="space-y-3">
                  {dash.charts.monthlyRegistrations.map((row) => {
                    const total = row.farmers + row.tourists;
                    const pct = Math.round((total / maxReg) * 100);
                    return (
                      <div key={row.month} className="space-y-1 text-xs">
                        <div className="flex justify-between font-medium text-[#1B4332]">
                          <span>{row.month}</span>
                          <span>
                            {row.farmers} Farmers • {row.tourists} Tourists
                          </span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#EFECE3] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#52B788]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="font-serif text-lg font-semibold text-[#1B4332]">
                Booking Statistics
              </h2>
              <div className="space-y-3">
                {dash.charts.bookingStatistics.map((b) => {
                  const pct = Math.round((b.count / maxBookStat) * 100);
                  return (
                    <div key={b.status} className="space-y-1 text-xs">
                      <div className="flex justify-between font-medium text-[#1B4332] capitalize">
                        <span>{b.status}</span>
                        <span>{b.count}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-[#EFECE3] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#1B4332]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Activity Feeds */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#1B4332]">
                  Pending Farmer Verifications
                </h2>
                <Link
                  href="/admin/farmers"
                  className="text-xs font-medium text-[#52B788] hover:underline"
                >
                  Review all →
                </Link>
              </div>
              {dash.pendingVerificationRequests.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-2">
                  No pending farmer verification requests.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {dash.pendingVerificationRequests.map((f) => (
                    <li
                      key={f._id}
                      className="rounded-xl bg-[#FAF8F2] p-3 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-semibold text-[#1B4332]">
                          {f.fullName}
                        </p>
                        <p className="text-[#6B7280]">
                          {f.district}, {f.state} • {f.mobileNumber}
                        </p>
                      </div>
                      <Badge variant="earth">{f.verificationStatus}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-[#1B4332]">
                  Recently Submitted Farms
                </h2>
                <Link
                  href="/admin/farms"
                  className="text-xs font-medium text-[#52B788] hover:underline"
                >
                  Manage farms →
                </Link>
              </div>
              {dash.recentFarms.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-2">
                  No farms submitted yet.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {dash.recentFarms.map((farm) => (
                    <li
                      key={farm._id}
                      className="rounded-xl bg-[#FAF8F2] p-3 flex justify-between items-center"
                    >
                      <div>
                        <p className="font-semibold text-[#1B4332]">
                          {farm.farmName}
                        </p>
                        <p className="text-[#6B7280]">
                          {farm.location.district}, {farm.location.state}
                        </p>
                      </div>
                      <Badge
                        variant={
                          farm.verificationStatus === "Approved"
                            ? "forest"
                            : farm.verificationStatus === "Rejected"
                              ? "outline"
                              : "earth"
                        }
                      >
                        {farm.verificationStatus}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Pending Artisan Business Verification */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-[#1B4332]">
                Pending Artisan Business Verification ({pendingArtisans.length})
              </h2>
              <Link
                href="/admin/artisan-businesses"
                className="text-xs font-medium text-[#52B788] hover:underline"
              >
                Review all →
              </Link>
            </div>
            {pendingArtisans.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-2">
                No pending handloom &amp; artisan applications.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                {pendingArtisans.slice(0, 6).map((biz) => (
                  <div
                    key={biz._id}
                    className="rounded-xl bg-[#FAF8F2] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1B4332] truncate">
                        {biz.businessName}
                      </p>
                      <p className="text-[#6B7280] truncate">
                        {biz.ownerName} · {biz.location.district},{" "}
                        {biz.location.state}
                      </p>
                    </div>
                    <Button asChild size="sm" variant="outline">
                      <Link href="/admin/artisan-businesses">Review</Link>
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* User Account Directory */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                User Account Management
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="h-3.5 w-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search users..."
                    className="pl-8 h-9 text-xs w-48"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs"
                >
                  <option value="all">All Roles</option>
                  <option value="tourist">Tourist</option>
                  <option value="farmer">Farmer</option>
                  <option value="service_provider">Service Provider</option>
                  <option value="admin">Admin</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs"
                >
                  <option value="all">All Statuses</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={loadAll}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                    <th className="py-2.5 pr-3">Name</th>
                    <th className="py-2.5 pr-3">Email</th>
                    <th className="py-2.5 pr-3">Role</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE4]">
                  {users.slice(0, 15).map((u) => (
                    <tr key={u._id}>
                      <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                        {u.name}
                      </td>
                      <td className="py-2.5 pr-3 text-[#4B5563]">{u.email}</td>
                      <td className="py-2.5 pr-3 capitalize">{u.role}</td>
                      <td className="py-2.5 pr-3 capitalize">
                        <Badge
                          variant={
                            u.accountStatus === "active"
                              ? "forest"
                              : u.accountStatus === "suspended"
                                ? "outline"
                                : "earth"
                          }
                        >
                          {u.accountStatus}
                        </Badge>
                      </td>
                      <td className="py-2.5 text-right space-x-1.5">
                        {u.accountStatus !== "active" && (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={updatingId === u._id}
                            onClick={() => handleStatusChange(u, "active")}
                            className="h-7 text-[11px]"
                          >
                            Activate
                          </Button>
                        )}
                        {u.accountStatus !== "suspended" &&
                          u._id !== user?._id && (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={updatingId === u._id}
                              onClick={() => handleStatusChange(u, "suspended")}
                              className="h-7 text-[11px] text-red-600 border-red-200"
                            >
                              Suspend
                            </Button>
                          )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

export default function AdminDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["admin"]}>
      <AdminDashboardContent />
    </ProtectedRoute>
  );
}
