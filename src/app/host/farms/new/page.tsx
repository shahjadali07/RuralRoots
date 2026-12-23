"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sprout, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { getHostNavItems } from "@/components/dashboard/hostNav";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import { DEMO_USERS } from "@/data/dashboardData";

const SAMPLE_IMAGES = [
  { label: "Coorg Coffee Estate", value: "/images/farm-coorg.jpg" },
  { label: "Himachal Apple Orchard", value: "/images/farm-himachal.jpg" },
  { label: "Kerala Backwater Farm", value: "/images/farm-kerala.jpg" },
  { label: "Rajasthan Heritage Farm", value: "/images/farm-rajasthan.jpg" },
];

export default function AddNewFarmPage() {
  const router = useRouter();
  const { toast } = useToast();
  const addHostFarm = useBookingStore((s) => s.addHostFarm);
  const hostBookings = useBookingStore((s) => s.hostBookings);
  const pendingCount = hostBookings.filter((b) => b.status === "pending").length;

  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [stateName, setStateName] = useState("Karnataka");
  const [farmType, setFarmType] = useState("Coffee & Spice Estate");
  const [pricePerNight, setPricePerNight] = useState("3500");
  const [maxGuests, setMaxGuests] = useState("4");
  const [bedrooms, setBedrooms] = useState("2");
  const [image, setImage] = useState(SAMPLE_IMAGES[0].value);
  const [shortDescription, setShortDescription] = useState("");
  const [activitiesInput, setActivitiesInput] = useState(
    "Organic Harvesting, Village Cooking, Morning Nature Walk"
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const next: Record<string, string> = {};
    if (!title.trim()) next.title = "Farmstay title is required.";
    if (!location.trim()) next.location = "Village / District is required.";
    if (!shortDescription.trim())
      next.shortDescription = "Short description is required.";
    if (Number(pricePerNight) <= 0)
      next.pricePerNight = "Enter a valid nightly rate.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const activities = activitiesInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    addHostFarm({
      title: title.trim(),
      location: `${location.trim()}, ${stateName}`,
      region: stateName,
      state: stateName,
      pricePerNight: Number(pricePerNight),
      shortDescription: shortDescription.trim(),
      fullDescription: shortDescription.trim(),
      image,
      gallery: [image, "/images/exp-organic-farming.jpg"],
      maxGuests: Number(maxGuests) || 4,
      bedrooms: Number(bedrooms) || 2,
      farmType,
      highlights: [
        "100% Organic & Chemical-Free",
        "Home-Cooked Village Meals",
        "Rainwater Harvested Homestead",
      ],
      activities,
      includedExperiences: activities.slice(0, 2),
      amenities: ["Farm-to-table kitchen", "Solar hot water", "Wi-Fi"],
      sustainabilityBadge: "Eco-Certified Homestead",
    });

    toast({
      title: "Farm Listing Published!",
      description: `${title.trim()} is now live in your host portfolio.`,
    });
    router.push("/host/farms");
  };

  return (
    <DashboardShell
      portalTitle="Farmer Host Portal"
      portalSubtitle={DEMO_USERS.farmer.location}
      navItems={getHostNavItems(pendingCount)}
      headerBadge="New Listing"
      headerTitle="Add a New Farm Stay"
      headerSubtitle="Share your working farm, orchard, or village cottage with slow travelers."
      headerActions={
        <Button asChild variant="outline" size="sm">
          <Link href="/host/farms">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Farms</span>
          </Link>
        </Button>
      }
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-6 max-w-3xl"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Farmstay Title
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sahyadri Pepper & Mango Homestead"
            />
            {errors.title && (
              <p className="text-xs text-red-600 mt-1">{errors.title}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Village / District
            </label>
            <Input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Sirsi, Uttara Kannada"
            />
            {errors.location && (
              <p className="text-xs text-red-600 mt-1">{errors.location}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              State
            </label>
            <Input
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="Karnataka"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Farm Type
            </label>
            <select
              value={farmType}
              onChange={(e) => setFarmType(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              <option>Coffee & Spice Estate</option>
              <option>Organic Vegetable & Orchard Farm</option>
              <option>Heritage Millet Homestead</option>
              <option>Dairy & Pasture Retreat</option>
              <option>Backwater Paddy & Coconut Farm</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Cover Photo Preset
            </label>
            <select
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              {SAMPLE_IMAGES.map((img) => (
                <option key={img.value} value={img.value}>
                  {img.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Price Per Night (INR)
            </label>
            <Input
              type="number"
              value={pricePerNight}
              onChange={(e) => setPricePerNight(e.target.value)}
            />
            {errors.pricePerNight && (
              <p className="text-xs text-red-600 mt-1">{errors.pricePerNight}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Max Guests
              </label>
              <Input
                type="number"
                value={maxGuests}
                onChange={(e) => setMaxGuests(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Bedrooms
              </label>
              <Input
                type="number"
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Short Story & Homestead Highlights
            </label>
            <textarea
              rows={3}
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="Describe your crops, mud/stone cottages, and what guests will experience..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
            />
            {errors.shortDescription && (
              <p className="text-xs text-red-600 mt-1">
                {errors.shortDescription}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Included Farm Activities (comma-separated)
            </label>
            <Input
              value={activitiesInput}
              onChange={(e) => setActivitiesInput(e.target.value)}
            />
          </div>
        </div>

        <div className="rounded-2xl bg-[#D8F3DC]/45 p-4 flex items-center gap-3 text-xs text-[#1B4332]">
          <CheckCircle2 className="h-4.5 w-4.5 text-[#1B4332] shrink-0" />
          <span>
            RuralRoots charges zero listing fees. You keep 88% of every confirmed
            booking.
          </span>
        </div>

        <Button type="submit" size="lg">
          <Sprout className="h-4 w-4" />
          <span>Publish Farm Listing</span>
        </Button>
      </form>
    </DashboardShell>
  );
}
