"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Tractor,
  Sprout,
  CalendarCheck,
  Wallet,
  PlusCircle,
  UserCog,
  Users,
  Star,
  CheckCircle2,
  XCircle,
  CalendarDays,
  Package,
  Trash2,
  Loader2,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { NotificationsPanel } from "@/components/dashboard/NotificationsPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { bookingApi, BookingStatus } from "@/lib/api/bookingApi";
import { farmerApi } from "@/lib/api/farmerApi";
import { dashboardApi, FarmerDashboardData } from "@/lib/api/dashboardApi";
import {
  FarmerEarningsOverview,
  paymentApi,
} from "@/lib/api/paymentApi";
import {
  lifecycleApi,
  LifecycleBookingRecord,
} from "@/lib/api/lifecycleApi";
import { formatCurrency } from "@/lib/utils";

function FarmerDashboardContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<FarmerDashboardData | null>(null);
  const [earnings, setEarnings] = useState<FarmerEarningsOverview | null>(
    null
  );
  const [cancellations, setCancellations] = useState<LifecycleBookingRecord[]>(
    []
  );
  const [busyBookingId, setBusyBookingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    const [res, earnRes, cancelRes] = await Promise.all([
      dashboardApi.getFarmerDashboard(),
      paymentApi.getFarmerEarnings().catch(() => null),
      lifecycleApi.getCancellationHistory().catch(() => ({ history: [] })),
    ]);
    setData(res);
    if (earnRes?.earnings) setEarnings(earnRes.earnings);
    setCancellations(cancelRes.history || []);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      dashboardApi.getFarmerDashboard(),
      paymentApi.getFarmerEarnings().catch(() => null),
      lifecycleApi.getCancellationHistory().catch(() => ({ history: [] })),
    ])
      .then(([res, earnRes, cancelRes]) => {
        if (!active) return;
        setData(res);
        if (earnRes?.earnings) setEarnings(earnRes.earnings);
        setCancellations(cancelRes.history || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load farmer dashboard",
          description:
            err instanceof Error ? err.message : "Please refresh the page.",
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

  const navItems: SidebarNavItem[] = [
    {
      label: "Farmer Overview",
      href: "/dashboard/farmer",
      icon: Tractor,
      exact: true,
    },
    { label: "My Farms & Gallery", href: "/farmer/farms", icon: Sprout },
    { label: "Register Farm", href: "/farmer/farms/add", icon: PlusCircle },
    {
      label: "Availability Calendar",
      href: "/farmer/availability",
      icon: CalendarDays,
    },
    { label: "Farm Bookings", href: "/farmer/bookings", icon: CalendarCheck },
    { label: "Produce Orders", href: "/farmer/orders", icon: Package },
    { label: "Farmer Profile", href: "/farmer/profile", icon: UserCog },
  ];

  const handleBookingDecision = async (id: string, status: BookingStatus) => {
    setBusyBookingId(id);
    try {
      const res = await bookingApi.updateBookingStatus(id, { status });
      await loadDashboard();
      toast({
        title: `Booking ${status}`,
        description: res.message,
        variant: status === "rejected" ? "info" : "success",
      });
    } catch (err) {
      toast({
        title: "Action failed",
        description:
          err instanceof Error ? err.message : "Could not update booking.",
        variant: "error",
      });
    } finally {
      setBusyBookingId(null);
    }
  };

  const handleDeleteFarm = async (farmId: string, farmName: string) => {
    if (!window.confirm(`Delete farm "${farmName}"?`)) return;
    try {
      await farmerApi.deleteFarm(farmId);
      await loadDashboard();
      toast({
        title: "Farm deleted",
        description: `${farmName} has been removed.`,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Delete failed",
        description:
          err instanceof Error ? err.message : "Could not delete farm.",
        variant: "error",
      });
    }
  };

  const pendingRequests =
    data?.bookings.filter((b) => b.status === "pending") || [];

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={user?.email || "Farmer Host"}
      navItems={navItems}
      headerBadge="Role: Farmer / Host"
      headerTitle={`Namaste, ${user?.name || "Farmer Host"}`}
      headerSubtitle="Manage your farm listings, visitor availability, booking requests, earnings, and guest reviews."
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/farmer/availability">
              <CalendarDays className="h-4 w-4 mr-1.5" />
              Calendar
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/farmer/farms/add">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              Add New Farm
            </Link>
          </Button>
        </div>
      }
    >
      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-8">
          {/* KPI Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Total Bookings"
              value={data.stats.totalBookings}
              helper={`${data.stats.pendingBookings} pending • ${data.stats.confirmedBookings} confirmed`}
              icon={CalendarCheck}
              accent="forest"
            />
            <StatsCard
              label="Total Visitors"
              value={data.stats.totalVisitors}
              helper="Confirmed & completed guests"
              icon={Users}
              accent="sage"
            />
            <StatsCard
              label="Total Earnings"
              value={formatCurrency(data.stats.totalEarnings)}
              helper={`Visits ${formatCurrency(data.stats.bookingEarnings)} • Produce ${formatCurrency(data.stats.produceSales)}`}
              icon={Wallet}
              accent="earth"
            />
            <StatsCard
              label="Guest Rating"
              value={
                data.stats.reviewsCount > 0
                  ? `${data.stats.averageRating} ★`
                  : "—"
              }
              helper={`${data.stats.reviewsCount} review(s) • ${data.stats.approvedFarms}/${data.stats.totalFarms} farms live`}
              icon={Star}
              accent="cream"
            />
          </div>

          {/* Pending Booking Requests + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-8 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                    Incoming Booking Requests ({pendingRequests.length})
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Accept or reject visitor requests with atomic capacity
                    locking.
                  </p>
                </div>
                <Link
                  href="/farmer/bookings"
                  className="text-xs font-semibold text-[#52B788] hover:underline"
                >
                  All bookings →
                </Link>
              </div>

              {pendingRequests.length === 0 ? (
                <EmptyState
                  icon={CalendarCheck}
                  title="No pending booking requests"
                  description="New visitor requests will appear here for your approval."
                  actionLabel="Configure Availability"
                  actionHref="/farmer/availability"
                />
              ) : (
                <div className="space-y-3">
                  {pendingRequests.slice(0, 5).map((b) => {
                    const customer =
                      typeof b.customer === "object" ? b.customer : null;
                    const farm = typeof b.farm === "object" ? b.farm : null;
                    const busy = busyBookingId === b._id;
                    return (
                      <div
                        key={b._id}
                        className="rounded-xl border border-[#EFECE3] bg-[#FAF8F2] p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1B4332]">
                            {customer?.name || "Guest"} •{" "}
                            {farm?.farmName || "Farm"}
                          </p>
                          <p className="text-xs text-[#4B5563] mt-0.5">
                            {b.bookingDate} • {b.timeSlot} • {b.visitors}{" "}
                            visitor(s) •{" "}
                            <strong>{formatCurrency(b.totalAmount)}</strong>
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() =>
                              handleBookingDecision(b._id, "confirmed")
                            }
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            )}
                            Accept
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              handleBookingDecision(b._id, "rejected")
                            }
                            className="text-red-600 border-red-200 hover:bg-red-50"
                          >
                            <XCircle className="h-3.5 w-3.5 mr-1" />
                            Reject
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            <div className="lg:col-span-4 space-y-6">
              <NotificationsPanel notifications={data.notifications} />
            </div>
          </div>

          {/* Farm Listings & Gallery Management */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  My Farm Listings &amp; Galleries ({data.farms.length})
                </h2>
                <p className="text-xs text-[#6B7280]">
                  Manage farm details, images, and verification status.
                </p>
              </div>
              <Button asChild size="sm" variant="outline">
                <Link href="/farmer/farms">Manage All Farms</Link>
              </Button>
            </div>

            {data.farms.length === 0 ? (
              <EmptyState
                icon={Sprout}
                title="No farms registered"
                description="Register your first farm to start welcoming visitors and listing produce."
                actionLabel="Register Farm"
                actionHref="/farmer/farms/add"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {data.farms.map((farm) => (
                  <div
                    key={farm._id}
                    className="rounded-2xl border border-[#EFECE3] bg-[#FAF8F2] overflow-hidden flex flex-col"
                  >
                    <div className="relative h-36 bg-[#EFECE3]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={farm.farmImages?.[0] || "/images/farm-coorg.jpg"}
                        alt={farm.farmName}
                        className="h-full w-full object-cover"
                      />
                      <Badge
                        variant={
                          farm.verificationStatus === "Approved"
                            ? "forest"
                            : farm.verificationStatus === "Rejected"
                              ? "outline"
                              : "earth"
                        }
                        className="absolute top-2.5 right-2.5"
                      >
                        {farm.verificationStatus}
                      </Badge>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h3 className="font-semibold text-[#1B4332] line-clamp-1">
                          {farm.farmName}
                        </h3>
                        <p className="text-xs text-[#6B7280] mt-0.5">
                          {farm.location.village}, {farm.location.district} •{" "}
                          {farm.landArea} {farm.landAreaUnit}
                        </p>
                        <p className="text-[11px] text-[#A47148] mt-1">
                          {farm.farmImages?.length || 0} gallery photo(s)
                        </p>
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[#E6DFD1] text-xs">
                        <Link
                          href="/farmer/farms"
                          className="font-semibold text-[#1B4332] hover:underline"
                        >
                          Edit &amp; Gallery
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            handleDeleteFarm(farm._id, farm.farmName)
                          }
                          className="text-red-600 inline-flex items-center gap-1 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Earnings & Transaction History + Guest Reviews */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <section className="lg:col-span-7 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Earnings &amp; Transaction History
              </h2>
              {data.transactions.length === 0 ? (
                <p className="text-sm text-[#6B7280] py-4">
                  Confirmed bookings and produce orders will appear here.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E6DFD1] text-[#6B7280] uppercase">
                        <th className="py-2 pr-3">Ref</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Party</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EFE4]">
                      {data.transactions.slice(0, 10).map((tx) => (
                        <tr key={tx.id}>
                          <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                            {tx.reference}
                          </td>
                          <td className="py-2.5 pr-3 text-[#4B5563]">
                            {tx.type}
                          </td>
                          <td className="py-2.5 pr-3 text-[#4B5563]">
                            {tx.party}
                          </td>
                          <td className="py-2.5 pr-3 capitalize">
                            {tx.status}
                          </td>
                          <td className="py-2.5 text-right font-bold text-[#1B4332]">
                            {formatCurrency(tx.amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="lg:col-span-5 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Guest Reviews ({data.reviews.length})
              </h2>
              {data.reviews.length === 0 ? (
                <p className="text-sm text-[#6B7280] py-4">
                  No guest reviews received yet.
                </p>
              ) : (
                <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                  {data.reviews.map((rev) => {
                    const farmName =
                      typeof rev.farmId === "object"
                        ? rev.farmId.farmName
                        : "Farm";
                    return (
                      <div
                        key={rev._id}
                        className="rounded-xl bg-[#FAF8F2] border border-[#EFECE3] p-3.5 text-xs space-y-1"
                      >
                        <div className="flex justify-between font-semibold text-[#1B4332]">
                          <span>
                            {rev.reviewerName} • {farmName}
                          </span>
                          <span>★ {rev.rating}/5</span>
                        </div>
                        <p className="text-[#4B5563]">{rev.comment}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* Simulated Earnings Overview (Demo Mode) */}
          {earnings && (
            <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                    Simulated Earnings Overview (Demo Mode)
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    {earnings.disclaimer}
                  </p>
                </div>
                <Badge variant="earth">DEMO EARNINGS</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-4">
                  <p className="text-xs text-[#6B7280]">
                    Total Confirmed Booking Value (Simulated)
                  </p>
                  <p className="text-xl font-bold text-[#1B4332] mt-1">
                    {formatCurrency(earnings.totalConfirmedValue)}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-4">
                  <p className="text-xs text-[#6B7280]">
                    Paid Bookings (Demo)
                  </p>
                  <p className="text-xl font-bold text-[#1B4332] mt-1">
                    {earnings.paidBookingsCount}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-4">
                  <p className="text-xs text-[#6B7280]">
                    Refunded Booking Amounts (Demo)
                  </p>
                  <p className="text-xl font-bold text-red-700 mt-1">
                    {formatCurrency(earnings.refundedAmount)}
                  </p>
                </div>
              </div>

              {earnings.records.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#F3EFE4] text-[#6B7280]">
                        <th className="py-2 pr-3">Payment Ref</th>
                        <th className="py-2 pr-3">Booking</th>
                        <th className="py-2 pr-3">Farm</th>
                        <th className="py-2 pr-3">Method</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3EFE4]">
                      {earnings.records.slice(0, 10).map((r) => {
                        const bk =
                          typeof r.bookingId === "object" ? r.bookingId : null;
                        const fm =
                          typeof r.farmId === "object" ? r.farmId : null;
                        return (
                          <tr key={r._id}>
                            <td className="py-2 pr-3 font-semibold text-[#1B4332]">
                              {r.paymentReference}
                            </td>
                            <td className="py-2 pr-3 text-[#4B5563]">
                              {bk?.bookingCode || "—"}
                            </td>
                            <td className="py-2 pr-3 text-[#4B5563]">
                              {fm?.farmName || "Farm"}
                            </td>
                            <td className="py-2 pr-3 text-[#4B5563]">
                              {r.paymentMethod}
                            </td>
                            <td className="py-2 pr-3">
                              <Badge
                                variant={
                                  r.status === "SUCCESS" ? "forest" : "outline"
                                }
                              >
                                {r.status}
                              </Badge>
                            </td>
                            <td className="py-2 text-right font-bold text-[#1B4332]">
                              {formatCurrency(r.amount)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* Cancellation History & Host Decisions */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Cancellations &amp; Admin Decisions
                </h2>
                <p className="text-xs text-[#6B7280]">
                  View cancelled bookings, cancellation reasons, and admin
                  resolutions for your farms.
                </p>
              </div>
              <Badge variant="cream">{cancellations.length} Record(s)</Badge>
            </div>

            {cancellations.length === 0 ? (
              <p className="text-sm text-[#6B7280] py-2">
                No cancelled bookings or cancellation requests on your farms.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#F3EFE4] text-[#6B7280]">
                      <th className="py-2 pr-3">Booking</th>
                      <th className="py-2 pr-3">Farm</th>
                      <th className="py-2 pr-3">Requested By</th>
                      <th className="py-2 pr-3">Reason</th>
                      <th className="py-2 pr-3">Admin Decision</th>
                      <th className="py-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3EFE4]">
                    {cancellations.map((c) => (
                      <tr key={c._id}>
                        <td className="py-2.5 pr-3 font-semibold text-[#1B4332]">
                          {c.bookingCode}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {c.farm?.farmName || "Farm"}
                        </td>
                        <td className="py-2.5 pr-3 capitalize text-[#4B5563]">
                          {c.cancellationRequest?.requestedByRole || "tourist"}
                        </td>
                        <td className="py-2.5 pr-3 text-[#4B5563]">
                          {c.cancellationRequest?.reason || "Cancelled"}
                        </td>
                        <td className="py-2.5 pr-3 text-[#6B7280]">
                          {c.cancellationRequest?.adminDecisionReason || "Pending"}
                        </td>
                        <td className="py-2.5 text-right">
                          <Badge variant="earth">
                            {c.cancellationRequest?.status ||
                              c.lifecycleStatus ||
                              c.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerDashboardContent />
    </ProtectedRoute>
  );
}
