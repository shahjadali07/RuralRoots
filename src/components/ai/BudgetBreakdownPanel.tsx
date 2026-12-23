"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Wallet, Users, Calendar } from "lucide-react";
import { BudgetBreakdown } from "@/lib/api/aiPlannerApi";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

interface BudgetBreakdownPanelProps {
  breakdown: BudgetBreakdown;
  totalBudget?: number;
  days?: number;
  guests?: number;
}

const CATEGORY_COLORS: Record<string, string> = {
  activities: "bg-[#1B4332]",
  accommodation: "bg-[#52B788]",
  food: "bg-[#A47148]",
  transportation: "bg-[#D97706]",
  additional: "bg-[#6B7280]",
};

export function BudgetBreakdownPanel({
  breakdown,
  totalBudget,
  days = 1,
  guests = 1,
}: BudgetBreakdownPanelProps) {
  const effectiveBudget =
    totalBudget ?? breakdown.totalBudget ?? breakdown.totalEstimatedCost;
  const totalCost = breakdown.totalEstimatedCost || 0;
  const remaining =
    breakdown.remainingBalance ?? effectiveBudget - totalCost;
  const withinBudget =
    breakdown.isWithinBudget ?? (effectiveBudget > 0 ? totalCost <= effectiveBudget : true);
  const perPerson =
    breakdown.costPerPerson ?? Math.round(totalCost / Math.max(1, guests));
  const dailyEstimate =
    breakdown.dailyExpenseEstimate ?? Math.round(totalCost / Math.max(1, days));

  const fallbackLines = [
    {
      category: "activities" as const,
      label: "Farm Activities & Visits",
      amount: breakdown.experienceCharges,
      source: "actual" as const,
    },
    {
      category: "accommodation" as const,
      label: "Accommodation",
      amount: breakdown.accommodation,
      source: "estimated" as const,
    },
    {
      category: "food" as const,
      label: "Rural Meals & Dining",
      amount: breakdown.food,
      source: "estimated" as const,
    },
    {
      category: "transportation" as const,
      label: "Local Transportation",
      amount: breakdown.transportation,
      source: "estimated" as const,
    },
    {
      category: "additional" as const,
      label: "Additional Workshops & Misc",
      amount: breakdown.additionalActivities,
      source: "estimated" as const,
    },
  ];

  const lines =
    breakdown.lineItems && breakdown.lineItems.length > 0
      ? breakdown.lineItems
      : fallbackLines;

  return (
    <div className="rounded-3xl border border-[#E6DFD1] bg-white p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-lg font-semibold text-[#1B4332] flex items-center gap-2">
          <Wallet className="h-4 w-4 text-[#52B788]" />
          Smart Budget Breakdown
        </h3>
        <Badge variant={withinBudget ? "forest" : "earth"}>
          {withinBudget ? (
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Within Budget
            </span>
          ) : (
            <span className="inline-flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> Over Budget
            </span>
          )}
        </Badge>
      </div>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">
            Total Budget
          </p>
          <p className="text-base font-bold text-[#1B4332] mt-0.5">
            {formatCurrency(effectiveBudget)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">
            Est. Expenses
          </p>
          <p className="text-base font-bold text-[#1B4332] mt-0.5">
            {formatCurrency(totalCost)}
          </p>
        </div>
        <div
          className={`rounded-2xl border p-3 ${
            remaining >= 0
              ? "bg-[#D8F3DC]/45 border-[#52B788]/40"
              : "bg-red-50 border-red-200"
          }`}
        >
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280]">
            {remaining >= 0 ? "Remaining" : "Over By"}
          </p>
          <p
            className={`text-base font-bold mt-0.5 ${
              remaining >= 0 ? "text-[#1B4332]" : "text-red-700"
            }`}
          >
            {formatCurrency(Math.abs(remaining))}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280] flex items-center gap-1">
            <Users className="h-3 w-3" /> Per Person
          </p>
          <p className="text-base font-bold text-[#1B4332] mt-0.5">
            {formatCurrency(perPerson)}
          </p>
        </div>
        <div className="rounded-2xl bg-[#FAF8F2] border border-[#E6DFD1] p-3">
          <p className="text-[11px] uppercase tracking-wider text-[#6B7280] flex items-center gap-1">
            <Calendar className="h-3 w-3" /> Daily Avg
          </p>
          <p className="text-base font-bold text-[#1B4332] mt-0.5">
            {formatCurrency(dailyEstimate)}
          </p>
        </div>
      </div>

      {/* Visual Stacked Expense Chart */}
      {totalCost > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-[#6B7280]">
            <span>Expense Distribution Chart</span>
            <span>
              Actual (MongoDB):{" "}
              <strong className="text-[#1B4332]">
                {formatCurrency(breakdown.actualPricesTotal ?? breakdown.experienceCharges)}
              </strong>{" "}
              • Estimated:{" "}
              <strong className="text-[#A47148]">
                {formatCurrency(
                  breakdown.estimatedExpensesTotal ??
                    Math.max(0, totalCost - breakdown.experienceCharges)
                )}
              </strong>
            </span>
          </div>
          <div className="h-4 w-full rounded-full overflow-hidden flex bg-[#F3EFE4]">
            {lines.map((item, idx) => {
              const pct = Math.max(0, (item.amount / totalCost) * 100);
              if (pct <= 0) return null;
              return (
                <div
                  key={`${item.category}-${idx}`}
                  style={{ width: `${pct}%` }}
                  title={`${item.label}: ${formatCurrency(item.amount)} (${Math.round(pct)}%)`}
                  className={`${CATEGORY_COLORS[item.category] || "bg-[#1B4332]"} h-full transition-all`}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* Category-wise Breakdown */}
      <div className="space-y-2.5">
        {lines.map((item, idx) => {
          const pct = totalCost > 0 ? Math.round((item.amount / totalCost) * 100) : 0;
          return (
            <div key={`${item.category}-row-${idx}`} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${CATEGORY_COLORS[item.category] || "bg-[#1B4332]"}`}
                  />
                  <span className="font-medium text-[#1B4332]">
                    {item.label}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      item.source === "actual"
                        ? "bg-[#D8F3DC] text-[#1B4332]"
                        : "bg-[#FAF3E8] text-[#A47148]"
                    }`}
                  >
                    {item.source === "actual" ? "Actual DB Price" : "Estimated"}
                  </span>
                </div>
                <span className="font-semibold text-[#1B4332]">
                  {formatCurrency(item.amount)}{" "}
                  <span className="text-[#6B7280] font-normal">({pct}%)</span>
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#F3EFE4] overflow-hidden">
                <div
                  className={`h-full rounded-full ${CATEGORY_COLORS[item.category] || "bg-[#1B4332]"}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Missing Price Warnings */}
      {breakdown.missingPriceWarnings &&
        breakdown.missingPriceWarnings.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs text-amber-900 space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              Pricing Transparency Notes
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              {breakdown.missingPriceWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}
    </div>
  );
}
