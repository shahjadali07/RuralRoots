"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  CreditCard,
  CheckCircle2,
  Loader2,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  ShoppingCart,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { buyerApi } from "@/lib/api/buyerApi";
import {
  CartRecord,
  OrderRecord,
  PaymentMethod,
  orderApi,
} from "@/lib/api/orderApi";

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  description: string;
}> = [
  {
    value: "Cash on Delivery",
    label: "Cash on Delivery (COD)",
    description: "Pay in cash or UPI upon farm produce delivery.",
  },
  {
    value: "UPI",
    label: "UPI (Pay via Verified UPI Request)",
    description: "Payment confirmation will be coordinated at fulfillment.",
  },
  {
    value: "Online Payment",
    label: "Online Payment",
    description: "Online gateway checkout (no card details stored).",
  },
];

function BuyerCheckoutContent() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cart, setCart] = useState<CartRecord | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<OrderRecord | null>(null);
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `ord-${Date.now()}`
  );

  // Delivery form
  const [buyerName, setBuyerName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [completeAddress, setCompleteAddress] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [pincode, setPincode] = useState("");
  const [instructions, setInstructions] = useState("");
  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("Cash on Delivery");
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    Promise.all([orderApi.getCart(), buyerApi.getProfile()])
      .then(([cartRes, profileRes]) => {
        if (!active) return;
        setCart(cartRes.cart);
        setBuyerName(profileRes.user.name || "");
        setMobileNumber(profileRes.user.phone || "");
        const addr = profileRes.buyerProfile.address;
        if (addr) {
          setCompleteAddress(addr.completeAddress || "");
          setState(addr.state || "");
          setDistrict(addr.district || "");
          setPincode(addr.pincode || "");
        }
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load checkout",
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
  }, [toast]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (buyerName.trim().length < 2)
      next.buyerName = "Buyer name is required";
    if (mobileNumber.trim().length < 7)
      next.mobileNumber = "Valid mobile number is required";
    if (completeAddress.trim().length < 5)
      next.completeAddress = "Complete delivery address is required";
    if (state.trim().length < 2) next.state = "State is required";
    if (district.trim().length < 2) next.district = "District is required";
    if (!/^\d{6}$/.test(pincode.trim()))
      next.pincode = "PIN code must be 6 digits";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await orderApi.placeOrder({
        buyerName: buyerName.trim(),
        mobileNumber: mobileNumber.trim(),
        completeAddress: completeAddress.trim(),
        state: state.trim(),
        district: district.trim(),
        pincode: pincode.trim(),
        instructions: instructions.trim(),
        paymentMethod,
        idempotencyKey,
      });

      setConfirmedOrder(res.order);
      toast({
        title: "Order Placed!",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      if (err instanceof ApiClientError && err.errors) {
        setErrors(err.errors);
      }
      toast({
        title: "Order placement failed",
        description:
          err instanceof Error ? err.message : "Please review your cart.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle={confirmedOrder ? "Order Confirmed" : "Checkout"}
      headerSubtitle={
        confirmedOrder
          ? "Your produce order has been sent to the respective farm(s)."
          : "Confirm your delivery address and payment method."
      }
      headerActions={
        !confirmedOrder ? (
          <Button asChild variant="outline" size="sm">
            <Link href="/buyer/cart">
              <ArrowLeft className="mr-1.5 h-3.5 w-3.5" /> Back to Cart
            </Link>
          </Button>
        ) : undefined
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : confirmedOrder ? (
        <div className="max-w-2xl mx-auto rounded-3xl border border-[#E6DFD1] bg-white p-8 text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D8F3DC] text-[#1B4332]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#52B788]">
              Order Confirmed
            </p>
            <h2 className="font-serif text-2xl font-bold text-[#1B4332]">
              Thank you, {confirmedOrder.deliveryAddress.buyerName}!
            </h2>
            <p className="text-sm text-[#4B5563]">
              Order ID:{" "}
              <span className="font-bold text-[#1B4332]">
                {confirmedOrder.orderId}
              </span>
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-4 text-left text-sm space-y-2">
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Items Ordered</span>
              <span className="font-semibold text-[#1B4332]">
                {confirmedOrder.items.length} product(s)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Payment Method</span>
              <span className="font-semibold text-[#1B4332]">
                {confirmedOrder.paymentMethod}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6B7280]">Total Amount</span>
              <span className="font-bold text-[#1B4332]">
                ₹{confirmedOrder.totalAmount}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button asChild>
              <Link
                href={`/buyer/orders/${encodeURIComponent(
                  confirmedOrder.orderId
                )}`}
              >
                Track Order <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/buyer/orders">View All Orders</Link>
            </Button>
          </div>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your cart is empty"
          description="Add farm produce to your cart before proceeding to checkout."
          actionLabel="Browse Produce"
          actionHref="/products"
        />
      ) : (
        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Left: Delivery & Payment */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332]">
                <MapPin className="h-4 w-4 text-[#52B788]" />
                Delivery Information
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Buyer Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={buyerName}
                    onChange={(e) => setBuyerName(e.target.value)}
                    placeholder="Full name"
                  />
                  {errors.buyerName && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.buyerName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Mobile Number <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98450 11223"
                  />
                  {errors.mobileNumber && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.mobileNumber}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Complete Delivery Address{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={completeAddress}
                    onChange={(e) => setCompleteAddress(e.target.value)}
                    placeholder="House/Building, Street, Locality"
                  />
                  {errors.completeAddress && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.completeAddress}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    State <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    placeholder="e.g. Karnataka"
                  />
                  {errors.state && (
                    <p className="mt-1 text-xs text-red-600">{errors.state}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    District <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder="e.g. Bengaluru Urban"
                  />
                  {errors.district && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.district}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    PIN Code <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    placeholder="560038"
                    maxLength={6}
                  />
                  {errors.pincode && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.pincode}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Delivery Instructions (Optional)
                  </label>
                  <Input
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    placeholder="e.g. Call before arrival"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h2 className="flex items-center gap-2 text-lg font-semibold text-[#1B4332]">
                <CreditCard className="h-4 w-4 text-[#52B788]" />
                Payment Method
              </h2>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                      paymentMethod === opt.value
                        ? "border-[#1B4332] bg-[#F8F5EC]"
                        : "border-[#E6DFD1] hover:border-[#1B4332]/40"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={opt.value}
                      checked={paymentMethod === opt.value}
                      onChange={() => setPaymentMethod(opt.value)}
                      className="mt-1 accent-[#1B4332]"
                    />
                    <div>
                      <p className="text-sm font-semibold text-[#1B4332]">
                        {opt.label}
                      </p>
                      <p className="text-xs text-[#6B7280] mt-0.5">
                        {opt.description}
                      </p>
                    </div>
                  </label>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-xs text-[#6B7280]">
                <ShieldCheck className="h-4 w-4 text-[#52B788]" />
                RuralRoots never stores card numbers or UPI PINs.
              </p>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-4 sticky top-24">
              <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                Order Summary
              </h2>

              <ul className="divide-y divide-[#F3EFE4] max-h-72 overflow-y-auto pr-1">
                {cart.items.map((item) => (
                  <li
                    key={item._id}
                    className="py-3 flex items-start justify-between gap-3 text-sm"
                  >
                    <div>
                      <p className="font-medium text-[#1B4332]">
                        {item.product.productName}
                      </p>
                      <p className="text-xs text-[#6B7280]">
                        {item.quantity} {item.product.unit} × ₹{item.unitPrice}
                      </p>
                    </div>
                    <span className="font-semibold text-[#1B4332]">
                      ₹{item.subtotal}
                    </span>
                  </li>
                ))}
              </ul>

              <hr className="border-[#E6DFD1]" />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-[#4B5563]">
                  <span>Subtotal</span>
                  <span>₹{cart.subtotal}</span>
                </div>
                <div className="flex justify-between text-[#4B5563]">
                  <span>Delivery Charges</span>
                  <span>
                    {cart.deliveryFee === 0 ? "FREE" : `₹${cart.deliveryFee}`}
                  </span>
                </div>
                <div className="flex justify-between text-base font-bold text-[#1B4332] pt-2 border-t border-[#E6DFD1]">
                  <span>Final Payable Amount</span>
                  <span>₹{cart.totalAmount}</span>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={submitting || cart.hasUnavailableItems}
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Confirming Order...
                  </>
                ) : (
                  "Confirm & Place Order"
                )}
              </Button>
            </div>
          </div>
        </form>
      )}
    </DashboardShell>
  );
}

export default function BuyerCheckoutPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerCheckoutContent />
    </ProtectedRoute>
  );
}
