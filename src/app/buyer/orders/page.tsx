"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Package,
  Truck,
  XCircle,
  ArrowRight,
  Loader2,
  Sprout,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { OrderRecord, OrderStatus, orderApi } from "@/lib/api/orderApi";

const STATUS_BADGE: Record<
  OrderStatus,
  "default" | "forest" | "earth" | "cream" | "outline"
> = {
  Pending: "earth",
  Confirmed: "forest",
  Processing: "forest",
  "Ready for Dispatch": "forest",
  Shipped: "default",
  Delivered: "forest",
  Cancelled: "outline",
};

function BuyerOrdersContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    orderApi
      .getMyOrders()
      .then((res) => {
        if (active) setOrders(res.orders);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load orders",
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

  const handleCancel = async (orderId: string) => {
    if (!window.confirm(`Cancel order ${orderId}? Inventory will be restored.`)) {
      return;
    }
    setCancellingId(orderId);
    try {
      const res = await orderApi.cancelOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? res.order : o))
      );
      toast({
        title: "Order cancelled",
        description: res.message,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Cancellation failed",
        description:
          err instanceof Error ? err.message : "Order cannot be cancelled.",
        variant: "error",
      });
    } finally {
      setCancellingId(null);
    }
  };

  const filtered =
    filterStatus === "All"
      ? orders
      : orders.filter((o) => o.orderStatus === filterStatus);

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle="My Orders"
      headerSubtitle="Track your farm produce orders, payment status, and delivery progress."
      headerActions={
        <Button asChild size="sm">
          <Link href="/products">
            Browse Produce <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No orders placed yet"
          description="When you order fresh produce from verified farmers, your orders and tracking details will appear here."
          actionLabel="Explore Produce"
          actionHref="/products"
        />
      ) : (
        <div className="space-y-5">
          {/* Status Filter */}
          <div className="flex flex-wrap gap-2">
            {[
              "All",
              "Pending",
              "Confirmed",
              "Processing",
              "Ready for Dispatch",
              "Shipped",
              "Delivered",
              "Cancelled",
            ].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilterStatus(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  filterStatus === status
                    ? "bg-[#1B4332] text-white border-[#1B4332]"
                    : "bg-white text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Package}
              title={`No ${filterStatus} orders`}
              description="Try selecting a different status filter above."
            />
          ) : (
            <div className="space-y-4">
              {filtered.map((order) => (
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
                        Placed on{" "}
                        {new Date(order.createdAt).toLocaleDateString()} •{" "}
                        {order.paymentMethod} ({order.paymentStatus})
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant={STATUS_BADGE[order.orderStatus]}>
                        {order.orderStatus}
                      </Badge>
                      <span className="text-base font-bold text-[#1B4332]">
                        ₹{order.totalAmount}
                      </span>
                    </div>
                  </div>

                  {/* Products Ordered */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {order.items.map((item, idx) => (
                      <div
                        key={`${item.productId}-${idx}`}
                        className="flex items-center justify-between rounded-xl bg-[#FAF8F2] p-3 text-sm"
                      >
                        <div>
                          <p className="font-medium text-[#1B4332]">
                            {item.productName}
                          </p>
                          <p className="text-xs text-[#6B7280]">
                            {item.quantity} {item.unit} × ₹{item.unitPrice}
                          </p>
                        </div>
                        <span className="font-semibold text-[#1B4332]">
                          ₹{item.subtotal}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Farmer info + Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap gap-2 text-xs text-[#6B7280]">
                      {order.farmerFulfillments.map((ff) => {
                        const farmerObj =
                          typeof ff.farmerId === "object" ? ff.farmerId : null;
                        const farmObj =
                          typeof ff.farmId === "object" ? ff.farmId : null;
                        return (
                          <span
                            key={ff._id}
                            className="inline-flex items-center gap-1 rounded-full bg-[#F8F5EC] px-2.5 py-1 border border-[#E6DFD1]"
                          >
                            <Sprout className="h-3 w-3 text-[#52B788]" />
                            {farmObj?.farmName || "Farm"}
                            {farmerObj?.fullName
                              ? ` (${farmerObj.fullName})`
                              : ""}
                            {" • "}
                            <strong className="text-[#1B4332]">
                              {ff.status}
                            </strong>
                          </span>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-2">
                      {["Pending", "Confirmed"].includes(order.orderStatus) && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={cancellingId === order.orderId}
                          onClick={() => handleCancel(order.orderId)}
                          className="text-red-600 border-red-200 hover:bg-red-50"
                        >
                          {cancellingId === order.orderId ? (
                            <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <XCircle className="mr-1.5 h-3.5 w-3.5" />
                          )}
                          Cancel
                        </Button>
                      )}
                      <Button asChild size="sm">
                        <Link
                          href={`/buyer/orders/${encodeURIComponent(
                            order.orderId
                          )}`}
                        >
                          <Truck className="mr-1.5 h-3.5 w-3.5" />
                          Track Order
                        </Link>
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function BuyerOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerOrdersContent />
    </ProtectedRoute>
  );
}
