"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  RefreshCw,
  Trash2,
  MapPin,
  Wallet,
  Loader2,
  Clock,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  aiPlannerApi,
  GeneratedItinerary,
} from "@/lib/api/aiPlannerApi";
import { BudgetBreakdownPanel } from "@/components/ai/BudgetBreakdownPanel";
import { formatCurrency } from "@/lib/utils";

function SavedTripDetailContent({ id }: { id: string }) {
  const router = useRouter();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState<GeneratedItinerary | null>(null);
  const [days, setDays] = useState("2");
  const [budget, setBudget] = useState("10000");
  const [rooms, setRooms] = useState("1");
  const [preferredAccommodation, setPreferredAccommodation] =
    useState("Farm Cottage");
  const [transportationPreference, setTransportationPreference] =
    useState("Shared Cab");
  const [regenerating, setRegenerating] = useState(false);

  useEffect(() => {
    let active = true;
    aiPlannerApi
      .getItineraryById(id)
      .then((res) => {
        if (!active) return;
        setTrip(res.itinerary);
        setDays(String(res.itinerary.preferences.days));
        setBudget(String(res.itinerary.preferences.totalBudget));
        setRooms(String(res.itinerary.preferences.rooms || 1));
        setPreferredAccommodation(
          res.itinerary.preferences.preferredAccommodation || "Farm Cottage"
        );
        setTransportationPreference(
          res.itinerary.preferences.transportationPreference || "Shared Cab"
        );
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load trip",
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
  }, [id, toast]);

  const handleRegenerate = async () => {
    if (!trip) return;
    setRegenerating(true);
    try {
      const res = await aiPlannerApi.updateItinerary(id, {
        preferences: {
          days: Number(days) || trip.preferences.days,
          totalBudget: Number(budget) || trip.preferences.totalBudget,
          rooms: Number(rooms) || 1,
          preferredAccommodation,
          transportationPreference,
        },
        regenerate: true,
      });
      setTrip(res.itinerary);
      toast({
        title: "Itinerary Regenerated",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Regeneration failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setRegenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!trip || !window.confirm(`Delete "${trip.title}"?`)) return;
    try {
      await aiPlannerApi.deleteItinerary(id);
      toast({ title: "Trip deleted", variant: "info" });
      router.push("/my-trips");
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/my-trips"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4332]/75 hover:text-[#1B4332]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to My Trips
          </Link>
          {trip && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleDelete}
              className="text-red-600 border-red-200 hover:bg-red-50"
            >
              <Trash2 className="h-3.5 w-3.5 mr-1.5" />
              Delete Trip
            </Button>
          )}
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : !trip ? (
          <EmptyState
            icon={MapPin}
            title="Trip not found"
            description="This saved itinerary does not exist or you do not have access."
            actionLabel="My Trips"
            actionHref="/my-trips"
          />
        ) : (
          <div className="space-y-6">
            <div className="rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-4">
              <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1B4332]">
                {trip.title}
              </h1>
              <p className="text-sm text-[#4B5563]">{trip.aiSummary}</p>

              {/* Edit & Regenerate */}
              <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-4 flex flex-wrap items-end gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Days
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={14}
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    className="w-24 h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Target Budget (₹)
                  </label>
                  <Input
                    type="number"
                    min={500}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-36 h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Rooms
                  </label>
                  <Input
                    type="number"
                    min={1}
                    max={25}
                    value={rooms}
                    onChange={(e) => setRooms(e.target.value)}
                    className="w-20 h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Accommodation
                  </label>
                  <select
                    value={preferredAccommodation}
                    onChange={(e) => setPreferredAccommodation(e.target.value)}
                    className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs"
                  >
                    <option value="Day Visit Only">Day Visit Only</option>
                    <option value="Eco Tent">Eco Tent</option>
                    <option value="Farm Cottage">Farm Cottage</option>
                    <option value="Heritage Homestead">Heritage Homestead</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#1F2937] mb-1">
                    Transport
                  </label>
                  <select
                    value={transportationPreference}
                    onChange={(e) => setTransportationPreference(e.target.value)}
                    className="h-9 rounded-lg border border-[#D8D0C0] bg-white px-2.5 text-xs"
                  >
                    <option value="Public Transit">Public Transit</option>
                    <option value="Shared Cab">Shared Cab</option>
                    <option value="Private Cab">Private Cab</option>
                    <option value="Self Drive">Self Drive</option>
                  </select>
                </div>
                <Button
                  type="button"
                  size="sm"
                  disabled={regenerating}
                  onClick={handleRegenerate}
                >
                  {regenerating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Recalculate &amp; Regenerate
                </Button>
                <div className="ml-auto text-right text-xs">
                  <span className="text-[#6B7280] flex items-center gap-1 justify-end">
                    <Wallet className="h-3.5 w-3.5 text-[#52B788]" /> Total
                    Estimated
                  </span>
                  <strong className="text-base text-[#1B4332]">
                    {formatCurrency(trip.budgetBreakdown.totalEstimatedCost)}
                  </strong>
                </div>
              </div>
            </div>

            <BudgetBreakdownPanel
              breakdown={trip.budgetBreakdown}
              totalBudget={Number(budget) || trip.preferences.totalBudget}
              days={Number(days) || trip.preferences.days}
              guests={
                (trip.preferences.adults || 2) +
                (trip.preferences.children || 0)
              }
            />

            <div className="space-y-4">
              {trip.days.map((day) => {
                const farmObj =
                  typeof day.farmId === "object" && day.farmId
                    ? day.farmId
                    : null;
                const fId = farmObj ? farmObj._id : day.farmId;
                return (
                  <div
                    key={day.dayNumber}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE4] pb-3">
                      <div>
                        <span className="text-xs font-bold uppercase text-[#52B788]">
                          Day {day.dayNumber}
                        </span>
                        <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                          {day.title}
                        </h3>
                      </div>
                      <span className="text-xs font-bold text-[#1B4332]">
                        Est. {formatCurrency(day.estimatedDayExpense)}
                      </span>
                    </div>

                    <ul className="space-y-1.5 text-xs text-[#374151]">
                      {day.visitingOrder.map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Clock className="h-3.5 w-3.5 text-[#52B788] shrink-0 mt-0.5" />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>

                    {fId && (
                      <div className="pt-2 flex justify-end">
                        <Button asChild size="sm">
                          <Link href={`/explore-farms/${fId}`}>
                            Proceed to Farm Booking
                          </Link>
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

async function SavedTripLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <SavedTripDetailContent id={id} />
    </ProtectedRoute>
  );
}

export default function SavedTripDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="pt-32 text-center text-sm">Loading itinerary...</div>
      }
    >
      <SavedTripLoader params={params} />
    </Suspense>
  );
}
