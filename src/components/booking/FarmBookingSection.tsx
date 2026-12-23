"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CalendarCheck,
  Clock,
  Users,
  CheckCircle2,
  Loader2,
  ArrowRight,
} from "lucide-react";
import { AvailabilityCalendar } from "./AvailabilityCalendar";
import {
  AvailabilityRecord,
  BookingRecord,
  bookingApi,
} from "@/lib/api/bookingApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";

interface FarmBookingSectionProps {
  farmId: string;
  farmName: string;
}

export function FarmBookingSection({
  farmId,
  farmName,
}: FarmBookingSectionProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [records, setRecords] = useState<AvailabilityRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [visitors, setVisitors] = useState(2);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] =
    useState<BookingRecord | null>(null);

  useEffect(() => {
    let active = true;
    bookingApi
      .getFarmAvailability(farmId)
      .then((res) => {
        if (!active) return;
        setRecords(res.availability);
        const firstOpen = res.availability.find(
          (r) =>
            r.isAvailable &&
            r.timeSlots.some(
              (s) => s.isSlotAvailable && s.maxCapacity - s.bookedVisitors > 0
            )
        );
        if (firstOpen) {
          setSelectedDate(firstOpen.date);
          const slot = firstOpen.timeSlots.find(
            (s) => s.isSlotAvailable && s.maxCapacity - s.bookedVisitors > 0
          );
          if (slot) setSelectedSlot(slot.slotLabel);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [farmId]);

  const activeAvail = records.find((r) => r.date === selectedDate) || null;
  const activeSlotObj =
    activeAvail?.timeSlots.find((s) => s.slotLabel === selectedSlot) || null;
  const maxAllowed = activeSlotObj
    ? Math.max(0, activeSlotObj.maxCapacity - activeSlotObj.bookedVisitors)
    : 0;
  const estimatedTotal = activeAvail
    ? activeAvail.pricePerVisitor * visitors
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in as a buyer/customer to book a farm visit.",
        variant: "info",
      });
      router.push("/login");
      return;
    }
    if (user.role !== "tourist") {
      toast({
        title: "Customer account required",
        description: "Please use a tourist/buyer account to book farm visits.",
        variant: "error",
      });
      return;
    }
    if (!selectedDate || !selectedSlot) {
      toast({
        title: "Select date & slot",
        description: "Please choose an available date and time slot.",
        variant: "error",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookingApi.createBooking({
        farmId,
        bookingDate: selectedDate,
        timeSlot: selectedSlot,
        visitors,
        notes: notes.trim(),
      });
      setConfirmedBooking(res.booking);
      toast({
        title: "Booking Request Sent",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Booking failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not complete booking.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="book-farm-visit"
      className="scroll-mt-28 rounded-[2rem] bg-white border border-[#1B4332]/10 p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Book a Farm Visit
          </p>
          <h2 className="font-serif text-2xl font-bold text-[#1B4332]">
            Schedule Your Visit to {farmName}
          </h2>
        </div>
        {activeAvail && (
          <span className="rounded-full bg-[#D8F3DC] px-4 py-1.5 text-sm font-bold text-[#1B4332]">
            ₹{activeAvail.pricePerVisitor} / visitor
          </span>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-[#6B7280] py-6">
          Loading availability calendar...
        </p>
      ) : confirmedBooking ? (
        <div className="rounded-2xl border border-[#52B788]/40 bg-[#D8F3DC]/30 p-6 text-center space-y-3">
          <CheckCircle2 className="h-10 w-10 text-[#1B4332] mx-auto" />
          <h3 className="font-serif text-xl font-bold text-[#1B4332]">
            Booking Request Submitted ({confirmedBooking.bookingCode})
          </h3>
          <p className="text-sm text-[#4B5563]">
            Date: <strong>{confirmedBooking.bookingDate}</strong> • Slot:{" "}
            <strong>{confirmedBooking.timeSlot}</strong> • Visitors:{" "}
            <strong>{confirmedBooking.visitors}</strong> • Total:{" "}
            <strong>₹{confirmedBooking.totalAmount}</strong>
          </p>
          <p className="text-xs text-[#6B7280]">
            Status:{" "}
            <strong className="uppercase text-[#1B4332]">
              {confirmedBooking.status}
            </strong>{" "}
            — awaiting farmer confirmation.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Button asChild size="sm">
              <Link href="/buyer/bookings">
                View My Bookings <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setConfirmedBooking(null)}
            >
              Book Another Date
            </Button>
          </div>
        </div>
      ) : records.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-6 text-center text-sm text-[#6B7280]">
          The farmer has not opened visit dates for this farm yet. Please check
          back soon or inquire directly.
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          <div className="lg:col-span-5">
            <AvailabilityCalendar
              records={records}
              selectedDate={selectedDate}
              onSelectDate={(ymd) => {
                setSelectedDate(ymd);
                const rec = records.find((r) => r.date === ymd);
                const firstSlot = rec?.timeSlots.find(
                  (s) =>
                    s.isSlotAvailable && s.maxCapacity - s.bookedVisitors > 0
                );
                setSelectedSlot(firstSlot?.slotLabel || "");
              }}
            />
          </div>

          <div className="lg:col-span-7 space-y-5">
            {!activeAvail ? (
              <div className="rounded-2xl bg-[#FAF8F2] p-5 text-sm text-[#6B7280]">
                Select an available green date on the calendar to view time
                slots.
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="flex items-center gap-1.5 text-sm font-semibold text-[#1B4332]">
                    <Clock className="h-4 w-4 text-[#52B788]" />
                    Available Time Slots for {selectedDate}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeAvail.timeSlots.map((slot) => {
                      const remaining = slot.maxCapacity - slot.bookedVisitors;
                      const slotDisabled =
                        !slot.isSlotAvailable || remaining <= 0;
                      const chosen = selectedSlot === slot.slotLabel;
                      return (
                        <button
                          key={slot.slotLabel}
                          type="button"
                          disabled={slotDisabled}
                          onClick={() => setSelectedSlot(slot.slotLabel)}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            chosen
                              ? "border-[#1B4332] bg-[#1B4332] text-white"
                              : slotDisabled
                                ? "border-[#E6DFD1] bg-[#FAF8F2] text-[#9CA3AF] cursor-not-allowed"
                                : "border-[#D8D0C0] bg-white hover:border-[#1B4332] text-[#1F2937]"
                          }`}
                        >
                          <p className="text-sm font-semibold">
                            {slot.slotLabel}
                          </p>
                          <p
                            className={`text-xs mt-0.5 ${
                              chosen ? "text-[#D8F3DC]" : "text-[#6B7280]"
                            }`}
                          >
                            {slotDisabled
                              ? "Fully Booked"
                              : `${remaining} of ${slot.maxCapacity} spots left`}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-medium text-[#1F2937] mb-1.5">
                      <Users className="h-4 w-4 text-[#52B788]" />
                      Number of Visitors
                    </label>
                    <Input
                      type="number"
                      min={1}
                      max={Math.max(1, maxAllowed)}
                      value={visitors}
                      onChange={(e) =>
                        setVisitors(Math.max(1, Number(e.target.value) || 1))
                      }
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                      Notes for Farmer (Optional)
                    </label>
                    <Input
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Dietary or arrival notes"
                    />
                  </div>
                </div>

                <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-sm">
                    <p className="text-[#6B7280]">
                      {visitors} visitor(s) × ₹{activeAvail.pricePerVisitor}
                    </p>
                    <p className="text-lg font-bold text-[#1B4332]">
                      Total Amount: ₹{estimatedTotal}
                    </p>
                  </div>
                  <Button
                    type="submit"
                    size="lg"
                    disabled={submitting || !selectedSlot || visitors > maxAllowed}
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <CalendarCheck className="mr-2 h-4 w-4" />
                        Submit Booking Request
                      </>
                    )}
                  </Button>
                </div>
              </>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
