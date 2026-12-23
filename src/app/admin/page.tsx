"use client";

import React, { useState } from "react";
import {
  Users,
  Tractor,
  Sprout,
  CalendarCheck,
  ShieldCheck,
  Check,
  X,
  Search,
  BarChart3,
  UserCheck,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/common/StatsCard";
import { RevenueChart } from "@/components/dashboard/RevenueChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  ADMIN_PLATFORM_REVENUE,
  INITIAL_ADMIN_USERS,
  INITIAL_FARM_APPROVALS,
  INITIAL_FARMER_REQUESTS,
} from "@/data/dashboardData";
import {
  AdminFarmApproval,
  AdminFarmerRequest,
  AdminUserRecord,
} from "@/types";
import { cn, formatCurrency } from "@/lib/utils";

type AdminSection = "overview" | "farmers" | "farms" | "users";

export default function AdminDashboardPage() {
  const { toast } = useToast();
  const [section, setSection] = useState<AdminSection>("overview");

  const [farmerRequests, setFarmerRequests] = useState<AdminFarmerRequest[]>(
    INITIAL_FARMER_REQUESTS
  );
  const [farmApprovals, setFarmApprovals] = useState<AdminFarmApproval[]>(
    INITIAL_FARM_APPROVALS
  );
  const [users, setUsers] = useState<AdminUserRecord[]>(INITIAL_ADMIN_USERS);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "tourist" | "farmer">(
    "all"
  );

  const pendingFarmers = farmerRequests.filter(
    (r) => r.status === "pending"
  ).length;
  const pendingFarms = farmApprovals.filter(
    (f) => f.status === "pending"
  ).length;

  const navItems: SidebarNavItem[] = [
    { label: "Platform Overview", href: "/admin", icon: BarChart3, exact: true },
    { label: "Explore Public Farms", href: "/farms", icon: Sprout },
    { label: "Host Portal", href: "/host/dashboard", icon: Tractor },
  ];

  const handleFarmerDecision = (id: string, status: "approved" | "rejected") => {
    setFarmerRequests((prev) =>
      prev.map((req) => (req.id === id ? { ...req, status } : req))
    );
    toast({
      title:
        status === "approved"
          ? "Farmer Verification Approved"
          : "Farmer Application Rejected",
      description:
        status === "approved"
          ? "Farmer host can now publish homestead listings."
          : "Feedback email queued for the applicant.",
      variant: status === "approved" ? "success" : "info",
    });
  };

  const handleFarmDecision = (id: string, status: "approved" | "rejected") => {
    setFarmApprovals((prev) =>
      prev.map((farm) => (farm.id === id ? { ...farm, status } : farm))
    );
    toast({
      title:
        status === "approved"
          ? "Farm Listing Published"
          : "Farm Listing Returned",
      description:
        status === "approved"
          ? "The farmstay is now visible in public search."
          : "Host has been asked to update photos & safety checklist.",
      variant: status === "approved" ? "success" : "info",
    });
  };

  const toggleUserStatus = (id: string) => {
    setUsers((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === "active" ? "suspended" : "active" }
          : u
      )
    );
    toast({
      title: "User Status Updated",
      description: "Account access permissions have been updated.",
      variant: "info",
    });
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch =
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.location.toLowerCase().includes(userSearch.toLowerCase());
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const totalPlatformRevenue = ADMIN_PLATFORM_REVENUE.reduce(
    (sum, item) => sum + item.amount,
    0
  );

  return (
    <DashboardShell
      portalTitle="RuralRoots Admin"
      portalSubtitle="Operations Console"
      navItems={navItems}
      headerBadge="Platform Administration"
      headerTitle="RuralRoots Operations & Trust"
      headerSubtitle="Monitor platform growth, verify farming families, and moderate homestead quality."
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          label="Total Users"
          value="1,482"
          trend="+14% this month"
          icon={Users}
          accent="forest"
        />
        <StatsCard
          label="Registered Farmers"
          value={64}
          trend={`${pendingFarmers} pending`}
          icon={Tractor}
          accent="sage"
        />
        <StatsCard
          label="Total Farms"
          value={78}
          trend={`${pendingFarms} awaiting review`}
          icon={Sprout}
          accent="earth"
        />
        <StatsCard
          label="Total Bookings"
          value={439}
          trend={formatCurrency(totalPlatformRevenue)}
          icon={CalendarCheck}
          accent="cream"
        />
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 border border-[#1B4332]/10 shadow-xs">
        {(
          [
            { id: "overview", label: "Revenue & Overview" },
            {
              id: "farmers",
              label: `Farmer Verifications (${pendingFarmers})`,
            },
            { id: "farms", label: `Farm Approvals (${pendingFarms})` },
            { id: "users", label: `User Management (${users.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={cn(
              "rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
              section === tab.id
                ? "bg-[#1B4332] text-white shadow-xs"
                : "text-[#1F2937]/75 hover:bg-[#F8F5EC]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Revenue Overview */}
      {section === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <RevenueChart
              data={ADMIN_PLATFORM_REVENUE}
              title="Platform Gross Booking Volume"
              subtitle="Monthly GMV across 24 rural villages (INR)"
            />
          </div>
          <div className="lg:col-span-4 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4">
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Moderation Queue
            </h3>
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#F8F5EC] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                    Farmer KYC
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#1B4332]">
                    {pendingFarmers} Pending
                  </p>
                </div>
                <Button size="sm" onClick={() => setSection("farmers")}>
                  Review
                </Button>
              </div>
              <div className="rounded-2xl bg-[#F8F5EC] p-4 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                    Farm Listings
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#1B4332]">
                    {pendingFarms} Pending
                  </p>
                </div>
                <Button size="sm" onClick={() => setSection("farms")}>
                  Review
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Farmer Verification Requests */}
      {(section === "overview" || section === "farmers") && (
        <section className="rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-[#1B4332]/10 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Farmer Verification Requests
              </h2>
              <p className="text-xs text-[#1F2937]/65 mt-0.5">
                Verify land ownership, organic practices, and local hospitality
                readiness.
              </p>
            </div>
            <ShieldCheck className="h-5 w-5 text-[#52B788]" />
          </div>

          <div className="divide-y divide-[#1B4332]/8">
            {farmerRequests.map((req) => (
              <div
                key={req.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#1B4332]">{req.name}</h3>
                    <Badge
                      className={cn(
                        req.documentsVerified
                          ? "bg-[#D8F3DC] text-[#1B4332]"
                          : "bg-amber-100 text-amber-800"
                      )}
                    >
                      {req.documentsVerified ? "KYC Verified" : "KYC Pending"}
                    </Badge>
                    <Badge
                      className={cn(
                        req.status === "approved"
                          ? "bg-[#1B4332] text-white"
                          : req.status === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-[#F8F5EC] text-[#A47148]"
                      )}
                    >
                      {req.status}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-[#1F2937]/85">
                    {req.farmName} · {req.farmType}
                  </p>
                  <p className="text-xs text-[#1F2937]/60">
                    {req.village}, {req.state} · Submitted {req.submittedAt}
                  </p>
                </div>

                {req.status === "pending" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleFarmerDecision(req.id, "rejected")}
                      className="border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleFarmerDecision(req.id, "approved")}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Farm Approval Management */}
      {(section === "overview" || section === "farms") && (
        <section className="rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-[#1B4332]/10">
            <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
              Farm Approval Management
            </h2>
            <p className="text-xs text-[#1F2937]/65 mt-0.5">
              Approve new farmstay listings before they go live in Explore
              Farms.
            </p>
          </div>

          <div className="divide-y divide-[#1B4332]/8">
            {farmApprovals.map((farm) => (
              <div
                key={farm.id}
                className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#1B4332]">
                      {farm.title}
                    </h3>
                    <Badge
                      className={cn(
                        farm.status === "approved"
                          ? "bg-[#D8F3DC] text-[#1B4332]"
                          : farm.status === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      )}
                    >
                      {farm.status}
                    </Badge>
                  </div>
                  <p className="text-sm text-[#1F2937]/80">
                    Host: {farm.hostName} · {farm.location}
                  </p>
                  <p className="text-xs text-[#A47148] font-semibold">
                    {formatCurrency(farm.pricePerNight)} / night ·{" "}
                    {farm.farmType}
                  </p>
                </div>

                {farm.status === "pending" && (
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleFarmDecision(farm.id, "rejected")}
                      className="border-red-200 text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleFarmDecision(farm.id, "approved")}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve Listing
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* User Management */}
      {(section === "overview" || section === "users") && (
        <section className="rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-[#1B4332]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                User Management
              </h2>
              <p className="text-xs text-[#1F2937]/65 mt-0.5">
                Search tourists and registered farmer hosts across the platform.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-56">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
                <Input
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search users..."
                  className="h-10 pl-9 text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) =>
                  setRoleFilter(e.target.value as "all" | "tourist" | "farmer")
                }
                className="h-10 rounded-full border border-[#1B4332]/15 bg-[#F8F5EC] px-3.5 text-xs font-semibold text-[#1B4332]"
              >
                <option value="all">All Roles</option>
                <option value="tourist">Tourists</option>
                <option value="farmer">Farmers</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F8F5EC] text-xs uppercase tracking-wider text-[#A47148]">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">User</th>
                  <th className="px-6 py-3.5 font-semibold">Role</th>
                  <th className="px-6 py-3.5 font-semibold">Location</th>
                  <th className="px-6 py-3.5 font-semibold">Activity</th>
                  <th className="px-6 py-3.5 font-semibold">Status</th>
                  <th className="px-6 py-3.5 font-semibold text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B4332]/8">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-[#F8F5EC]/50">
                    <td className="px-6 py-4">
                      <p className="font-semibold text-[#1B4332]">
                        {user.name}
                      </p>
                      <p className="text-xs text-[#1F2937]/60">{user.email}</p>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="cream" className="capitalize">
                        {user.role}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-xs text-[#1F2937]/75">
                      {user.location}
                    </td>
                    <td className="px-6 py-4 text-xs text-[#1F2937]/75">
                      {user.bookingsCount} bookings · Joined {user.joinedAt}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        className={cn(
                          user.status === "active"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : "bg-red-100 text-red-700"
                        )}
                      >
                        {user.status}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => toggleUserStatus(user.id)}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>
                          {user.status === "active" ? "Suspend" : "Activate"}
                        </span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </DashboardShell>
  );
}
