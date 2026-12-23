"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { format } from "date-fns";
import {
  CalendarDays,
  Plus,
  Trash2,
  Save,
  Loader2,
  Ban,
  ArrowRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { AvailabilityCalendar } from "@/components/booking/AvailabilityCalendar";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { farmerApi, FarmRecord } from "@/lib/api/farmerApi";
import { AvailabilityRecord, bookingApi } from "@/lib/api/bookingApi";

interface SlotDraft {
  slotLabel: string;
  maxCapacity: number;
  isSlotAvailable: boolean;
}

const DEFAULT_SLOTS: SlotDraft[] = [
  { slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 8, isSlotAvailable: true },
  { slotLabel: "03:00 PM - 06:00 PM", maxCapacity: 8, isSlotAvailable: true },
];

function FarmerAvailabilityContent() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [farms, setFarms] = useState<FarmRecord[]>([]);
  const [selectedFarmId, setSelectedFarmId] = useState("");
  const [records, setRecords] = useState<AvailabilityRecord[]>([]);
  const [selectedDate, setSelectedDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );

  // Form state for selectedDate
  const [isAvailable, setIsAvailable] = useState(true);
  const [blockReason, setBlockReason] = useState("");
  const [pricePerVisitor, setPricePerVisitor] = useState("500");
  const [slots, setSlots] = useState<SlotDraft[]>(DEFAULT_SLOTS);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringWeeks, setRecurringWeeks] = useState("2");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadAvailability = useCallback(
    async (farmId: string) => {
      if (!farmId) return;
      try {
        const res = await bookingApi.getFarmAvailability(farmId);
        setRecords(res.availability);
      } catch (err) {
        toast({
          title: "Could not load availability",
          description:
            err instanceof Error ? err.message : "Please try again.",
          variant: "error",
        });
      }
    },
    [toast]
  );

  useEffect(() => {
    let active = true;
    farmerApi
      .getMyFarms()
      .then((res) => {
        if (!active) return;
        setFarms(res.farms);
        if (res.farms[0]) {
          setSelectedFarmId(res.farms[0]._id);
          loadAvailability(res.farms[0]._id);
        }
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load farms",
          description:
            err instanceof Error ? err.message : "Please refresh.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loadAvailability, toast]);

  const activeRecord = records.find((r) => r.date === selectedDate) || null;

  const handleDateSelect = (ymd: string) => {
    setSelectedDate(ymd);
    const rec = records.find((r) => r.date === ymd);
    if (rec) {
      setIsAvailable(rec.isAvailable);
      setBlockReason(rec.blockReason || "");
      setPricePerVisitor(String(rec.pricePerVisitor));
      setSlots(
        rec.timeSlots.map((s) => ({
          slotLabel: s.slotLabel,
          maxCapacity: s.maxCapacity,
          isSlotAvailable: s.isSlotAvailable,
        }))
      );
    } else {
      setIsAvailable(true);
      setBlockReason("");
      setPricePerVisitor("500");
      setSlots(DEFAULT_SLOTS);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFarmId) return;
    if (slots.length === 0 || slots.some((s) => !s.slotLabel.trim())) {
      toast({
        title: "Invalid time slots",
        description: "Please provide at least one valid time slot.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await bookingApi.upsertAvailability({
        farmId: selectedFarmId,
        date: selectedDate,
        timeSlots: slots,
        pricePerVisitor: Number(pricePerVisitor) || 0,
        isAvailable,
        blockReason: isAvailable ? "" : blockReason.trim(),
        isRecurring,
        recurringDays: isRecurring ? Number(recurringWeeks) || 0 : 0,
      });
      await loadAvailability(selectedFarmId);
      toast({
        title: "Availability saved",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Failed to save availability",
        description:
          err instanceof Error ? err.message : "Please check your inputs.",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!activeRecord) return;
    if (!window.confirm(`Delete availability for ${selectedDate}?`)) return;
    setDeleting(true);
    try {
      await bookingApi.deleteAvailability(activeRecord._id);
      await loadAvailability(selectedFarmId);
      toast({
        title: "Availability deleted",
        description: `Removed schedule for ${selectedDate}.`,
        variant: "info",
      });
    } catch (err) {
      toast({
        title: "Cannot delete",
        description:
          err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Farmer Portal"
      navItems={FARMER_NAV_ITEMS}
      headerTitle="Farm Availability Calendar"
      headerSubtitle="Configure visit dates, time slots, visitor capacity, and holiday blocks for your farms."
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/farmer/bookings">
            Manage Bookings <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : farms.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No farms registered yet"
          description="Register a farm first before configuring visitor availability and time slots."
          actionLabel="Register Farm"
          actionHref="/farmer/farms/add"
        />
      ) : (
        <div className="space-y-6">
          {/* Farm Selector */}
          <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <label
                htmlFor="farm-select"
                className="block text-sm font-semibold text-[#1B4332]"
              >
                Select Farm to Manage
              </label>
              <p className="text-xs text-[#6B7280]">
                Choose a farm to view and update its visit calendar.
              </p>
            </div>
            <select
              id="farm-select"
              value={selectedFarmId}
              onChange={(e) => {
                setSelectedFarmId(e.target.value);
                loadAvailability(e.target.value);
              }}
              className="h-10 rounded-xl border border-[#D8D0C0] bg-white px-4 text-sm font-medium text-[#1B4332] min-w-[260px]"
            >
              {farms.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.farmName} ({f.verificationStatus})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Calendar */}
            <div className="lg:col-span-5">
              <AvailabilityCalendar
                records={records}
                selectedDate={selectedDate}
                onSelectDate={handleDateSelect}
                allowUnconfigured
              />
            </div>

            {/* Date Configuration Form */}
            <form
              onSubmit={handleSave}
              className="lg:col-span-7 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE4] pb-3">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                    Schedule for {selectedDate}
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    {activeRecord
                      ? `Booked visitors: ${activeRecord.bookedVisitors} / ${activeRecord.maximumCapacity}`
                      : "Not configured yet — set slots & capacity below."}
                  </p>
                </div>
                {activeRecord && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={deleting}
                    onClick={handleDelete}
                    className="text-red-600 border-red-200 hover:bg-red-50"
                  >
                    {deleting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                    )}
                    Delete
                  </Button>
                )}
              </div>

              {/* Availability Status Toggle */}
              <div className="flex flex-wrap items-center gap-4">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-[#1B4332] cursor-pointer">
                  <input
                    type="radio"
                    checked={isAvailable}
                    onChange={() => setIsAvailable(true)}
                    className="accent-[#1B4332]"
                  />
                  Available for Visitors
                </label>
                <label className="inline-flex items-center gap-2 text-sm font-medium text-red-700 cursor-pointer">
                  <input
                    type="radio"
                    checked={!isAvailable}
                    onChange={() => setIsAvailable(false)}
                    className="accent-red-600"
                  />
                  <Ban className="h-3.5 w-3.5" />
                  Block Date (Holiday / Personal)
                </label>
              </div>

              {!isAvailable && (
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Block Reason (Optional)
                  </label>
                  <Input
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder="e.g. Family festival / Harvest maintenance"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Price Per Visitor (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={pricePerVisitor}
                    onChange={(e) => setPricePerVisitor(e.target.value)}
                  />
                </div>

                <div className="flex items-end gap-3">
                  <label className="inline-flex items-center gap-2 text-sm text-[#1F2937] pb-2">
                    <input
                      type="checkbox"
                      checked={isRecurring}
                      onChange={(e) => setIsRecurring(e.target.checked)}
                      className="accent-[#1B4332]"
                    />
                    Repeat weekly
                  </label>
                  {isRecurring && (
                    <Input
                      type="number"
                      min={1}
                      max={12}
                      value={recurringWeeks}
                      onChange={(e) => setRecurringWeeks(e.target.value)}
                      className="w-20"
                      title="Number of additional weeks"
                    />
                  )}
                </div>
              </div>

              {/* Time Slots */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-[#1F2937]">
                    Time Slots &amp; Max Capacity
                  </label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSlots((prev) => [
                        ...prev,
                        {
                          slotLabel: "04:00 PM - 06:30 PM",
                          maxCapacity: 6,
                          isSlotAvailable: true,
                        },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add Slot
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {slots.map((slot, idx) => (
                    <div
                      key={idx}
                      className="flex flex-wrap sm:flex-nowrap items-center gap-2 rounded-xl bg-[#FAF8F2] p-3 border border-[#E6DFD1]"
                    >
                      <Input
                        value={slot.slotLabel}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((s, i) =>
                              i === idx ? { ...s, slotLabel: e.target.value } : s
                            )
                          )
                        }
                        placeholder="e.g. 09:00 AM - 12:00 PM"
                        className="flex-1"
                      />
                      <Input
                        type="number"
                        min={1}
                        value={slot.maxCapacity}
                        onChange={(e) =>
                          setSlots((prev) =>
                            prev.map((s, i) =>
                              i === idx
                                ? {
                                    ...s,
                                    maxCapacity: Number(e.target.value) || 1,
                                  }
                                : s
                            )
                          )
                        }
                        className="w-24"
                        title="Max visitors"
                      />
                      <button
                        type="button"
                        disabled={slots.length <= 1}
                        onClick={() =>
                          setSlots((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-2 text-red-600 disabled:opacity-30"
                        aria-label="Remove slot"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Availability
                    </>
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}

export default function FarmerAvailabilityPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerAvailabilityContent />
    </ProtectedRoute>
  );
}
