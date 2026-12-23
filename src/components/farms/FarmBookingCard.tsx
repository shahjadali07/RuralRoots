"use client";

import React, { useState } from "react";
import {
  Calendar,
  Users,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Star,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  Loader2,
  XCircle,
  ArrowLeft,
  Download,
} from "lucide-react";
import Link from "next/link";
import { FarmStay } from "@/types";
import { RURAL_EXPERIENCES } from "@/data/mockData";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatCurrency } from "@/lib/utils";
import { useBookingStore } from "@/store/useBookingStore";

function escapePdfText(str: string) {
  return String(str || "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)")
    .replace(/[^\x20-\x7E]/g, " ");
}

function downloadDemoReceiptPdf(params: {
  receiptNumber: string;
  farmName: string;
  bookingCode: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  amount: number;
  paymentMethod: string;
  paymentRef: string;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const lines = [
    { text: "RURALROOTS AGRI-TOURISM", size: 18, y: 740, bold: true },
    { text: "DEMO TRANSACTION RECEIPT (NO REAL MONEY CHARGED)", size: 11, y: 716, bold: true },
    { text: "------------------------------------------------------------", size: 10, y: 696 },
    { text: `Receipt Number    : ${params.receiptNumber}`, size: 11, y: 672 },
    { text: `Payment Reference : ${params.paymentRef}`, size: 11, y: 652 },
    { text: `Payment Date      : ${today}`, size: 11, y: 632 },
    { text: `Booking Status    : CONFIRMED (DEMO MODE)`, size: 11, y: 612 },
    { text: "------------------------------------------------------------", size: 10, y: 592 },
    { text: `Farm Name         : ${params.farmName}`, size: 11, y: 568 },
    { text: `Booking Reference : ${params.bookingCode}`, size: 11, y: 548 },
    { text: `Stay Dates        : ${params.checkIn} to ${params.checkOut}`, size: 11, y: 528 },
    { text: `Guests            : ${params.guests}`, size: 11, y: 508 },
    { text: `Payment Method    : ${params.paymentMethod} (Simulated)`, size: 11, y: 488 },
    { text: `Total Amount Paid : INR ${params.amount.toFixed(2)}`, size: 12, y: 462, bold: true },
    { text: "------------------------------------------------------------", size: 10, y: 438 },
    { text: "WATERMARK: DEMO TRANSACTION - INTERNSHIP SIMULATION ONLY", size: 10, y: 410, bold: true },
  ];

  const stream = [
    "BT",
    ...lines.map(
      (l) =>
        `${l.bold ? "/F2" : "/F1"} ${l.size} Tf 1 0 0 1 56 ${l.y} Tm (${escapePdfText(l.text)}) Tj`
    ),
    "ET",
  ].join("\n");

  const objects = [
    "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
    "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
    "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>\nendobj\n",
    `4 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>\nendobj\n",
    "6 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold >>\nendobj\n",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  const blob = new Blob([pdf], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `RuralRoots-Receipt-${params.paymentRef}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

type DemoMethod = "UPI" | "DEBIT_CARD" | "CREDIT_CARD" | "NET_BANKING";

const DEMO_PAYMENT_METHODS: Array<{
  id: DemoMethod;
  label: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "UPI", label: "UPI (Simulated)", desc: "Instant demo UPI", icon: Smartphone },
  { id: "DEBIT_CARD", label: "Debit Card (Simulated)", desc: "No card number needed", icon: CreditCard },
  { id: "CREDIT_CARD", label: "Credit Card (Simulated)", desc: "No CVV collected", icon: Wallet },
  { id: "NET_BANKING", label: "Net Banking (Simulated)", desc: "Demo bank approval", icon: Landmark },
];

interface FarmBookingCardProps {
  farm: FarmStay;
}

export function FarmBookingCard({ farm }: FarmBookingCardProps) {
  const { searchFilters, confirmBooking, addDemoPayment } = useBookingStore();

  const [checkIn, setCheckIn] = useState(searchFilters.checkIn || "2026-12-24");
  const [checkOut, setCheckOut] = useState(searchFilters.checkOut || "2026-12-27");
  const [guests, setGuests] = useState(
    Math.min(farm.maxGuests, searchFilters.guests || 2)
  );
  const [selectedExpIds, setSelectedExpIds] = useState<string[]>(["exp-1"]);
  const [step, setStep] = useState<"form" | "payment" | "confirmed" | "failed">(
    "form"
  );
  const [selectedMethod, setSelectedMethod] = useState<DemoMethod>("UPI");
  const [processing, setProcessing] = useState(false);
  const [confirmationCode, setConfirmationCode] = useState<string | null>(null);
  const [demoPayRef, setDemoPayRef] = useState<string>("");

  const nights = (() => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return diff > 0 ? diff : 1;
  })();

  const toggleExperience = (id: string) => {
    setSelectedExpIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const matchedExperiences = RURAL_EXPERIENCES.filter((e) =>
    farm.activities.includes(e.title)
  );
  const availableAddOns =
    matchedExperiences.length > 0
      ? matchedExperiences
      : RURAL_EXPERIENCES.slice(0, 3);

  const experienceTotal = RURAL_EXPERIENCES.filter((e) =>
    selectedExpIds.includes(e._id)
  ).reduce((sum, e) => sum + e.pricePerPerson * guests, 0);

  const staySubtotal = farm.pricePerNight * nights;
  const communityFundFee = Math.round(staySubtotal * 0.05);
  const grandTotal = staySubtotal + experienceTotal + communityFundFee;

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setStep("payment");
  };

  const handleSimulatePayment = async (
    outcome: "SUCCESS" | "FAILED" | "CANCELLED"
  ) => {
    if (outcome === "CANCELLED") {
      setStep("form");
      return;
    }
    setProcessing(true);
    await new Promise((r) => setTimeout(r, 650));
    setProcessing(false);

    if (outcome === "FAILED") {
      setStep("failed");
      return;
    }

    const code = confirmBooking({
      farmId: farm._id,
      farmTitle: farm.title,
      pricePerNight: farm.pricePerNight,
      checkIn,
      checkOut,
      guests,
      selectedExperienceIds: selectedExpIds,
    });
    const payRef = `PAY-DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    setConfirmationCode(code);
    setDemoPayRef(payRef);
    addDemoPayment({
      paymentReference: payRef,
      bookingCode: code,
      farmTitle: farm.title,
      amount: grandTotal,
      paymentMethod: selectedMethod,
    });
    setStep("confirmed");
  };

  if (step === "payment") {
    return (
      <div className="sticky top-24 rounded-3xl bg-white p-6 sm:p-7 border border-[#1B4332]/15 shadow-xl space-y-5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            disabled={processing}
            onClick={() => setStep("form")}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]/75 hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </button>
          <Badge variant="earth">DEMO MODE</Badge>
        </div>

        <div>
          <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
            Choose Payment Option
          </h3>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Simulated checkout — no real card, CVV, or UPI PIN required.
          </p>
        </div>

        <div className="rounded-2xl bg-[#F8F5EC] p-3.5 text-xs space-y-1">
          <div className="flex justify-between text-[#4B5563]">
            <span>
              {nights} {nights === 1 ? "night" : "nights"} · {guests}{" "}
              {guests === 1 ? "guest" : "guests"}
            </span>
            <span>{checkIn}</span>
          </div>
          <div className="flex justify-between font-bold text-sm text-[#1B4332] pt-1 border-t border-[#E6DFD1]">
            <span>Total Payable (Demo)</span>
            <span>{formatCurrency(grandTotal)}</span>
          </div>
        </div>

        <div className="space-y-2">
          {DEMO_PAYMENT_METHODS.map((m) => {
            const Icon = m.icon;
            const active = selectedMethod === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={processing}
                onClick={() => setSelectedMethod(m.id)}
                className={`w-full flex items-center gap-3 rounded-2xl border p-3 text-left transition-all ${
                  active
                    ? "border-[#1B4332] bg-[#D8F3DC]/45"
                    : "border-[#E6DFD1] bg-[#FAF8F2] hover:border-[#52B788]"
                }`}
              >
                <div className="h-8 w-8 rounded-xl bg-white border border-[#E6DFD1] flex items-center justify-center text-[#1B4332]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-[#1B4332]">
                    {m.label}
                  </p>
                  <p className="text-[11px] text-[#6B7280]">{m.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {processing ? (
          <div className="rounded-2xl bg-[#D8F3DC]/40 border border-[#52B788]/40 p-4 text-center space-y-1.5">
            <Loader2 className="h-6 w-6 animate-spin text-[#1B4332] mx-auto" />
            <p className="text-xs font-semibold text-[#1B4332]">
              Processing simulated {selectedMethod} payment...
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            <Button
              type="button"
              size="lg"
              className="w-full"
              onClick={() => handleSimulatePayment("SUCCESS")}
            >
              Simulate Successful Payment
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleSimulatePayment("FAILED")}
                className="text-red-600 border-red-200 hover:bg-red-50"
              >
                Simulate Failure
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => handleSimulatePayment("CANCELLED")}
              >
                Cancel Payment
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (step === "failed") {
    return (
      <div className="sticky top-24 rounded-3xl bg-white p-7 border border-red-200 shadow-xl space-y-5">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-100 text-red-600">
          <XCircle className="h-6 w-6" />
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-red-600">
            Simulated Payment Failed (Demo)
          </span>
          <h3 className="font-serif text-2xl font-semibold text-[#1B4332] mt-1">
            Payment Not Completed
          </h3>
          <p className="text-sm text-[#1F2937]/75 mt-2">
            Your simulated {selectedMethod} payment was declined in Demo Mode.
            No reservation was confirmed.
          </p>
        </div>
        <div className="space-y-2">
          <Button
            type="button"
            className="w-full"
            onClick={() => setStep("payment")}
          >
            Retry Payment (Demo)
          </Button>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={() => setStep("form")}
          >
            Modify Reservation
          </Button>
        </div>
      </div>
    );
  }

  if (step === "confirmed" && confirmationCode) {
    return (
      <div className="sticky top-24 rounded-3xl bg-white p-7 border border-[#52B788]/40 shadow-xl space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <Badge variant="forest">CONFIRMED (DEMO)</Badge>
        </div>
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-[#52B788]">
            Payment Success &amp; Reservation Confirmed
          </span>
          <h3 className="font-serif text-2xl font-semibold text-[#1B4332] mt-1">
            See you in {farm.region}!
          </h3>
          <p className="text-sm text-[#1F2937]/75 mt-2">
            Booking code{" "}
            <span className="font-mono font-semibold text-[#1B4332]">
              {confirmationCode}
            </span>{" "}
            · {nights} {nights === 1 ? "night" : "nights"} for {guests}{" "}
            {guests === 1 ? "guest" : "guests"}.
          </p>
        </div>

        <div className="rounded-2xl bg-[#F8F5EC] p-4 text-sm space-y-1.5">
          <div className="flex justify-between">
            <span className="text-[#1F2937]/70">
              Paid via {selectedMethod} (Demo)
            </span>
            <span className="font-bold text-[#1B4332]">
              {formatCurrency(grandTotal)}
            </span>
          </div>
          <p className="text-xs text-[#6B7280]">
            Booking Status: <strong className="text-[#1B4332]">CONFIRMED</strong> •
            Payment Ref:{" "}
            <span className="font-mono font-semibold">{demoPayRef}</span>
          </p>
        </div>

        <div className="space-y-2">
          <Button
            type="button"
            className="w-full"
            onClick={() =>
              downloadDemoReceiptPdf({
                receiptNumber: `RCPT-${confirmationCode}`,
                farmName: farm.title,
                bookingCode: confirmationCode,
                checkIn,
                checkOut,
                guests,
                amount: grandTotal,
                paymentMethod: selectedMethod,
                paymentRef: demoPayRef,
              })
            }
          >
            <Download className="h-4 w-4 mr-1.5" />
            Download PDF Receipt
          </Button>
          <Button asChild variant="outline" className="w-full">
            <Link href="/dashboard/tourist">View Payment History</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full text-xs"
            onClick={() => {
              setConfirmationCode(null);
              setStep("form");
            }}
          >
            Modify Reservation
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleBook}
      className="sticky top-24 rounded-3xl bg-white p-6 sm:p-7 border border-[#1B4332]/10 shadow-[0_18px_45px_-18px_rgba(27,67,50,0.2)] space-y-5"
    >
      {/* Header Pricing & Rating */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <span className="font-serif text-2xl font-bold text-[#1B4332]">
            {formatCurrency(farm.pricePerNight)}
          </span>
          <span className="text-sm text-[#1F2937]/65"> / night</span>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4332]">
          <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
          {farm.rating.toFixed(2)} · {farm.reviewCount} reviews
        </span>
      </div>

      {/* Check-in / Check-out / Guests */}
      <div className="rounded-2xl border border-[#1B4332]/15 overflow-hidden divide-y divide-[#1B4332]/15">
        <div className="grid grid-cols-2 divide-x divide-[#1B4332]/15">
          <div className="p-3">
            <label
              htmlFor="booking-checkin"
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#A47148] mb-1"
            >
              <Calendar className="h-3 w-3" /> Check-in
            </label>
            <input
              id="booking-checkin"
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full text-xs font-semibold text-[#1F2937] focus:outline-none cursor-pointer"
            />
          </div>
          <div className="p-3">
            <label
              htmlFor="booking-checkout"
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#A47148] mb-1"
            >
              <Calendar className="h-3 w-3" /> Check-out
            </label>
            <input
              id="booking-checkout"
              type="date"
              min={checkIn}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full text-xs font-semibold text-[#1F2937] focus:outline-none cursor-pointer"
            />
          </div>
        </div>

        <div className="p-3 flex items-center justify-between">
          <div>
            <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#A47148]">
              <Users className="h-3 w-3" /> Guests
            </span>
            <span className="text-xs font-semibold text-[#1F2937]">
              Up to {farm.maxGuests} guests
            </span>
          </div>
          <select
            aria-label="Number of guests"
            value={guests}
            onChange={(e) => setGuests(Number(e.target.value))}
            className="rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 py-1.5 text-sm font-semibold text-[#1B4332] focus:outline-none cursor-pointer"
          >
            {Array.from({ length: farm.maxGuests }, (_, i) => i + 1).map((num) => (
              <option key={num} value={num}>
                {num} {num === 1 ? "Guest" : "Guests"}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Optional Experiences Add-on */}
      <div className="space-y-2.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
          <Sparkles className="h-3.5 w-3.5 text-[#52B788]" />
          <span>Add Farm Experiences</span>
        </p>
        <div className="space-y-2">
          {availableAddOns.map((exp) => {
            const active = selectedExpIds.includes(exp._id);
            return (
              <button
                key={exp._id}
                type="button"
                onClick={() => toggleExperience(exp._id)}
                className={`w-full flex items-center justify-between rounded-xl p-2.5 text-left text-xs border transition-colors cursor-pointer ${
                  active
                    ? "bg-[#D8F3DC]/60 border-[#52B788] text-[#1B4332]"
                    : "bg-[#F8F5EC]/60 border-transparent text-[#1F2937]/80 hover:bg-[#F8F5EC]"
                }`}
              >
                <span className="font-medium">{exp.title}</span>
                <span className="font-semibold">
                  +{formatCurrency(exp.pricePerPerson)}/guest
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Calculation Breakdown */}
      <div className="space-y-2 pt-3 border-t border-[#1B4332]/10 text-sm">
        <div className="flex justify-between text-[#1F2937]/75">
          <span>
            {formatCurrency(farm.pricePerNight)} × {nights}{" "}
            {nights === 1 ? "night" : "nights"}
          </span>
          <span>{formatCurrency(staySubtotal)}</span>
        </div>
        {experienceTotal > 0 && (
          <div className="flex justify-between text-[#1F2937]/75">
            <span>
              Experiences ({guests} {guests === 1 ? "guest" : "guests"})
            </span>
            <span>{formatCurrency(experienceTotal)}</span>
          </div>
        )}
        <div className="flex justify-between text-[#1F2937]/75">
          <span>Village conservation & support (5%)</span>
          <span>{formatCurrency(communityFundFee)}</span>
        </div>
        <div className="flex justify-between text-[#52B788] font-medium text-xs">
          <span>Farm-to-table breakfast</span>
          <span>Included</span>
        </div>
        <div className="flex justify-between font-bold text-base text-[#1B4332] pt-2 border-t border-[#1B4332]/10">
          <span>Total</span>
          <span>{formatCurrency(grandTotal)}</span>
        </div>
      </div>

      <Button type="submit" size="lg" className="w-full">
        Reserve
      </Button>

      <p className="flex items-center justify-center gap-1.5 text-xs text-[#1F2937]/60 text-center">
        <ShieldCheck className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
        <span>Free cancellation up to 48 hrs before check-in</span>
      </p>
    </form>
  );
}
