"use client";

import React, { useState } from "react";
import { Save, ShieldCheck } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import { DEMO_USERS } from "@/data/dashboardData";

export default function HostProfilePage() {
  const { toast } = useToast();
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const pendingCount = hostBookings.filter((b) => b.status === "pending").length;

  const [name, setName] = useState(DEMO_USERS.farmer.name);
  const [email, setEmail] = useState(DEMO_USERS.farmer.email);
  const [phone, setPhone] = useState(DEMO_USERS.farmer.phone ?? "");
  const [location, setLocation] = useState(DEMO_USERS.farmer.location);
  const [languages, setLanguages] = useState("English, Kannada, Hindi, Kodava");
  const [bio, setBio] = useState(DEMO_USERS.farmer.bio ?? "");

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    toast({
      title: "Host Profile Saved",
      description: "Your public farmer host bio and languages are updated.",
    });
  };

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingCount)}
      headerBadge="Host Settings"
      headerTitle="Farmer Host Profile"
      headerSubtitle="Tell travelers about your family farm, crops, and village traditions."
    >
      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm max-w-2xl space-y-6">
        <div className="flex items-center gap-3 rounded-2xl bg-[#D8F3DC]/50 p-4 text-xs text-[#1B4332]">
          <ShieldCheck className="h-5 w-5 shrink-0 text-[#1B4332]" />
          <span>
            <strong>Verified RuralRoots Host:</strong> Your KYC and organic
            homestead inspection are valid through December 2027.
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Host Name
              </label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Email Address
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Phone / WhatsApp
              </label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Village & District
              </label>
              <Input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Languages Spoken
            </label>
            <Input
              value={languages}
              onChange={(e) => setLanguages(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Farmer Story & Hospitality Bio
            </label>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
            />
          </div>

          <Button type="submit">
            <Save className="h-4 w-4" />
            <span>Save Host Profile</span>
          </Button>
        </form>
      </div>
    </DashboardShell>
  );
}
