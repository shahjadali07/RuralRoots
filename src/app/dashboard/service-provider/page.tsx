"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Truck,
  CalendarCheck,
  Wallet,
  UserCog,
  PlusCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/common/StatsCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { authApi } from "@/lib/api/authApi";
import { formatCurrency } from "@/lib/utils";

interface ServiceItem {
  id: string;
  title: string;
  category: "Transportation" | "Accommodation" | "Local Guide";
  location: string;
  rate: number;
  active: boolean;
}

const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: "srv-1",
    title: "4x4 Estate Jeep Pickup (Madikeri – Farm)",
    category: "Transportation",
    location: "Coorg, Karnataka",
    rate: 1200,
    active: true,
  },
  {
    id: "srv-2",
    title: "Guided Western Ghats Birding & Spice Walk",
    category: "Local Guide",
    location: "Wayanad, Kerala",
    rate: 850,
    active: true,
  },
];

function ServiceProviderDashboardContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [summary, setSummary] = useState<Record<string, number>>({
    activeServices: 2,
    upcomingAssignments: 5,
    monthlyRevenueInr: 28500,
  });
  const [services, setServices] = useState<ServiceItem[]>(INITIAL_SERVICES);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] =
    useState<ServiceItem["category"]>("Transportation");
  const [newLocation, setNewLocation] = useState("");
  const [newRate, setNewRate] = useState("1000");

  useEffect(() => {
    authApi
      .getRoleDashboard("service-provider")
      .then((res) => setSummary(res.dashboard.summary))
      .catch(() => {});
  }, []);

  const handleAddService = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newLocation.trim()) {
      toast({
        title: "Missing Details",
        description: "Please enter a service title and location.",
        variant: "error",
      });
      return;
    }

    setServices((prev) => [
      {
        id: `srv-${Date.now()}`,
        title: newTitle.trim(),
        category: newCategory,
        location: newLocation.trim(),
        rate: Number(newRate) || 1000,
        active: true,
      },
      ...prev,
    ]);
    setNewTitle("");
    setNewLocation("");
    toast({
      title: "Service Added",
      description: "Your rural tourism service is now active.",
    });
  };

  const toggleService = (id: string) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, active: !s.active } : s))
    );
    toast({
      title: "Service Availability Updated",
      variant: "info",
    });
  };

  const navItems: SidebarNavItem[] = [
    {
      label: "Provider Overview",
      href: "/dashboard/service-provider",
      icon: Truck,
      exact: true,
    },
    { label: "Account Profile", href: "/profile", icon: UserCog },
  ];

  return (
    <DashboardShell
      portalTitle="Service Provider"
      portalSubtitle={user?.email || "Partner"}
      navItems={navItems}
      headerBadge="Role: Service Provider"
      headerTitle={`Welcome, ${user?.name || "Partner"}`}
      headerSubtitle="Manage rural transportation, local guide services, and partner bookings."
      headerActions={
        <Button asChild size="sm" variant="outline">
          <Link href="/profile">Update Profile</Link>
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatsCard
          label="Active Services"
          value={services.filter((s) => s.active).length}
          helper="Listed for travelers"
          icon={Truck}
          accent="forest"
        />
        <StatsCard
          label="Service Bookings"
          value={summary.upcomingAssignments ?? 5}
          helper="Scheduled pickups & tours"
          icon={CalendarCheck}
          accent="sage"
        />
        <StatsCard
          label="Monthly Revenue"
          value={formatCurrency(summary.monthlyRevenueInr ?? 28500)}
          helper="Direct partner payouts"
          icon={Wallet}
          accent="earth"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Service List */}
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
            Your Tourism Services
          </h2>
          {services.map((srv) => (
            <div
              key={srv.id}
              className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="cream">{srv.category}</Badge>
                  <Badge
                    className={
                      srv.active
                        ? "bg-[#D8F3DC] text-[#1B4332]"
                        : "bg-gray-100 text-gray-600"
                    }
                  >
                    {srv.active ? "Active" : "Paused"}
                  </Badge>
                </div>
                <h3 className="font-sans text-base font-semibold text-[#1B4332]">
                  {srv.title}
                </h3>
                <p className="text-xs text-[#1F2937]/65 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-[#A47148]" />
                  <span>{srv.location}</span>
                  <span>·</span>
                  <span className="font-semibold text-[#1B4332]">
                    {formatCurrency(srv.rate)}
                  </span>
                </p>
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => toggleService(srv.id)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{srv.active ? "Pause" : "Activate"}</span>
              </Button>
            </div>
          ))}
        </div>

        {/* Add New Service Form */}
        <form
          onSubmit={handleAddService}
          className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4"
        >
          <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
            Add Rural Service
          </h3>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
              Service Title
            </label>
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g. Bullock Cart Village Transfer"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                Category
              </label>
              <select
                value={newCategory}
                onChange={(e) =>
                  setNewCategory(e.target.value as ServiceItem["category"])
                }
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-semibold text-[#1B4332]"
              >
                <option value="Transportation">Transportation</option>
                <option value="Accommodation">Accommodation</option>
                <option value="Local Guide">Local Guide</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                Rate (INR)
              </label>
              <Input
                type="number"
                value={newRate}
                onChange={(e) => setNewRate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
              Service Region
            </label>
            <Input
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              placeholder="e.g. Udaipur, Rajasthan"
            />
          </div>
          <Button type="submit" className="w-full">
            <PlusCircle className="h-4 w-4" />
            <span>Add Service</span>
          </Button>
        </form>
      </div>
    </DashboardShell>
  );
}

export default function ServiceProviderRoleDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["service_provider"]}>
      <ServiceProviderDashboardContent />
    </ProtectedRoute>
  );
}

