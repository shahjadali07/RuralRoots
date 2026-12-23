"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Compass,
  Calendar,
  Trash2,
  ArrowRight,
  PlusCircle,
  Wallet,
  RefreshCw,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  aiPlannerApi,
  GeneratedItinerary,
  SavedBudgetPlan,
} from "@/lib/api/aiPlannerApi";
import { formatCurrency } from "@/lib/utils";

function MyTripsContent() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState<GeneratedItinerary[]>([]);
  const [budgetPlans, setBudgetPlans] = useState<SavedBudgetPlan[]>([]);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [editBudgetVal, setEditBudgetVal] = useState("");
  const [editDaysVal, setEditDaysVal] = useState("");
  const [updatingPlan, setUpdatingPlan] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      aiPlannerApi.getMyItineraries(),
      aiPlannerApi.getMyBudgetPlans(),
    ])
      .then(([itRes, bpRes]) => {
        if (!active) return;
        setTrips(itRes.itineraries);
        setBudgetPlans(bpRes.budgetPlans);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could not load saved trips",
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
  }, [toast]);

  const handleRecalculatePlan = async (plan: SavedBudgetPlan) => {
    setUpdatingPlan(true);
    try {
      const res = await aiPlannerApi.updateBudgetPlan(plan._id, {
        totalBudget: Number(editBudgetVal) || plan.inputs.totalBudget,
        days: Number(editDaysVal) || plan.inputs.days,
      });
      setBudgetPlans((prev) =>
        prev.map((p) => (p._id === plan._id ? res.budgetPlan : p))
      );
      setEditingPlanId(null);
      toast({
        title: "Budget Plan Recalculated",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setUpdatingPlan(false);
    }
  };

  const handleDeletePlan = async (id: string, title: string) => {
    if (!window.confirm(`Delete saved budget plan "${title}"?`)) return;
    try {
      await aiPlannerApi.deleteBudgetPlan(id);
      setBudgetPlans((prev) => prev.filter((p) => p._id !== id));
      toast({ title: "Budget plan deleted", variant: "info" });
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(`Delete saved trip "${title}"?`)) return;
    try {
      await aiPlannerApi.deleteItinerary(id);
      setTrips((prev) => prev.filter((t) => t._id !== id));
      toast({ title: "Trip deleted", variant: "info" });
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
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
              My Saved Trips
            </h1>
            <p className="text-sm text-[#6B7280]">
              View, edit, regenerate, or book farms from your saved itineraries.
            </p>
          </div>
          <Button asChild>
            <Link href="/trip-planner">
              <PlusCircle className="h-4 w-4 mr-1.5" />
              Plan New Trip
            </Link>
          </Button>
        </div>

        {loading ? (
          <DashboardSkeleton />
        ) : (
          <div className="space-y-10">
            {/* Saved Trip Itineraries */}
            {trips.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No saved trips yet"
                description="Generate a personalized day-wise rural itinerary and save it here for quick booking."
                actionLabel="Open AI Trip Planner"
                actionHref="/trip-planner"
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {trips.map((trip) => (
                  <div
                    key={trip._id}
                    className="rounded-2xl border border-[#E6DFD1] bg-white p-5 flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Badge variant="forest">
                          {trip.preferences.days} Day(s)
                        </Badge>
                        <span className="text-xs font-bold text-[#1B4332]">
                          {formatCurrency(
                            trip.budgetBreakdown.totalEstimatedCost
                          )}
                        </span>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                        {trip.title}
                      </h3>
                      <p className="text-xs text-[#6B7280] flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                        {trip.preferences.destination} •{" "}
                        {trip.preferences.adults} adult(s)
                        {trip.preferences.children > 0
                          ? `, ${trip.preferences.children} child(ren)`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-[#F3EFE4]">
                      <button
                        type="button"
                        onClick={() =>
                          trip._id && handleDelete(trip._id, trip.title)
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                      <Button asChild size="sm">
                        <Link href={`/trip-planner/${trip._id}`}>
                          Open Trip <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Saved Smart Budget Plans */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-2xl font-bold text-[#1B4332] flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-[#52B788]" />
                  Saved Smart Budget Plans
                </h2>
              </div>

              {budgetPlans.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#E6DFD1] bg-white/70 p-6 text-center text-xs text-[#6B7280]">
                  No saved budget plans yet. Use &ldquo;Estimate &amp; Optimize&rdquo; in{" "}
                  <Link href="/trip-planner" className="text-[#1B4332] underline font-medium">
                    Trip Planner
                  </Link>{" "}
                  to save and track a budget plan.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                  {budgetPlans.map((plan) => {
                    const isEditing = editingPlanId === plan._id;
                    return (
                      <div
                        key={plan._id}
                        className="rounded-2xl border border-[#E6DFD1] bg-white p-5 flex flex-col justify-between space-y-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Badge
                              variant={
                                plan.breakdown.isWithinBudget
                                  ? "forest"
                                  : "earth"
                              }
                            >
                              {plan.breakdown.isWithinBudget
                                ? "Within Budget"
                                : "Over Budget"}
                            </Badge>
                            <span className="text-xs font-bold text-[#1B4332]">
                              Est.{" "}
                              {formatCurrency(
                                plan.breakdown.totalEstimatedCost
                              )}
                            </span>
                          </div>
                          <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                            {plan.title}
                          </h3>
                          <p className="text-xs text-[#6B7280]">
                            Budget: {formatCurrency(plan.inputs.totalBudget)} •{" "}
                            {plan.inputs.days} day(s) •{" "}
                            {plan.inputs.preferredAccommodation}
                          </p>
                          <p className="text-[11px] text-[#52B788] font-medium">
                            Per person:{" "}
                            {formatCurrency(
                              plan.breakdown.costPerPerson ?? 0
                            )}{" "}
                            • Daily:{" "}
                            {formatCurrency(
                              plan.breakdown.dailyExpenseEstimate ?? 0
                            )}
                          </p>

                          {isEditing && (
                            <div className="pt-2 space-y-2 border-t border-[#F3EFE4]">
                              <div className="grid grid-cols-2 gap-2">
                                <Input
                                  type="number"
                                  min={100}
                                  value={editBudgetVal}
                                  onChange={(e) =>
                                    setEditBudgetVal(e.target.value)
                                  }
                                  placeholder="Budget ₹"
                                  className="h-8 text-xs"
                                />
                                <Input
                                  type="number"
                                  min={1}
                                  max={30}
                                  value={editDaysVal}
                                  onChange={(e) =>
                                    setEditDaysVal(e.target.value)
                                  }
                                  placeholder="Days"
                                  className="h-8 text-xs"
                                />
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={updatingPlan}
                                  onClick={() => handleRecalculatePlan(plan)}
                                >
                                  <RefreshCw className="h-3 w-3 mr-1" />
                                  Recalculate
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setEditingPlanId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-3 border-t border-[#F3EFE4]">
                          <button
                            type="button"
                            onClick={() =>
                              handleDeletePlan(plan._id, plan.title)
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPlanId(plan._id);
                              setEditBudgetVal(String(plan.inputs.totalBudget));
                              setEditDaysVal(String(plan.inputs.days));
                            }}
                            className="text-xs font-semibold text-[#1B4332] hover:underline"
                          >
                            Edit &amp; Recalculate
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function MyTripsPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <MyTripsContent />
    </ProtectedRoute>
  );
}
