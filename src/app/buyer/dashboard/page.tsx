"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Sprout,
  ShoppingBasket,
  Heart,
  SlidersHorizontal,
  UserCheck,
  ArrowRight,
  Package,
  Clock,
  CheckCircle2,
  Search,
  Sparkles,
  Loader2,
  Save,
  MapPin,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { BUYER_NAV_ITEMS } from "@/components/buyer/buyerNav";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  BuyerActivityResponse,
  BuyerDashboardResponse,
  BuyerFavouritesResponse,
  BuyerSummaryFarm,
  BuyerSummaryProduct,
  buyerApi,
} from "@/lib/api/buyerApi";

const CROP_CATEGORY_OPTIONS = [
  "Vegetables",
  "Fruits",
  "Grains & Millets",
  "Pulses",
  "Spices & Plantation",
  "Dairy & Honey",
];

function ProductMiniCard({ product }: { product: BuyerSummaryProduct }) {
  const img = product.images?.[0] || "/images/farm-coorg.jpg";
  return (
    <Link
      href={`/products/${product._id}`}
      className="group rounded-2xl border border-[#E6DFD1] bg-white overflow-hidden hover:shadow-md transition-all flex flex-col"
    >
      <div className="relative h-36 w-full bg-[#EFECE3] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img}
          alt={product.productName}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span className="absolute top-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332] shadow-sm">
          {product.availabilityStatus}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#A47148]">
            {product.category}
          </p>
          <h4 className="font-semibold text-[#1B4332] line-clamp-1 mt-0.5">
            {product.productName}
          </h4>
          {product.farmId?.farmName && (
            <p className="text-xs text-[#6B7280] line-clamp-1 mt-0.5">
              {product.farmId.farmName}
            </p>
          )}
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-[#F3EFE4]">
          <span className="text-sm font-bold text-[#1B4332]">
            ₹{product.price}
            <span className="text-xs font-normal text-[#6B7280]">
              /{product.unit}
            </span>
          </span>
          <span className="text-xs font-medium text-[#52B788] group-hover:translate-x-0.5 transition-transform">
            View →
          </span>
        </div>
      </div>
    </Link>
  );
}

function FarmMiniCard({ farm }: { farm: BuyerSummaryFarm }) {
  const img = farm.farmImages?.[0] || "/images/farm-kerala.jpg";
  return (
    <Link
      href={`/farms/${farm._id}`}
      className="group rounded-2xl border border-[#E6DFD1] bg-white overflow-hidden hover:shadow-md transition-all flex flex-col"
    >
      <div className="relative h-36 w-full bg-[#EFECE3] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={img}
          alt={farm.farmName}
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <span className="absolute top-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B4332] shadow-sm">
          {farm.farmingType}
        </span>
      </div>
      <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
        <div>
          <h4 className="font-semibold text-[#1B4332] line-clamp-1">
            {farm.farmName}
          </h4>
          {farm.location && (
            <p className="flex items-center gap-1 text-xs text-[#6B7280] mt-1 line-clamp-1">
              <MapPin className="h-3 w-3 shrink-0 text-[#52B788]" />
              {[
                farm.location.village,
                farm.location.district,
                farm.location.state,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          )}
        </div>
        <div className="pt-2 border-t border-[#F3EFE4] flex justify-end">
          <span className="text-xs font-medium text-[#52B788] group-hover:translate-x-0.5 transition-transform">
            View Farm →
          </span>
        </div>
      </div>
    </Link>
  );
}

function BuyerDashboardContent() {
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [dashboard, setDashboard] = useState<BuyerDashboardResponse | null>(
    null
  );
  const [activity, setActivity] = useState<
    BuyerActivityResponse["activity"] | null
  >(null);
  const [favourites, setFavourites] = useState<BuyerFavouritesResponse | null>(
    null
  );

  // Preferences form state
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [preferredLocationsText, setPreferredLocationsText] = useState("");
  const [preferredFarmingType, setPreferredFarmingType] = useState<
    "All" | "Organic" | "Conventional"
  >("All");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [bulkRequirements, setBulkRequirements] = useState("");

  const applyDashboardData = useCallback(
    (
      dashRes: BuyerDashboardResponse,
      actRes: BuyerActivityResponse,
      favRes: BuyerFavouritesResponse
    ) => {
      setDashboard(dashRes);
      setActivity(actRes.activity);
      setFavourites(favRes);

      const bp = dashRes.buyerProfile;
      setPreferredCategories(bp.preferredCategories || []);
      setPreferredLocationsText((bp.preferredLocations || []).join(", "));
      setPreferredFarmingType(
        bp.purchasingPreferences?.preferredFarmingType || "All"
      );
      setMinPrice(
        bp.purchasingPreferences?.minPrice !== null &&
          bp.purchasingPreferences?.minPrice !== undefined
          ? String(bp.purchasingPreferences.minPrice)
          : ""
      );
      setMaxPrice(
        bp.purchasingPreferences?.maxPrice !== null &&
          bp.purchasingPreferences?.maxPrice !== undefined
          ? String(bp.purchasingPreferences.maxPrice)
          : ""
      );
      setBulkRequirements(bp.purchasingPreferences?.bulkRequirements || "");
    },
    []
  );

  const loadAll = useCallback(async () => {
    try {
      const [dashRes, actRes, favRes] = await Promise.all([
        buyerApi.getDashboard(),
        buyerApi.getActivity(),
        buyerApi.getFavourites(),
      ]);
      applyDashboardData(dashRes, actRes, favRes);
    } catch (err) {
      toast({
        title: "Failed to load buyer dashboard",
        description:
          err instanceof Error ? err.message : "Please refresh the page.",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [applyDashboardData, toast]);

  useEffect(() => {
    let active = true;
    Promise.all([
      buyerApi.getDashboard(),
      buyerApi.getActivity(),
      buyerApi.getFavourites(),
    ])
      .then(([dashRes, actRes, favRes]) => {
        if (!active) return;
        applyDashboardData(dashRes, actRes, favRes);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Failed to load buyer dashboard",
          description:
            err instanceof Error ? err.message : "Please refresh the page.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyDashboardData, toast]);

  const toggleCategory = (cat: string) => {
    setPreferredCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const locations = preferredLocationsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      await buyerApi.updatePreferences({
        preferredCategories,
        preferredLocations: locations,
        preferredFarmingType,
        minPrice: minPrice.trim() === "" ? null : Number(minPrice),
        maxPrice: maxPrice.trim() === "" ? null : Number(maxPrice),
        bulkRequirements: bulkRequirements.trim(),
      });

      await loadAll();
      toast({
        title: "Preferences saved",
        description: "Your product recommendations have been updated.",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not save preferences",
        description:
          err instanceof Error ? err.message : "Please check your inputs.",
        variant: "error",
      });
    } finally {
      setSavingPrefs(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="RuralRoots"
      portalSubtitle="Buyer Portal"
      navItems={BUYER_NAV_ITEMS}
      headerTitle={
        dashboard?.user?.name
          ? `Welcome back, ${dashboard.user.name.split(" ")[0]}`
          : "Buyer Dashboard"
      }
      headerSubtitle="Discover verified farms, track inquiries, manage favourites, and tailor your sourcing preferences."
      headerBadge={
        dashboard ? `Buyer Type: ${dashboard.buyerProfile.buyerType}` : undefined
      }
      headerActions={
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/buyer/profile">Manage Profile</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/products">
              Browse Products <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
      }
    >
      {loading || !dashboard ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-8">
          {/* Overview KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatsCard
              label="Profile Completion"
              value={`${dashboard.stats.profileCompletion}%`}
              helper={
                dashboard.stats.profileCompletion < 100
                  ? "Complete address & preferences"
                  : "All set for sourcing"
              }
              icon={UserCheck}
              accent="forest"
            />
            <StatsCard
              label="Favourite Farms"
              value={dashboard.stats.favouriteFarmsCount}
              helper="Saved rural farms"
              icon={Heart}
              accent="sage"
            />
            <StatsCard
              label="Favourite Products"
              value={dashboard.stats.favouriteProductsCount}
              helper="Shortlisted produce"
              icon={ShoppingBasket}
              accent="earth"
            />
            <StatsCard
              label="Active Inquiries"
              value={dashboard.stats.inquiriesCount}
              helper="Sent to verified farmers"
              icon={Clock}
              accent="cream"
            />
          </div>

          {/* Quick Actions */}
          <section className="rounded-2xl border border-[#E6DFD1] bg-white p-5">
            <h2 className="text-base font-semibold text-[#1B4332] mb-3">
              Quick Actions
            </h2>
            <div className="flex flex-wrap gap-2.5">
              <Button asChild variant="outline" size="sm">
                <Link href="/farms">
                  <Sprout className="mr-1.5 h-4 w-4 text-[#52B788]" />
                  Explore Farms
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/products">
                  <ShoppingBasket className="mr-1.5 h-4 w-4 text-[#52B788]" />
                  Browse Products
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href="#favourites">
                  <Heart className="mr-1.5 h-4 w-4 text-[#A47148]" />
                  View Favourite Farms
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <a href="#favourites">
                  <Sparkles className="mr-1.5 h-4 w-4 text-[#A47148]" />
                  View Favourite Products
                </a>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/buyer/profile">
                  <UserCheck className="mr-1.5 h-4 w-4 text-[#1B4332]" />
                  Manage Profile
                </Link>
              </Button>
            </div>
          </section>

          {/* Recommended Agricultural Products */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                  Recommended Agricultural Products
                </h2>
                <p className="text-sm text-[#6B7280]">
                  Matched to your preferred crop categories, farming type, and
                  price range.
                </p>
              </div>
              <Button asChild variant="ghost" size="sm">
                <Link href="/products">View all →</Link>
              </Button>
            </div>
            {dashboard.recommendedProducts.length === 0 ? (
              <EmptyState
                icon={ShoppingBasket}
                title="No matching products yet"
                description="Update your preferences below or browse all produce directly from verified Indian farms."
                actionLabel="Browse Products"
                actionHref="/products"
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {dashboard.recommendedProducts.map((p) => (
                  <ProductMiniCard key={p._id} product={p} />
                ))}
              </div>
            )}
          </section>

          {/* My Activities: Recently Explored & Favourites */}
          <section id="favourites" className="space-y-6 scroll-mt-24">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              My Activities & Favourites
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Favourite Farms */}
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1B4332] flex items-center gap-2">
                    <Heart className="h-4 w-4 text-[#A47148]" />
                    Favourite Farms ({favourites?.favouriteFarms.length || 0})
                  </h3>
                  <Link
                    href="/farms"
                    className="text-xs font-medium text-[#52B788] hover:underline"
                  >
                    Explore more
                  </Link>
                </div>
                {!favourites || favourites.favouriteFarms.length === 0 ? (
                  <p className="text-sm text-[#6B7280] py-4">
                    You have not saved any favourite farms yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {favourites.favouriteFarms.slice(0, 4).map((farm) => (
                      <FarmMiniCard key={farm._id} farm={farm} />
                    ))}
                  </div>
                )}
              </div>

              {/* Favourite Products */}
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1B4332] flex items-center gap-2">
                    <ShoppingBasket className="h-4 w-4 text-[#52B788]" />
                    Favourite Products (
                    {favourites?.favouriteProducts.length || 0})
                  </h3>
                  <Link
                    href="/products"
                    className="text-xs font-medium text-[#52B788] hover:underline"
                  >
                    Browse produce
                  </Link>
                </div>
                {!favourites || favourites.favouriteProducts.length === 0 ? (
                  <p className="text-sm text-[#6B7280] py-4">
                    No favourite products saved yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {favourites.favouriteProducts.slice(0, 4).map((prod) => (
                      <ProductMiniCard key={prod._id} product={prod} />
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recently Viewed & Saved Searches */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <h3 className="font-semibold text-[#1B4332] text-sm">
                  Recently Viewed Products
                </h3>
                {!activity || activity.recentlyViewedProducts.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    Products you inspect will appear here.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activity.recentlyViewedProducts.slice(0, 5).map((p) => (
                      <li key={p._id}>
                        <Link
                          href={`/products/${p._id}`}
                          className="flex items-center justify-between text-sm text-[#1F2937] hover:text-[#1B4332]"
                        >
                          <span className="truncate">{p.productName}</span>
                          <span className="text-xs font-semibold text-[#52B788] ml-2">
                            ₹{p.price}/{p.unit}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <h3 className="font-semibold text-[#1B4332] text-sm">
                  Recently Viewed Farms
                </h3>
                {!activity || activity.recentlyViewedFarms.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    Farms you explore will appear here.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activity.recentlyViewedFarms.slice(0, 5).map((f) => (
                      <li key={f._id}>
                        <Link
                          href={`/farms/${f._id}`}
                          className="flex items-center justify-between text-sm text-[#1F2937] hover:text-[#1B4332]"
                        >
                          <span className="truncate">{f.farmName}</span>
                          <span className="text-xs text-[#6B7280] ml-2">
                            {f.farmingType}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <h3 className="font-semibold text-[#1B4332] text-sm flex items-center gap-1.5">
                  <Search className="h-3.5 w-3.5 text-[#52B788]" />
                  Saved Searches
                </h3>
                {!activity || activity.savedSearches.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">
                    No saved searches yet. Use the Explore Farms or Products
                    filters to discover produce.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {activity.savedSearches.slice(0, 5).map((s, idx) => (
                      <li
                        key={`${s.query}-${idx}`}
                        className="text-sm text-[#1F2937] rounded-lg bg-[#F8F5EC] px-3 py-1.5"
                      >
                        {s.query}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </section>

          {/* Purchasing Section (Real inquiries + honest empty states for orders) */}
          <section className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Purchasing & Requests
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {/* Pending Requests (Real Inquiries) */}
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1B4332] flex items-center gap-2">
                    <Clock className="h-4 w-4 text-[#A47148]" />
                    Pending Requests
                  </h3>
                  <Badge variant="forest">
                    {dashboard.purchasing.pendingRequests.length}
                  </Badge>
                </div>
                {dashboard.purchasing.pendingRequests.length === 0 ? (
                  <p className="text-sm text-[#6B7280] py-4">
                    No active product or farm inquiries sent yet.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {dashboard.purchasing.pendingRequests.map((inq) => (
                      <li
                        key={inq._id}
                        className="rounded-xl border border-[#EFECE3] bg-[#FAF8F2] p-3 text-sm space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[#1B4332]">
                            {inq.farmId?.farmName || "Farm Inquiry"}
                          </span>
                          <Badge variant="earth" className="text-[10px]">
                            {inq.status || "Pending"}
                          </Badge>
                        </div>
                        <p className="text-xs text-[#4B5563] line-clamp-2">
                          {inq.message}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Active Orders */}
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <h3 className="font-semibold text-[#1B4332] flex items-center gap-2">
                  <Package className="h-4 w-4 text-[#52B788]" />
                  Active Orders
                </h3>
                <div className="py-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#1F2937]">
                    No active orders yet
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Direct checkout orders will appear here once order
                    fulfillment is enabled.
                  </p>
                </div>
              </div>

              {/* Completed Transactions */}
              <div className="rounded-2xl border border-[#E6DFD1] bg-white p-5 space-y-3">
                <h3 className="font-semibold text-[#1B4332] flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-[#52B788]" />
                  Purchase History
                </h3>
                <div className="py-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#1F2937]">
                    No completed transactions
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    Your completed agricultural purchases and invoices will be
                    recorded here.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Buyer Preferences */}
          <section
            id="preferences"
            className="scroll-mt-24 rounded-2xl border border-[#E6DFD1] bg-white p-6 space-y-5"
          >
            <div>
              <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-[#1B4332]">
                <SlidersHorizontal className="h-5 w-5 text-[#52B788]" />
                Sourcing & Purchasing Preferences
              </h2>
              <p className="text-sm text-[#6B7280] mt-1">
                Customize your preferred crops, farming style, locations, and
                budget for tailored recommendations.
              </p>
            </div>

            <form onSubmit={handleSavePreferences} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-2">
                  Preferred Crop Categories
                </label>
                <div className="flex flex-wrap gap-2">
                  {CROP_CATEGORY_OPTIONS.map((cat) => {
                    const active = preferredCategories.includes(cat);
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => toggleCategory(cat)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                          active
                            ? "bg-[#1B4332] text-white border-[#1B4332]"
                            : "bg-[#FAF8F2] text-[#1F2937] border-[#D8D0C0] hover:border-[#1B4332]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Preferred Farming Type
                  </label>
                  <select
                    value={preferredFarmingType}
                    onChange={(e) =>
                      setPreferredFarmingType(
                        e.target.value as "All" | "Organic" | "Conventional"
                      )
                    }
                    className="w-full h-10 rounded-lg border border-[#D8D0C0] bg-white px-3 text-sm text-[#1F2937]"
                  >
                    <option value="All">All Farming Types</option>
                    <option value="Organic">Organic Only</option>
                    <option value="Conventional">Conventional</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Preferred Locations
                  </label>
                  <Input
                    value={preferredLocationsText}
                    onChange={(e) => setPreferredLocationsText(e.target.value)}
                    placeholder="e.g. Karnataka, Kerala"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Min Price (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    placeholder="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                    Max Price (₹)
                  </label>
                  <Input
                    type="number"
                    min={0}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    placeholder="5000"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#1F2937] mb-1.5">
                  Bulk Purchasing Requirements
                </label>
                <Input
                  value={bulkRequirements}
                  onChange={(e) => setBulkRequirements(e.target.value)}
                  placeholder="e.g. Monthly 50kg organic spices & cold-pressed oils"
                />
              </div>

              <div className="flex justify-end">
                <Button type="submit" disabled={savingPrefs}>
                  {savingPrefs ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Preferences
                    </>
                  )}
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}

export default function BuyerDashboardPage() {
  return (
    <ProtectedRoute allowedRoles={["tourist"]}>
      <BuyerDashboardContent />
    </ProtectedRoute>
  );
}
