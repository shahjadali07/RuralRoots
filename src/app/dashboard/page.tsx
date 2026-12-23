"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  History,
  Heart,
  Star,
  UserCog,
  Compass,
  Sprout,
  Save,
  Send,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { SidebarNavItem } from "@/components/dashboard/DashboardSidebar";
import { StatsCard } from "@/components/common/StatsCard";
import { BookingCard } from "@/components/dashboard/BookingCard";
import { EmptyState } from "@/components/common/EmptyState";
import { FarmCard } from "@/components/farms/FarmCard";
import { ReviewCard } from "@/components/farms/ReviewCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBookingStore } from "@/store/useBookingStore";
import { useToast } from "@/components/ui/toast";
import { FARM_STAYS } from "@/data/mockData";
import { DEMO_USERS } from "@/data/dashboardData";
import { cn } from "@/lib/utils";

type TouristTab =
  | "overview"
  | "upcoming"
  | "previous"
  | "wishlist"
  | "reviews"
  | "profile";

export default function TouristDashboardPage() {
  const { toast } = useToast();
  const currentUser = useBookingStore((s) => s.currentUser) ?? DEMO_USERS.tourist;
  const touristBookings = useBookingStore((s) => s.touristBookings);
  const savedFarmIds = useBookingStore((s) => s.savedFarmIds);
  const touristReviews = useBookingStore((s) => s.touristReviews);
  const cancelTouristBooking = useBookingStore((s) => s.cancelTouristBooking);
  const addTouristReview = useBookingStore((s) => s.addTouristReview);
  const updateUserProfile = useBookingStore((s) => s.updateUserProfile);

  const [activeTab, setActiveTab] = useState<TouristTab>("overview");

  // Profile form state
  const [name, setName] = useState(currentUser.name);
  const [email, setEmail] = useState(currentUser.email);
  const [phone, setPhone] = useState(currentUser.phone ?? "");
  const [location, setLocation] = useState(currentUser.location);
  const [bio, setBio] = useState(currentUser.bio ?? "");

  // New review form state
  const [reviewFarmId, setReviewFarmId] = useState(FARM_STAYS[0]._id);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHighlight, setReviewHighlight] = useState("Organic Farm Stay");
  const [reviewComment, setReviewComment] = useState("");

  const upcomingBookings = touristBookings.filter(
    (b) => b.status === "upcoming" || b.status === "confirmed"
  );
  const previousBookings = touristBookings.filter(
    (b) => b.status === "completed" || b.status === "cancelled"
  );
  const wishlistFarms = FARM_STAYS.filter((f) => savedFarmIds.includes(f._id));

  const navItems: SidebarNavItem[] = [
    { label: "Overview", href: "/dashboard", icon: Compass, exact: true },
    { label: "Explore Farms", href: "/farms", icon: Sprout },
    { label: "Experiences", href: "/experiences", icon: Star },
  ];

  const handleCancelBooking = (id: string) => {
    cancelTouristBooking(id);
    toast({
      title: "Booking Cancelled",
      description: "Your reservation has been moved to previous bookings.",
      variant: "info",
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast({
        title: "Missing Required Fields",
        description: "Name and email cannot be empty.",
        variant: "error",
      });
      return;
    }
    updateUserProfile({ name, email, phone, location, bio });
    toast({
      title: "Profile Updated",
      description: "Your traveler preferences have been saved.",
    });
  };

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) {
      toast({
        title: "Please write a review",
        description: "Share a few words about your farmstay experience.",
        variant: "error",
      });
      return;
    }
    addTouristReview({
      farmId: reviewFarmId,
      guestName: currentUser.name,
      guestOrigin: currentUser.location,
      rating: reviewRating,
      visitDate: "December 2026",
      comment: reviewComment.trim(),
      stayHighlight: reviewHighlight.trim() || "Village Immersion",
    });
    setReviewComment("");
    toast({
      title: "Review Published",
      description: "Thank you for supporting local farming hosts!",
    });
  };

  const TABS: { id: TouristTab; label: string; count?: number; icon: React.ElementType }[] = [
    { id: "overview", label: "Overview", icon: Compass },
    { id: "upcoming", label: "Upcoming Stays", count: upcomingBookings.length, icon: CalendarCheck },
    { id: "previous", label: "Previous Stays", count: previousBookings.length, icon: History },
    { label: "Wishlist", id: "wishlist", count: wishlistFarms.length, icon: Heart },
    { label: "My Reviews", id: "reviews", count: touristReviews.length, icon: Star },
    { label: "Profile Settings", id: "profile", icon: UserCog },
  ];

  return (
    <DashboardShell
      portalTitle="Traveler Portal"
      portalSubtitle="Tourist Dashboard"
      navItems={navItems}
      headerBadge="Welcome Back"
      headerTitle={`Namaste, ${currentUser.name.split(" ")[0]}!`}
      headerSubtitle="Track your upcoming farmstays, saved countryside retreats, and village reviews."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farms">
            <Sprout className="h-4 w-4" />
            <span>Book New Farm Stay</span>
          </Link>
        </Button>
      }
    >
      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatsCard
          label="Upcoming Stays"
          value={upcomingBookings.length}
          helper="Confirmed retreats"
          icon={CalendarCheck}
          accent="forest"
        />
        <StatsCard
          label="Completed Trips"
          value={previousBookings.filter((b) => b.status === "completed").length}
          helper="Villages visited"
          icon={History}
          accent="sage"
        />
        <StatsCard
          label="Saved Wishlist"
          value={wishlistFarms.length}
          helper="Homesteads saved"
          icon={Heart}
          accent="earth"
        />
        <StatsCard
          label="Reviews Shared"
          value={touristReviews.length}
          helper="5.0 avg given"
          icon={Star}
          accent="cream"
        />
      </div>

      {/* Interactive Section Tabs */}
      <div className="flex flex-wrap gap-2 rounded-3xl bg-white p-2 border border-[#1B4332]/10 shadow-xs">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer",
                active
                  ? "bg-[#1B4332] text-white shadow-xs"
                  : "text-[#1F2937]/75 hover:bg-[#F8F5EC] hover:text-[#1B4332]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px]",
                    active
                      ? "bg-[#52B788] text-[#1B4332]"
                      : "bg-[#D8F3DC] text-[#1B4332]"
                  )}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {(activeTab === "overview" || activeTab === "upcoming") && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Upcoming Bookings
            </h2>
            {activeTab === "overview" && upcomingBookings.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("upcoming")}
                className="text-xs font-semibold text-[#1B4332] hover:underline cursor-pointer"
              >
                View all →
              </button>
            )}
          </div>

          {upcomingBookings.length === 0 ? (
            <EmptyState
              icon={CalendarCheck}
              title="No upcoming farmstays yet"
              description="Ready for fresh mountain air or a coffee estate morning? Browse verified rural stays across India."
              actionLabel="Explore Farm Stays"
              actionHref="/farms"
            />
          ) : (
            <div className="space-y-4">
              {upcomingBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  mode="tourist"
                  onCancel={handleCancelBooking}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {(activeTab === "overview" || activeTab === "previous") && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
            Previous Bookings
          </h2>
          {previousBookings.length === 0 ? (
            <EmptyState
              icon={History}
              title="No past trips recorded"
              description="Once you complete your first farmstay, your memories and receipts will appear here."
            />
          ) : (
            <div className="space-y-4">
              {previousBookings.map((booking) => (
                <BookingCard
                  key={booking.id}
                  booking={booking}
                  mode="tourist"
                />
              ))}
            </div>
          )}
        </section>
      )}

      {(activeTab === "overview" || activeTab === "wishlist") && (
        <section className="space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
            Saved Farmstay Wishlist
          </h2>
          {wishlistFarms.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Your wishlist is empty"
              description="Tap the heart icon on any farmstay to save it for your next slow-travel getaway."
              actionLabel="Discover Farms"
              actionHref="/farms"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {wishlistFarms.map((farm) => (
                <FarmCard key={farm._id} farm={farm} />
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "reviews" && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Your Published Reviews
            </h2>
            {touristReviews.length === 0 ? (
              <EmptyState
                icon={Star}
                title="No reviews written yet"
                description="Share your experience to help fellow travelers discover authentic farming hosts."
              />
            ) : (
              <div className="space-y-4">
                {touristReviews.map((rev) => {
                  const farm = FARM_STAYS.find((f) => f._id === rev.farmId);
                  return (
                    <ReviewCard
                      key={rev._id}
                      review={rev}
                      farmTitle={farm?.title}
                    />
                  );
                })}
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmitReview}
            className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4"
          >
            <h3 className="font-serif text-xl font-semibold text-[#1B4332]">
              Write a Farmstay Review
            </h3>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Select Farm Stay
              </label>
              <select
                value={reviewFarmId}
                onChange={(e) => setReviewFarmId(e.target.value)}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
              >
                {FARM_STAYS.map((farm) => (
                  <option key={farm._id} value={farm._id}>
                    {farm.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Rating
                </label>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>
                      {r} Stars
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Highlight
                </label>
                <Input
                  value={reviewHighlight}
                  onChange={(e) => setReviewHighlight(e.target.value)}
                  placeholder="e.g. Hearth Cooking"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Your Experience
              </label>
              <textarea
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="What made your village stay memorable?"
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
              />
            </div>

            <Button type="submit" className="w-full">
              <Send className="h-4 w-4" />
              <span>Publish Review</span>
            </Button>
          </form>
        </section>
      )}

      {activeTab === "profile" && (
        <section className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm max-w-2xl">
          <h2 className="font-serif text-2xl font-semibold text-[#1B4332] mb-1">
            Profile Settings
          </h2>
          <p className="text-sm text-[#1F2937]/70 mb-6">
            Keep your contact details updated for farmer hosts before check-in.
          </p>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Full Name
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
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
                  Phone Number
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Home City
                </label>
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Traveler Bio & Dietary Preferences
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
              />
            </div>

            <Button type="submit">
              <Save className="h-4 w-4" />
              <span>Save Profile Changes</span>
            </Button>
          </form>
        </section>
      )}
    </DashboardShell>
  );
}
