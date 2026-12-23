"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  ShieldAlert,
  Smartphone,
  Wallet,
  XCircle,
  AlertTriangle,
  Calendar,
  Users,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { BookingRecord, bookingApi } from "@/lib/api/bookingApi";
import {
  DemoPaymentMethod,
  paymentApi,
  PaymentRecord,
} from "@/lib/api/paymentApi";
import { formatCurrency } from "@/lib/utils";

const PAYMENT_METHODS: Array<{
  id: DemoPaymentMethod;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "UPI",
    label: "UPI (Simulated)",
    subtitle: "Demo instant UPI verification — no PIN required",
    icon: Smartphone,
  },
  {
    id: "DEBIT_CARD",
    label: "Debit Card (Simulated)",
    subtitle: "Demo card simulation — no card number or CVV collected",
    icon: CreditCard,
  },
  {
    id: "CREDIT_CARD",
    label: "Credit Card (Simulated)",
    subtitle: "Demo credit card authorization — no credentials stored",
    icon: Wallet,
  },
  {
    id: "NET_BANKING",
    label: "Net Banking (Simulated)",
    subtitle: "Demo bank redirect simulation — zero real funds",
    icon: Landmark,
  },
];

function CheckoutContent({ bookingId }: { bookingId: string }) {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [selectedMethod, setSelectedMethod] =
    useState<DemoPaymentMethod>("UPI");
  const [processing, setProcessing] = useState(false);
  const [processingLabel, setProcessingLabel] = useState("");
  const [resultPayment, setResultPayment] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    let active = true;
    bookingApi
      .getBookingById(bookingId)
      .then((res) => {
        if (active) setBooking(res.booking);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load booking",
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
  }, [bookingId, toast]);

  const handleSimulateOutcome = async (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => {
    if (!booking) return;
    setProcessing(true);
    setProcessingLabel(
      outcome === "SUCCESS"
        ? "Simulating payment authorization..."
        : outcome === "FAILED"
        ? "Simulating payment decline..."
        : "Cancelling simulated checkout..."
    );

    try {
      const created = await paymentApi.createPayment({
        bookingId: booking._id,
        paymentMethod: selectedMethod,
      });

      // Brief visual delay so the user sees the simulated processing state
      await new Promise((r) => setTimeout(r, 700));

      const processed = await paymentApi.processPayment(created.payment._id, {
        outcome,
        failureReason:
          outcome === "FAILED"
            ? "Simulated bank decline in Demo Mode"
            : undefined,
      });

      setResultPayment(processed.payment);
      setBooking((prev) =>
        prev
          ? {
              ...prev,
              status: processed.booking.status as BookingRecord["status"],
            }
          : prev
      );

      toast({
        title:
          outcome === "SUCCESS"
            ? "Demo Payment Successful"
            : outcome === "FAILED"
            ? "Demo Payment Failed"
            : "Demo Payment Cancelled",
        description: processed.message,
        variant:
          outcome === "SUCCESS"
            ? "success"
            : outcome === "FAILED"
            ? "error"
            : "info",
      });
    } catch (err) {
      toast({
        title: "Payment simulation error",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setProcessing(false);
      setProcessingLabel("");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4">
        <div className="mx-auto max-w-5xl">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4">
        <div className="mx-auto max-w-3xl">
          <EmptyState
            icon={AlertTriangle}
            title="Booking not found"
            description="This booking could not be loaded for checkout."
            actionLabel="My Bookings"
            actionHref="/buyer/bookings"
          />
        </div>
      </div>
    );
  }

  const farmObj = typeof booking.farm === "object" ? booking.farm : null;
  const farmName = farmObj?.farmName || "Verified RuralRoots Farm";
  const farmImg = farmObj?.farmImages?.[0] || "/images/farm-coorg.jpg";
  const baseCharges = booking.pricePerVisitor * booking.visitors;
  const taxesOrDiff = Math.max(0, Number((booking.totalAmount - baseCharges).toFixed(2)));

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/buyer/bookings"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]/75 hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Bookings
          </Link>
          <Badge variant="earth" className="text-xs px-3 py-1">
            DEMO MODE — Simulated Payment Gateway
          </Badge>
        </div>

        {/* Demo Mode Warning Banner */}
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-xs text-amber-900">
          <ShieldAlert className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">
              Internship Demo Mode: No Real Financial Transactions
            </p>
            <p className="mt-0.5">
              This checkout uses RuralRoots&apos; internal mock payment gateway.
              Never enter real card numbers, CVV, UPI PINs, or banking
              credentials.
            </p>
          </div>
        </div>

        {/* Result Screen */}
        {resultPayment ? (
          <div className="rounded-3xl border border-[#E6DFD1] bg-white p-8 text-center space-y-5">
            {resultPayment.status === "SUCCESS" ? (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D8F3DC] text-[#1B4332]">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <div className="space-y-1">
                  <Badge variant="forest">DEMO PAYMENT SUCCESS</Badge>
                  <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B4332] pt-2">
                    Booking Confirmed!
                  </h1>
                  <p className="text-sm text-[#4B5563]">
                    Payment Ref:{" "}
                    <strong>{resultPayment.paymentReference}</strong> • Booking
                    Ref: <strong>{booking.bookingCode}</strong>
                  </p>
                  <p className="text-sm text-[#1B4332] font-semibold">
                    Simulated Amount Paid: {formatCurrency(resultPayment.amount)}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button asChild>
                    <a
                      href={paymentApi.getReceiptUrl(resultPayment._id)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download className="h-4 w-4 mr-1.5" />
                      Download PDF Receipt
                    </a>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/buyer/bookings">View My Bookings</Link>
                  </Button>
                </div>
              </>
            ) : resultPayment.status === "FAILED" ? (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <XCircle className="h-9 w-9" />
                </div>
                <div className="space-y-1">
                  <Badge variant="outline">DEMO PAYMENT FAILED</Badge>
                  <h1 className="font-serif text-2xl font-bold text-[#1B4332] pt-2">
                    Simulated Payment Failed
                  </h1>
                  <p className="text-sm text-[#4B5563]">
                    {resultPayment.failureReason ||
                      "Simulated decline in Demo Mode. Your booking was not confirmed."}
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button onClick={() => setResultPayment(null)}>
                    Try Again (Demo)
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/buyer/bookings">Back to Bookings</Link>
                  </Button>
                </div>
              </>
            ) : (
              <>
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                  <AlertTriangle className="h-9 w-9" />
                </div>
                <div className="space-y-1">
                  <Badge variant="outline">DEMO PAYMENT CANCELLED</Badge>
                  <h1 className="font-serif text-2xl font-bold text-[#1B4332] pt-2">
                    Checkout Cancelled
                  </h1>
                  <p className="text-sm text-[#4B5563]">
                    No simulated payment was processed. Your booking remains{" "}
                    <strong>{booking.status}</strong>.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <Button onClick={() => setResultPayment(null)}>
                    Resume Demo Checkout
                  </Button>
                  <Button asChild variant="outline">
                    <Link href="/buyer/bookings">Back to Bookings</Link>
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Payment Methods & Simulation Controls */}
            <div className="lg:col-span-7 rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h1 className="font-serif text-2xl font-bold text-[#1B4332]">
                  Select Simulated Payment Method
                </h1>
                <Badge variant="cream">DEMO</Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PAYMENT_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      disabled={processing}
                      onClick={() => setSelectedMethod(m.id)}
                      className={`text-left rounded-2xl border p-4 transition-all ${
                        active
                          ? "border-[#1B4332] bg-[#D8F3DC]/40 shadow-sm"
                          : "border-[#E6DFD1] bg-[#FAF8F2] hover:border-[#52B788]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-xl bg-white border border-[#E6DFD1] flex items-center justify-center text-[#1B4332]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[#1B4332]">
                            {m.label}
                          </p>
                          <p className="text-[11px] text-[#6B7280]">
                            {m.subtitle}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {processing ? (
                <div className="rounded-2xl border border-[#52B788]/50 bg-[#D8F3DC]/35 p-6 text-center space-y-2">
                  <Loader2 className="h-8 w-8 animate-spin text-[#1B4332] mx-auto" />
                  <p className="text-sm font-semibold text-[#1B4332]">
                    {processingLabel}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Demo Mode simulation in progress...
                  </p>
                </div>
              ) : (
                <div className="space-y-3 pt-2 border-t border-[#F3EFE4]">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                    Demonstration Outcomes
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <Button
                      type="button"
                      onClick={() => handleSimulateOutcome("SUCCESS")}
                      className="w-full"
                    >
                      Simulate Success
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSimulateOutcome("FAILED")}
                      className="w-full border-red-200 text-red-700 hover:bg-red-50"
                    >
                      Simulate Failure
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleSimulateOutcome("CANCELLED")}
                      className="w-full"
                    >
                      Cancel Payment
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Right: Booking Summary */}
            <div className="lg:col-span-5 rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-4 h-fit">
              <h2 className="font-serif text-lg font-semibold text-[#1B4332]">
                Booking Summary
              </h2>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={farmImg}
                  alt={farmName}
                  className="h-16 w-20 rounded-xl object-cover bg-[#EFECE3]"
                />
                <div>
                  <p className="font-semibold text-sm text-[#1B4332]">
                    {farmName}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Ref: {booking.bookingCode}
                  </p>
                </div>
              </div>

              <div className="space-y-2 text-xs border-y border-[#F3EFE4] py-3">
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280] flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#52B788]" /> Date &amp;
                    Slot
                  </span>
                  <span className="font-medium text-[#1B4332]">
                    {booking.bookingDate} ({booking.timeSlot})
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280] flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-[#52B788]" /> Guests
                  </span>
                  <span className="font-medium text-[#1B4332]">
                    {booking.visitors} visitor(s)
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-[#4B5563]">
                  <span>
                    Farm Activity &amp; Visit Charges (₹{booking.pricePerVisitor} ×{" "}
                    {booking.visitors})
                  </span>
                  <span>{formatCurrency(baseCharges)}</span>
                </div>
                {taxesOrDiff > 0 && (
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Applicable Taxes &amp; Fees</span>
                    <span>{formatCurrency(taxesOrDiff)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-bold text-[#1B4332] pt-2 border-t border-[#F3EFE4]">
                  <span>Total Payable (Demo)</span>
                  <span>{formatCurrency(booking.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

async function CheckoutLoader({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  const { bookingId } = await params;
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <CheckoutContent bookingId={bookingId} />
    </ProtectedRoute>
  );
}

export default function CheckoutPage({
  params,
}: {
  params: Promise<{ bookingId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="pt-32 text-center text-sm">Loading demo checkout...</div>
      }
    >
      <CheckoutLoader params={params} />
    </Suspense>
  );
}
