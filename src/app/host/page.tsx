"use client";

import React, { useState } from "react";
import { Sprout, CheckCircle2, HandHeart, CalendarCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function HostPage() {
  const [submitted, setSubmitted] = useState(false);
  const [farmName, setFarmName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [location, setLocation] = useState("");
  const [farmType, setFarmType] = useState("Organic Vegetable & Orchard Farm");
  const [phone, setPhone] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmName.trim() || !ownerName.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        {/* Left Story */}
        <div className="lg:col-span-6 space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
            <Sprout className="h-3.5 w-3.5" />
            <span>Become a RuralRoots Host</span>
          </span>

          <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] text-[#1B4332] leading-[1.15]">
            Have a Farm? Turn It Into an Experience.
          </h1>

          <p className="text-base text-[#1F2937]/80 leading-relaxed">
            Whether you cultivate coffee in Coorg, apples in Himachal, or
            heirloom millets in Rajasthan, welcoming curious travelers brings
            supplementary income without altering your way of life.
          </p>

          <div className="space-y-4 pt-2">
            <div className="flex items-start gap-3.5 rounded-2xl bg-white p-4 border border-[#1B4332]/10">
              <HandHeart className="h-5 w-5 text-[#52B788] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-base font-semibold text-[#1B4332]">
                  Keep 88% of Every Booking
                </h3>
                <p className="text-sm text-[#1F2937]/70">
                  Transparent payouts straight to your bank account with zero
                  hidden listing fees.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3.5 rounded-2xl bg-white p-4 border border-[#1B4332]/10">
              <CalendarCheck className="h-5 w-5 text-[#A47148] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-base font-semibold text-[#1B4332]">
                  Host on Your Seasonal Schedule
                </h3>
                <p className="text-sm text-[#1F2937]/70">
                  Open rooms or day-visit workshops only when it suits your
                  harvest calendar.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Application Card */}
        <div className="lg:col-span-6">
          {submitted ? (
            <div className="rounded-3xl bg-white p-8 sm:p-10 border border-[#52B788]/40 shadow-xl space-y-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D8F3DC] text-[#1B4332]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                Application Received for {farmName}
              </h2>
              <p className="text-sm text-[#1F2937]/75 leading-relaxed">
                Thank you, {ownerName}! Our regional field coordinator for{" "}
                {location || "your district"} will contact you within 48 hours to
                schedule a friendly homestead onboarding visit.
              </p>
              <Button variant="outline" onClick={() => setSubmitted(false)}>
                Submit Another Homestead
              </Button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl bg-white p-7 sm:p-9 border border-[#1B4332]/10 shadow-[0_14px_40px_-16px_rgba(27,67,50,0.16)] space-y-5"
            >
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                  List Your Farm or Village Workshop
                </h2>
                <p className="text-sm text-[#1F2937]/65 mt-1">
                  Takes less than 2 minutes. No upfront fees.
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                    Your Full Name
                  </label>
                  <Input
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g., Kavitha Cariappa"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                    Farm / Homestead Name
                  </label>
                  <Input
                    required
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                    placeholder="e.g., Green Canopy Pepper Estate"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                      Village & State
                    </label>
                    <Input
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Wayanad, Kerala"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                      Phone Number
                    </label>
                    <Input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                    Primary Farm Focus
                  </label>
                  <select
                    value={farmType}
                    onChange={(e) => setFarmType(e.target.value)}
                    className="flex h-11 w-full rounded-xl border border-[#1B4332]/15 bg-white px-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]/50"
                  >
                    <option>Organic Vegetable & Orchard Farm</option>
                    <option>Coffee / Spice Plantation</option>
                    <option>Ethical Dairy & Pasture Homestead</option>
                    <option>Village Pottery / Traditional Craft</option>
                    <option>Eco-Nature & Forest Retreat</option>
                  </select>
                </div>
              </div>

              <Button type="submit" size="lg" className="w-full">
                Apply to Become a Host
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
