"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  ArrowRight,
  Sprout,
  Loader2,
  ShoppingBasket,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { CartRecord, orderApi } from "@/lib/api/orderApi";

function BuyerCartContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [cart, setCart] = useState<CartRecord | null>(null);

  const fetchCart = useCallback(async () => {
    try {
      const res = await orderApi.getCart();
      setCart(res.cart);
    } catch (err) {
      toast({
        title: "Could not load cart",
        description:
          err instanceof Error ? err.message : "Please try again shortly.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    orderApi
      .getCart()
      .then((res) => {
        if (active) setCart(res.cart);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load cart",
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

  const handleQuantityChange = async (itemId: string, nextQty: number) => {
    if (nextQty < 1) return;
    setBusyItemId(itemId);
    try {
      const res = await orderApi.updateCartItem(itemId, nextQty);
      setCart(res.cart);
    } catch (err) {
      toast({
        title: "Quantity update failed",
        description:
          err instanceof Error ? err.message : "Stock limit reached.",
        variant: "error",
      });
      await fetchCart();
    } finally {
      setBusyItemId(null);
    }
  };

  const handleRemove = async (itemId: string) => {
    setBusyItemId(itemId);
    try {
      const res = await orderApi.removeCartItem(itemId);
      setCart(res.cart);
      toast({
        title: "Item removed",
        description: "Removed product from your cart.",
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Could not remove item",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setBusyItemId(null);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle="Shopping Cart"
      headerSubtitle="Review fresh farm produce from verified Indian farmers before checkout."
      headerBadge={
        cart ? `${cart.itemCount} item${cart.itemCount === 1 ? "" : "s"}` : undefined
      }
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/products">
            Continue Shopping <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : !cart || cart.items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your shopping cart is empty"
          description="Explore fresh harvests directly from rural farms across India and add produce to your cart."
          actionLabel="Browse Produce"
          actionHref="/products"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {cart.hasUnavailableItems && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-900">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">
                    Some items in your cart are unavailable or exceed stock
                  </p>
                  <p className="text-xs mt-0.5">
                    Please adjust quantities or remove unavailable items before
                    checking out.
                  </p>
                </div>
              </div>
            )}

            {cart.items.map((item) => {
              const p = item.product;
              const img = p.images?.[0] || "/images/farm-coorg.jpg";
              const busy = busyItemId === item._id;

              return (
                <div
                  key={item._id}
                  className="rounded-2xl border border-[#E6DFD1] bg-white p-4 sm:p-5 flex flex-col sm:flex-row gap-4"
                >
                  <Link
                    href={`/products/${p._id}`}
                    className="h-28 w-full sm:w-28 rounded-xl overflow-hidden bg-[#EFECE3] shrink-0"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={p.productName}
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#A47148]">
                          {p.category}
                        </p>
                        <Link
                          href={`/products/${p._id}`}
                          className="font-semibold text-[#1B4332] hover:underline text-base"
                        >
                          {p.productName}
                        </Link>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6B7280] mt-1">
                          {p.farm?.farmName && (
                            <span className="inline-flex items-center gap-1">
                              <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
                              {p.farm.farmName}
                            </span>
                          )}
                          {p.farmer?.fullName && (
                            <span>Farmer: {p.farmer.fullName}</span>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-bold text-[#1B4332]">
                          ₹{item.subtotal}
                        </p>
                        <p className="text-xs text-[#6B7280]">
                          ₹{item.unitPrice} / {p.unit}
                        </p>
                      </div>
                    </div>

                    {!item.isAvailable && item.unavailableReason && (
                      <p className="text-xs font-medium text-red-600 bg-red-50 rounded-lg px-2.5 py-1 inline-block w-fit">
                        {item.unavailableReason}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#F3EFE4]">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#6B7280]">Qty:</span>
                        <div className="inline-flex items-center rounded-lg border border-[#D8D0C0] bg-[#FAF8F2]">
                          <button
                            type="button"
                            disabled={
                              busy || item.quantity <= (p.minimumOrderQuantity || 1)
                            }
                            onClick={() =>
                              handleQuantityChange(item._id, item.quantity - 1)
                            }
                            className="p-1.5 text-[#1B4332] disabled:opacity-40"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="px-3 text-sm font-semibold text-[#1B4332] min-w-[2.5rem] text-center">
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin inline" />
                            ) : (
                              item.quantity
                            )}
                          </span>
                          <button
                            type="button"
                            disabled={busy || item.quantity >= p.availableQuantity}
                            onClick={() =>
                              handleQuantityChange(item._id, item.quantity + 1)
                            }
                            className="p-1.5 text-[#1B4332] disabled:opacity-40"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-xs text-[#6B7280]">
                          {p.unit} (Stock: {p.availableQuantity})
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRemove(item._id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Order Summary
              </h2>

              <div className="space-y-2.5 text-sm">
                <div className="flex justify-between text-[#4B5563]">
                  <span>Subtotal ({cart.itemCount} units)</span>
                  <span className="font-medium text-[#1F2937]">
                    ₹{cart.subtotal}
                  </span>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <span>Delivery Charges</span>
                  <span className="font-medium text-[#1F2937]">
                    {cart.deliveryFee === 0 ? (
                      <span className="text-[#52B788] font-semibold">FREE</span>
                    ) : (
                      `₹${cart.deliveryFee}`
                    )}
                  </span>
                </div>
                {cart.subtotal > 0 && cart.subtotal < 1000 && (
                  <p className="text-xs text-[#6B7280]">
                    Add ₹{1000 - cart.subtotal} more for free farm delivery.
                  </p>
                )}
                <hr className="border-[#E6DFD1]" />
                <div className="flex justify-between text-base font-bold text-[#1B4332]">
                  <span>Total Payable</span>
                  <span>₹{cart.totalAmount}</span>
                </div>
              </div>

              <Button
                asChild
                className="w-full"
                disabled={cart.hasUnavailableItems || cart.subtotal <= 0}
              >
                <Link
                  href="/buyer/checkout"
                  aria-disabled={cart.hasUnavailableItems || cart.subtotal <= 0}
                  onClick={(e) => {
                    if (cart.hasUnavailableItems || cart.subtotal <= 0) {
                      e.preventDefault();
                      toast({
                        title: "Resolve unavailable items",
                        description:
                          "Please remove or adjust out-of-stock items first.",
                        variant: "error",
                      });
                    }
                  }}
                >
                  <ShoppingBasket className="mr-2 h-4 w-4" />
                  Proceed to Checkout
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function BuyerCartPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerCartContent />
    </ProtectedRoute>
  );
}
