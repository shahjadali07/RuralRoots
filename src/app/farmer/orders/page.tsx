"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  Clock,
  CheckCircle2,
  IndianRupee,
  Truck,
  Loader2,
  MapPin,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  FarmerOrderRecord,
  FarmerOrderStats,
  OrderStatus,
  VALID_ORDER_TRANSITIONS,
  orderApi,
} from "@/lib/api/orderApi";

function FarmerOrdersContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<FarmerOrderRecord[]>([]);
  const [stats, setStats] = useState<FarmerOrderStats>({
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    cancelledOrders: 0,
    totalSales: 0,
  });
  const [filter, setFilter] = useState<"All" | "Pending" | "Completed" | "Cancelled">("All");

  // Per-order edit state
  const [busyId, setBusyId] = useState<string | null>(null);
  const [shipmentMap, setShipmentMap] = useState<
    Record<string, { carrier: string; trackingNumber: string; estimatedDeliveryDate: string }>
  >({});

  const loadOrders = async () => {
    const res = await orderApi.getFarmerOrders();
    setOrders(res.orders);
    setStats(res.stats);
  };

  useEffect(() => {
    let active = true;
    orderApi
      .getFarmerOrders()
      .then((res) => {
        if (!active) return;
        setOrders(res.orders);
        setStats(res.stats);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load farmer orders",
          description:
            err instanceof Error ? err.message : "Please try again shortly.",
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

  const handleStatusUpdate = async (
    orderId: string,
    nextStatus: OrderStatus
  ) => {
    setBusyId(orderId);
    const ship = shipmentMap[orderId] || {
      carrier: "",
      trackingNumber: "",
      estimatedDeliveryDate: "",
    };
    try {
      const res = await orderApi.updateFarmerOrderStatus(orderId, {
        status: nextStatus,
        carrier: ship.carrier,
        trackingNumber: ship.trackingNumber,
        estimatedDeliveryDate: ship.estimatedDeliveryDate,
      });
      await loadOrders();
      toast({
        title: "Order updated",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Status update failed",
        description:
          err instanceof Error ? err.message : "Invalid transition.",
        variant: "error",
      });
    } finally {
      setBusyId(null);
    }
  };

  const filtered = orders.filter((o) => {
    const st = o.fulfillment?.status;
    if (filter === "Pending") return st === "Pending";
    if (filter === "Completed") return st === "Delivered";
    if (filter === "Cancelled") return st === "Cancelled";
    return true;
  });

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Farmer Portal"
      navItems={FARMER_NAV_ITEMS}
      headerTitle="Farm Orders & Fulfillment"
      headerSubtitle="Review incoming buyer orders, update processing status, and manage shipments."
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Total Sales"
              value={`₹${stats.totalSales}`}
              helper="Non-cancelled orders"
              icon={IndianRupee}
              accent="forest"
            />
            <StatsCard
              label="Incoming / Pending"
              value={stats.pendingOrders}
              helper="Awaiting confirmation"
              icon={Clock}
              accent="earth"
            />
            <StatsCard
              label="Completed Orders"
              value={stats.completedOrders}
              helper="Delivered to buyers"
              icon={CheckCircle2}
              accent="sage"
            />
            <StatsCard
              label="Total Orders"
              value={stats.totalOrders}
              helper={`${stats.cancelledOrders} cancelled`}
              icon={Package}
              accent="cream"
            />
          </div>

          {/* Filter Tabs */}
          <div className="flex flex-wrap gap-2">
            {(["All", "Pending", "Completed", "Cancelled"] as const).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium border transition-colors ${
                    filter === tab
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-white text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Package}
              title={`No ${filter === "All" ? "" : filter.toLowerCase()} orders`}
              description="Incoming buyer orders for your listed produce will appear here."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((order) => {
                const ff = order.fulfillment;
                const currentStatus = ff.status;
                const allowedNext =
                  VALID_ORDER_TRANSITIONS[currentStatus] || [];
                const ship = shipmentMap[order.orderId] || {
                  carrier: ff.shipmentDetails?.carrier || "",
                  trackingNumber: ff.shipmentDetails?.trackingNumber || "",
                  estimatedDeliveryDate: ff.shipmentDetails
                    ?.estimatedDeliveryDate
                    ? new Date(ff.shipmentDetails.estimatedDeliveryDate)
                        .toISOString()
                        .slice(0, 10)
                    : "",
                };

                return (
                  <div
                    key={order._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F3EFE4] pb-3">
                      <div>
                        <p className="text-sm font-bold text-[#1B4332]">
                          {order.orderId}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          {new Date(order.createdAt).toLocaleDateString()} •{" "}
                          {order.paymentMethod} ({order.paymentStatus})
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge
                          variant={
                            currentStatus === "Cancelled"
                              ? "outline"
                              : currentStatus === "Pending"
                                ? "earth"
                                : "forest"
                          }
                        >
                          {currentStatus}
                        </Badge>
                        <span className="text-base font-bold text-[#1B4332]">
                          ₹{ff.subtotal}
                        </span>
                      </div>
                    </div>

                    {/* Items & Delivery Info */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                          Your Items
                        </p>
                        {ff.items.map((item, idx) => (
                          <div
                            key={`${item.productId}-${idx}`}
                            className="flex justify-between rounded-xl bg-[#FAF8F2] p-3 text-sm"
                          >
                            <span>
                              {item.productName} ({item.quantity} {item.unit})
                            </span>
                            <span className="font-semibold text-[#1B4332]">
                              ₹{item.subtotal}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-xl bg-[#FAF8F2] p-3.5 text-xs space-y-1">
                        <p className="font-semibold text-[#1B4332] flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#52B788]" />
                          Buyer & Delivery Details
                        </p>
                        <p className="font-medium text-[#1F2937]">
                          {order.deliveryAddress.buyerName} •{" "}
                          {order.deliveryAddress.mobileNumber}
                        </p>
                        <p className="text-[#4B5563]">
                          {order.deliveryAddress.completeAddress},{" "}
                          {order.deliveryAddress.district},{" "}
                          {order.deliveryAddress.state} -{" "}
                          {order.deliveryAddress.pincode}
                        </p>
                      </div>
                    </div>

                    {/* Shipment & Transition Controls */}
                    {allowedNext.length > 0 && (
                      <div className="rounded-xl border border-[#EFECE3] p-4 space-y-3 bg-[#FCFBF7]">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <Input
                            placeholder="Carrier (e.g. India Post)"
                            value={ship.carrier}
                            onChange={(e) =>
                              setShipmentMap((prev) => ({
                                ...prev,
                                [order.orderId]: {
                                  ...ship,
                                  carrier: e.target.value,
                                },
                              }))
                            }
                          />
                          <Input
                            placeholder="Tracking Number"
                            value={ship.trackingNumber}
                            onChange={(e) =>
                              setShipmentMap((prev) => ({
                                ...prev,
                                [order.orderId]: {
                                  ...ship,
                                  trackingNumber: e.target.value,
                                },
                              }))
                            }
                          />
                          <Input
                            type="date"
                            value={ship.estimatedDeliveryDate}
                            onChange={(e) =>
                              setShipmentMap((prev) => ({
                                ...prev,
                                [order.orderId]: {
                                  ...ship,
                                  estimatedDeliveryDate: e.target.value,
                                },
                              }))
                            }
                          />
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {allowedNext.map((nextSt) => (
                            <Button
                              key={nextSt}
                              type="button"
                              size="sm"
                              variant={
                                nextSt === "Cancelled" ? "outline" : "default"
                              }
                              disabled={busyId === order.orderId}
                              onClick={() =>
                                handleStatusUpdate(order.orderId, nextSt)
                              }
                              className={
                                nextSt === "Cancelled"
                                  ? "text-red-600 border-red-200 hover:bg-red-50"
                                  : ""
                              }
                            >
                              {busyId === order.orderId ? (
                                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Truck className="mr-1.5 h-3.5 w-3.5" />
                              )}
                              {nextSt === "Confirmed"
                                ? "Accept & Confirm"
                                : nextSt === "Cancelled"
                                  ? "Reject / Cancel"
                                  : `Mark ${nextSt}`}
                            </Button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerOrdersContent />
    </ProtectedRoute>
  );
}
