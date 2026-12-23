"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  Calendar,
  MapPin,
  Wallet,
  BookmarkCheck,
  Loader2,
  ArrowRight,
  Clock,
  Utensils,
  BedDouble,
} from "lucide-react";
import {
  aiPlannerApi,
  BudgetBreakdown,
  BudgetOptimizationResult,
  FarmBudgetComparisonResult,
  GeneratedItinerary,
} from "@/lib/api/aiPlannerApi";
import { AiChatWidget } from "@/components/ai/AiChatWidget";
import { BudgetBreakdownPanel } from "@/components/ai/BudgetBreakdownPanel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";

const INTEREST_OPTIONS = [
  "Organic Farming",
  "Coffee & Spices",
  "Village Cooking",
  "Pottery & Crafts",
  "Nature Walks",
  "Dairy Farming",
];

export default function TripPlannerPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [destination, setDestination] = useState("Kodagu");
  const [startingLocation, setStartingLocation] = useState("Bengaluru");
  const [startDate, setStartDate] = useState("");
  const [days, setDays] = useState("3");
  const [adults, setAdults] = useState("2");
  const [children, setChildren] = useState("0");
  const [rooms, setRooms] = useState("1");
  const [totalBudget, setTotalBudget] = useState("15000");
  const [preferredAccommodation, setPreferredAccommodation] =
    useState("Farm Cottage");
  const [transportationPreference, setTransportationPreference] =
    useState("Shared Cab");
  const [interests, setInterests] = useState<string[]>([
    "Organic Farming",
    "Village Cooking",
  ]);
  const [travelPreferences, setTravelPreferences] = useState(
    "Slow-paced countryside immersion"
  );

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [standaloneBudget, setStandaloneBudget] =
    useState<BudgetBreakdown | null>(null);
  const [optimization, setOptimization] =
    useState<BudgetOptimizationResult | null>(null);
  const [comparison, setComparison] =
    useState<FarmBudgetComparisonResult | null>(null);

  const runBudgetCalculationAndOptimization = async (overrides?: {
    days?: number;
    preferredAccommodation?: string;
    transportationPreference?: string;
  }) => {
    const nextDays = overrides?.days ?? (Number(days) || 2);
    const nextAcc = overrides?.preferredAccommodation ?? preferredAccommodation;
    const nextTransport =
      overrides?.transportationPreference ?? transportationPreference;

    setOptimizing(true);
    try {
      const payload = {
        totalBudget: Math.max(100, Number(totalBudget) || 5000),
        destination: destination.trim(),
        startDate,
        days: nextDays,
        adults: Math.max(1, Number(adults) || 2),
        children: Math.max(0, Number(children) || 0),
        rooms: Math.max(1, Number(rooms) || 1),
        preferredAccommodation: nextAcc,
        transportationPreference: nextTransport,
        preferredActivities: interests,
      };
      const [estRes, optRes] = await Promise.all([
        aiPlannerApi.estimateBudget(payload),
        aiPlannerApi.optimizeBudget(payload),
      ]);
      setStandaloneBudget(estRes.budgetBreakdown);
      setOptimization(optRes.optimization);

      const topFarms = optRes.optimization.cheapestAlternatives
        .slice(0, 3)
        .map((f) => f.farm._id);
      if (topFarms.length >= 2) {
        const cmpRes = await aiPlannerApi.compareFarmBudgets({
          ...payload,
          farmIds: topFarms,
        });
        setComparison(cmpRes.comparison);
      } else {
        setComparison(null);
      }
    } catch (err) {
      toast({
        title: "Budget optimization failed",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setOptimizing(false);
    }
  };

  const handleSaveBudgetPlan = async () => {
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in as a tourist to save budget plans.",
        variant: "info",
      });
      router.push("/login");
      return;
    }
    if (user.role !== "tourist") {
      toast({
        title: "Tourist account required",
        description: "Switch to a tourist account to save budget plans.",
        variant: "error",
      });
      return;
    }

    setSavingPlan(true);
    try {
      const res = await aiPlannerApi.saveBudgetPlan({
        title: `${destination.trim() || "Rural India"} ${Number(days) || 2}-Day Budget`,
        farmId: optimization?.cheapestAlternatives[0]?.farm._id || null,
        totalBudget: Math.max(100, Number(totalBudget) || 5000),
        destination: destination.trim(),
        startDate,
        days: Number(days) || 2,
        adults: Number(adults) || 2,
        children: Number(children) || 0,
        rooms: Number(rooms) || 1,
        preferredAccommodation,
        transportationPreference,
        preferredActivities: interests,
      });
      toast({
        title: "Budget Plan Saved",
        description: res.message,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setSavingPlan(false);
    }
  };

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (destination.trim().length < 2) {
      toast({
        title: "Destination required",
        description: "Enter a destination such as Kodagu, Wayanad, or Banaras.",
        variant: "error",
      });
      return;
    }

    setGenerating(true);
    try {
      const res = await aiPlannerApi.generateItinerary({
        destination: destination.trim(),
        startingLocation: startingLocation.trim(),
        startDate,
        days: Number(days) || 2,
        adults: Number(adults) || 2,
        children: Number(children) || 0,
        rooms: Number(rooms) || 1,
        totalBudget: Number(totalBudget) || 5000,
        preferredAccommodation,
        transportationPreference,
        interests,
        travelPreferences: travelPreferences.trim(),
      });
      setItinerary(res.itinerary);
      setStandaloneBudget(res.itinerary.budgetBreakdown);
      toast({
        title: "Itinerary Generated!",
        description: `Crafted a ${res.itinerary.days.length}-day rural itinerary.`,
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not generate itinerary",
        description: err instanceof Error ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleSave = async () => {
    if (!itinerary) return;
    if (!user) {
      toast({
        title: "Sign in required",
        description: "Please sign in as a tourist to save itineraries.",
        variant: "info",
      });
      router.push("/login");
      return;
    }
    if (user.role !== "tourist") {
      toast({
        title: "Tourist account required",
        description: "Switch to a tourist account to save trip itineraries.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await aiPlannerApi.saveItinerary(itinerary);
      toast({
        title: "Trip Saved",
        description: res.message,
        variant: "success",
      });
      if (res.itinerary._id) {
        router.push(`/trip-planner/${res.itinerary._id}`);
      }
    } catch (err) {
      toast({
        title: "Save failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F5EC] pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              <Sparkles className="h-3.5 w-3.5 text-[#52B788]" />
              AI Trip Planner &amp; Budget Calculator
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
              Plan Your Rural India Journey
            </h1>
            <p className="text-sm text-[#4B5563]">
              Generate a personalized day-wise farmstay itinerary with itemized
              expenses and direct booking links.
            </p>
          </div>
          <div className="flex gap-2">
            <Button asChild variant="outline">
              <Link href="/recommendations">Farm Recommendations</Link>
            </Button>
            {user?.role === "tourist" && (
              <Button asChild>
                <Link href="/my-trips">My Saved Trips</Link>
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Planner Form + AI Chat */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleGenerate}
              className="rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-4 h-fit"
            >
            <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
              Trip Preferences
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Destination
                </label>
                <Input
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Kodagu, Wayanad, Banaras"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Starting Location
                </label>
                <Input
                  value={startingLocation}
                  onChange={(e) => setStartingLocation(e.target.value)}
                  placeholder="e.g. Bengaluru"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Start Date
                </label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Number of Days
                </label>
                <Input
                  type="number"
                  min={1}
                  max={14}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Adults
                </label>
                <Input
                  type="number"
                  min={1}
                  value={adults}
                  onChange={(e) => setAdults(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Children
                </label>
                <Input
                  type="number"
                  min={0}
                  value={children}
                  onChange={(e) => setChildren(e.target.value)}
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
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Target Budget (₹)
                </label>
                <Input
                  type="number"
                  min={500}
                  value={totalBudget}
                  onChange={(e) => setTotalBudget(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Preferred Accommodation
                </label>
                <select
                  value={preferredAccommodation}
                  onChange={(e) => setPreferredAccommodation(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#D8D0C0] bg-white px-3 text-xs"
                >
                  <option value="Day Visit Only">Day Visit Only (₹0 stay)</option>
                  <option value="Eco Tent">Eco Tent</option>
                  <option value="Farm Cottage">Farm Cottage</option>
                  <option value="Heritage Homestead">Heritage Homestead</option>
                  <option value="Any">Any</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1F2937] mb-1">
                  Transportation Preference
                </label>
                <select
                  value={transportationPreference}
                  onChange={(e) => setTransportationPreference(e.target.value)}
                  className="w-full h-10 rounded-lg border border-[#D8D0C0] bg-white px-3 text-xs"
                >
                  <option value="Public Transit">Public Transit</option>
                  <option value="Shared Cab">Shared Cab</option>
                  <option value="Private Cab">Private Cab</option>
                  <option value="Self Drive">Self Drive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1.5">
                Interests &amp; Activities
              </label>
              <div className="flex flex-wrap gap-1.5">
                {INTEREST_OPTIONS.map((tag) => {
                  const active = interests.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleInterest(tag)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border ${
                        active
                          ? "bg-[#1B4332] text-white border-[#1B4332]"
                          : "bg-[#FAF8F2] text-[#1F2937] border-[#D8D0C0]"
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1F2937] mb-1">
                Travel Preferences
              </label>
              <Input
                value={travelPreferences}
                onChange={(e) => setTravelPreferences(e.target.value)}
                placeholder="e.g. Vegetarian meals, quiet mornings"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button type="submit" className="w-full" disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-4 w-4" />
                    Generate Itinerary
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={optimizing}
                onClick={() => runBudgetCalculationAndOptimization()}
              >
                {optimizing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Calculating...
                  </>
                ) : (
                  <>
                    <Wallet className="mr-2 h-4 w-4" />
                    Estimate &amp; Optimize
                  </>
                )}
              </Button>
            </div>
            </form>

            <AiChatWidget />
          </div>

          {/* Right: Generated Itinerary & Smart Budget Breakdown */}
          <div className="lg:col-span-7 space-y-6">
            {standaloneBudget && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#52B788]">
                    Live Smart Budget Analysis
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={savingPlan}
                    onClick={handleSaveBudgetPlan}
                  >
                    {savingPlan ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                    ) : (
                      <BookmarkCheck className="h-3.5 w-3.5 mr-1.5" />
                    )}
                    Save Budget Plan
                  </Button>
                </div>
                <BudgetBreakdownPanel
                  breakdown={standaloneBudget}
                  totalBudget={Number(totalBudget) || 0}
                  days={Number(days) || 2}
                  guests={(Number(adults) || 2) + (Number(children) || 0)}
                />
              </div>
            )}

            {optimization && (
              <div className="rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-4">
                <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                  AI Budget Optimizer &amp; Alternatives
                </h3>
                <p className="text-xs text-[#4B5563]">{optimization.aiAdvice}</p>

                {optimization.optimizationSuggestions.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A47148]">
                      One-Click Cost Adjustments
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {optimization.optimizationSuggestions.map((s, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            if (s.patch.days) setDays(String(s.patch.days));
                            if (s.patch.preferredAccommodation)
                              setPreferredAccommodation(
                                s.patch.preferredAccommodation
                              );
                            if (s.patch.transportationPreference)
                              setTransportationPreference(
                                s.patch.transportationPreference
                              );
                            runBudgetCalculationAndOptimization({
                              days: s.patch.days,
                              preferredAccommodation:
                                s.patch.preferredAccommodation,
                              transportationPreference:
                                s.patch.transportationPreference,
                            });
                          }}
                          className="rounded-full border border-[#52B788]/50 bg-[#D8F3DC]/40 hover:bg-[#D8F3DC] px-3 py-1.5 text-xs font-medium text-[#1B4332] transition-colors"
                        >
                          {s.title} — Save {formatCurrency(s.savings)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {comparison && comparison.comparisons.length >= 2 && (
                  <div className="space-y-2 pt-2 border-t border-[#F3EFE4]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1B4332]">
                      Farm Cost Comparison (Cheapest: {comparison.cheapestFarmName} — saves{" "}
                      {formatCurrency(comparison.savingsVsMostExpensive)})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {comparison.comparisons.map((c) => (
                        <div
                          key={c.farm._id}
                          className="rounded-2xl border border-[#E6DFD1] bg-[#FAF8F2] p-3 text-xs space-y-1"
                        >
                          <p className="font-semibold text-[#1B4332] truncate">
                            {c.farm.farmName}
                          </p>
                          <p className="text-[#6B7280]">
                            {c.hasActualPrice
                              ? `₹${c.pricePerVisitor}/visitor (Actual)`
                              : "Visit price estimated"}
                          </p>
                          <p className="font-bold text-sm text-[#1B4332]">
                            {formatCurrency(c.breakdown.totalEstimatedCost)}
                          </p>
                          <Link
                            href={`/explore-farms/${c.farm._id}`}
                            className="text-[11px] text-[#52B788] font-semibold hover:underline inline-block"
                          >
                            View Farm →
                          </Link>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {!itinerary && !standaloneBudget ? (
              <div className="rounded-3xl border border-dashed border-[#1B4332]/20 bg-white/70 p-10 text-center space-y-3">
                <Calendar className="h-10 w-10 text-[#52B788] mx-auto" />
                <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Your Custom Day-Wise Itinerary Appears Here
                </h3>
                <p className="text-sm text-[#6B7280] max-w-md mx-auto">
                  Fill in your destination, travel dates, and budget on the left
                  to generate a tailored rural schedule with real verified farms.
                </p>
              </div>
            ) : itinerary ? (
              <>
                <div className="rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <Badge variant="forest" className="mb-2">
                        {itinerary.generationSource === "ai"
                          ? "AI Generated"
                          : "Smart Rule-Based Plan"}
                      </Badge>
                      <h2 className="font-serif text-2xl font-bold text-[#1B4332]">
                        {itinerary.title}
                      </h2>
                      <p className="text-sm text-[#4B5563] mt-1">
                        {itinerary.aiSummary}
                      </p>
                    </div>
                    <Button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                    >
                      {saving ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                      ) : (
                        <BookmarkCheck className="h-4 w-4 mr-1.5" />
                      )}
                      Save Itinerary
                    </Button>
                  </div>

                  {itinerary && (
                    <>
                    {/* Itinerary Budget Summary */}
                  <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-4 space-y-2.5">
                    <h3 className="text-sm font-semibold text-[#1B4332] flex items-center gap-1.5">
                      <Wallet className="h-4 w-4 text-[#52B788]" />
                      Estimated Budget Breakdown
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                      <div>
                        <span className="text-[#6B7280] block">
                          Farm Visit Charges (Actual)
                        </span>
                        <strong className="text-[#1B4332]">
                          {formatCurrency(
                            itinerary.budgetBreakdown.experienceCharges
                          )}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block">
                          Accommodation (Est.)
                        </span>
                        <strong className="text-[#1B4332]">
                          {formatCurrency(
                            itinerary.budgetBreakdown.accommodation
                          )}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block">
                          Food &amp; Meals (Est.)
                        </span>
                        <strong className="text-[#1B4332]">
                          {formatCurrency(itinerary.budgetBreakdown.food)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block">
                          Transportation (Est.)
                        </span>
                        <strong className="text-[#1B4332]">
                          {formatCurrency(
                            itinerary.budgetBreakdown.transportation
                          )}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#6B7280] block">
                          Additional Activities (Est.)
                        </span>
                        <strong className="text-[#1B4332]">
                          {formatCurrency(
                            itinerary.budgetBreakdown.additionalActivities
                          )}
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#A47148] font-semibold block">
                          Total Estimated
                        </span>
                        <strong className="text-sm text-[#1B4332]">
                          {formatCurrency(
                            itinerary.budgetBreakdown.totalEstimatedCost
                          )}
                        </strong>
                      </div>
                    </div>
                  </div>
                    </>
                  )}
                </div>

                {/* Day-Wise Timeline */}
                <div className="space-y-4">
                  {itinerary.days.map((day) => {
                    const fId =
                      typeof day.farmId === "object" && day.farmId
                        ? day.farmId._id
                        : day.farmId;
                    return (
                      <div
                        key={day.dayNumber}
                        className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F3EFE4] pb-3">
                          <div>
                            <span className="text-xs font-bold uppercase tracking-wider text-[#52B788]">
                              Day {day.dayNumber}
                            </span>
                            <h3 className="font-serif text-lg font-semibold text-[#1B4332]">
                              {day.title}
                            </h3>
                          </div>
                          <span className="text-xs font-bold text-[#1B4332] bg-[#FAF8F2] px-3 py-1 rounded-full border border-[#E6DFD1]">
                            Est. {formatCurrency(day.estimatedDayExpense)}
                          </span>
                        </div>

                        <ul className="space-y-1.5 text-xs text-[#374151]">
                          {day.visitingOrder.map((step, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <Clock className="h-3.5 w-3.5 text-[#52B788] shrink-0 mt-0.5" />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[#4B5563]">
                          <p className="flex items-start gap-1.5">
                            <Utensils className="h-3.5 w-3.5 text-[#A47148] shrink-0 mt-0.5" />
                            <span>{day.mealRecommendations}</span>
                          </p>
                          <p className="flex items-start gap-1.5">
                            <BedDouble className="h-3.5 w-3.5 text-[#A47148] shrink-0 mt-0.5" />
                            <span>{day.accommodationSuggestion}</span>
                          </p>
                        </div>

                        {fId && (
                          <div className="pt-2 flex justify-end">
                            <Button asChild size="sm" variant="outline">
                              <Link href={`/explore-farms/${fId}`}>
                                <MapPin className="h-3.5 w-3.5 mr-1.5" />
                                Book / View Farm
                                <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                              </Link>
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
