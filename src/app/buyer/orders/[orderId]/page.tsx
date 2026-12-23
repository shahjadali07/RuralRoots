"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  MapPin,
  Sprout,
  Truck,
  Clock,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  ORDER_STATUS_SEQUENCE,
  OrderTrackingResponse,
  orderApi,
} from "@/lib/api/orderApi";

function OrderTrackingContent({ orderId }: { orderId: string }) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tracking, setTracking] = useState<OrderTrackingResponse | null>(null);

  useEffect(() => {
    let active = true;
    orderApi
      .getOrderTracking(orderId)
      .then((res) => {
        if (active) setTracking(res.tracking);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load tracking",
          description:
            err instanceof Error ? err.message : "Order not found.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId, toast]);

  const currentIdx = tracking
    ? ORDER_STATUS_SEQUENCE.indexOf(tracking.currentStatus)
    : -1;

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Order Tracking"
      navItems={BUYER_NAV_ITEMS}
      headerTitle={tracking ? `Order ${tracking.orderId}` : "Order Tracking"}
      headerSubtitle="Live fulfillment updates and shipment details from your farm hosts."
      headerBadge={tracking ? `Status: ${tracking.currentStatus}` : undefined}
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/buyer/orders">
            <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> All Orders
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : !tracking ? (
        <EmptyState
          icon={Truck}
          title="Tracking information unavailable"
          description="We could not locate this order or you do not have permission to view it."
          actionLabel="Back to Orders"
          actionHref="/buyer/orders"
        />
      ) : (
        <div className="space-y-6 max-w-4xl">
          {/* Progress Stepper */}
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-[#6B7280]">
                  Placed on {new Date(tracking.placedAt).toLocaleString()}
                </p>
                <p className="text-sm font-semibold text-[#1B4332] mt-0.5">
                  Payment: {tracking.paymentMethod} ({tracking.paymentStatus}) •
                  Total: ₹{tracking.totalAmount}
                </p>
              </div>
              <Badge
                variant={
                  tracking.currentStatus === "Cancelled" ? "outline" : "forest"
                }
              >
                {tracking.currentStatus}
              </Badge>
            </div>

            {tracking.currentStatus !== "Cancelled" && (
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 pt-2">
                {ORDER_STATUS_SEQUENCE.map((step, idx) => {
                  const done = currentIdx >= idx;
                  return (
                    <div
                      key={step}
                      className={`rounded-xl p-3 text-center border text-xs transition-colors ${
                        done
                          ? "border-[#52B788] bg-[#D8F3DC]/40 text-[#1B4332] font-semibold"
                          : "border-[#E6DFD1] bg-[#FAF8F2] text-[#6B7280]"
                      }`}
                    >
                      <CheckCircle2
                        className={`h-4 w-4 mx-auto mb-1 ${
                          done ? "text-[#1B4332]" : "text-[#9CA3AF]"
                        }`}
                      />
                      {step}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Address & Farmer Shipments */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-2 text-sm">
              <h2 className="font-semibold text-[#1B4332] flex items-center gap-2 mb-2">
                <MapPin className="h-4 w-4 text-[#52B788]" />
                Delivery Address
              </h2>
              <p className="font-semibold text-[#1F2937]">
                {tracking.deliveryAddress.buyerName}
              </p>
              <p className="text-[#4B5563]">
                {tracking.deliveryAddress.completeAddress}
              </p>
              <p className="text-[#4B5563]">
                {tracking.deliveryAddress.district},{" "}
                {tracking.deliveryAddress.state} -{" "}
                {tracking.deliveryAddress.pincode}
              </p>
              <p className="text-xs text-[#6B7280]">
                Phone: {tracking.deliveryAddress.mobileNumber}
              </p>
              {tracking.deliveryAddress.instructions && (
                <p className="text-xs text-[#A47148]">
                  Note: {tracking.deliveryAddress.instructions}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3 text-sm">
              <h2 className="font-semibold text-[#1B4332] flex items-center gap-2">
                <Sprout className="h-4 w-4 text-[#52B788]" />
                Farm Fulfillments & Shipments
              </h2>
              {tracking.farmerFulfillments.map((ff) => {
                const farmerObj =
                  typeof ff.farmerId === "object" ? ff.farmerId : null;
                const farmObj =
                  typeof ff.farmId === "object" ? ff.farmId : null;
                return (
                  <div
                    key={ff._id}
                    className="rounded-xl bg-[#FAF8F2] border border-[#E6DFD1] p-3 space-y-1 text-xs"
                  >
                    <div className="flex justify-between font-semibold text-[#1B4332]">
                      <span>
                        {farmObj?.farmName || "Farm"}{" "}
                        {farmerObj?.fullName ? `• ${farmerObj.fullName}` : ""}
                      </span>
                      <span>{ff.status}</span>
                    </div>
                    {ff.shipmentDetails?.carrier && (
                      <p className="text-[#4B5563]">
                        Carrier: {ff.shipmentDetails.carrier}
                        {ff.shipmentDetails.trackingNumber
                          ? ` (Tracking: ${ff.shipmentDetails.trackingNumber})`
                          : ""}
                      </p>
                    )}
                    {ff.shipmentDetails?.estimatedDeliveryDate && (
                      <p className="text-[#4B5563]">
                        Est. Delivery:{" "}
                        {new Date(
                          ff.shipmentDetails.estimatedDeliveryDate
                        ).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chronological Timeline */}
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
            <h2 className="font-semibold text-[#1B4332] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#52B788]" />
              Order Progress Timeline
            </h2>
            <ol className="space-y-4 border-l-2 border-[#D8F3DC] pl-4 ml-2">
              {tracking.timeline.map((ev) => (
                <li key={ev._id} className="relative">
                  <span className="absolute -left-[23px] top-1 h-3 w-3 rounded-full bg-[#52B788] ring-4 ring-white" />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1B4332]">
                      {ev.status}
                    </span>
                    <span className="text-xs text-[#6B7280]">
                      {new Date(ev.updatedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B5563] mt-0.5">
                    {ev.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

async function OrderTrackingLoader({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  return (
    <ProtectedRoute allowedRoles={["tourist", "admin", "farmer"]}>
      <OrderTrackingContent orderId={decodeURIComponent(orderId)} />
    </ProtectedRoute>
  );
}

export default function BuyerOrderTrackingPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-sm text-[#6B7280]">Loading order tracking...</div>
      }
    >
      <OrderTrackingLoader params={params} />
    </Suspense>
  );
}
