"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Sprout,
  ShieldCheck,
  User,
  Droplets,
  Maximize2,
  Wheat,
  Calendar,
  Heart,
  Share2,
  MessageSquare,
  ExternalLink,
  Star,
  Leaf,
  Award,
  AlertCircle,
  Loader2,
  Phone,
  Mail,
} from "lucide-react";
import {
  exploreApi,
  ExploreFarmFarmerInfo,
  ExploreFarmItem,
  FarmReviewItem,
} from "@/lib/api/exploreApi";
import { CropListingRecord } from "@/lib/api/farmerApi";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { cn, formatCurrency } from "@/lib/utils";

export function MongoFarmDetailsClient({ farmId }: { farmId: string }) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [farm, setFarm] = useState<ExploreFarmItem | null>(null);
  const [products, setProducts] = useState<CropListingRecord[]>([]);
  const [reviews, setReviews] = useState<FarmReviewItem[]>([]);
  const [reviewSummary, setReviewSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
  });
  const [error, setError] = useState("");

  const [activeImage, setActiveImage] = useState(0);
  const [isFavourited, setIsFavourited] = useState(false);
  const [favLoading, setFavLoading] = useState(false);

  const [selectedProduct, setSelectedProduct] =
    useState<CropListingRecord | null>(null);

  const [contactOpen, setContactOpen] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [sendingContact, setSendingContact] = useState(false);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      exploreApi.getFarmById(farmId),
      exploreApi.getFarmProducts(farmId),
      exploreApi.getFarmReviews(farmId),
    ])
      .then(([farmRes, prodRes, revRes]) => {
        if (!active) return;
        setFarm(farmRes.farm);
        setIsFavourited(Boolean(farmRes.farm.isFavourited));
        setProducts(prodRes.products);
        setReviews(revRes.reviews);
        setReviewSummary(revRes.summary);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Could not load farm details."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [farmId]);

  const handleToggleFavourite = async () => {
    if (!user) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to save farms to your favourites.",
        variant: "info",
      });
      router.push("/login");
      return;
    }

    setFavLoading(true);
    try {
      if (isFavourited) {
        await exploreApi.removeFavourite(farmId);
        setIsFavourited(false);
        toast({ title: "Removed from Favourites", variant: "info" });
      } else {
        await exploreApi.addFavourite(farmId);
        setIsFavourited(true);
        toast({ title: "Added to Favourites!" });
      }
    } catch (err) {
      toast({
        title: "Action Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not update favourite.",
        variant: "error",
      });
    } finally {
      setFavLoading(false);
    }
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: farm?.farmName || "RuralRoots Farm",
          text: `Explore ${farm?.farmName} on RuralRoots`,
          url: shareUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    toast({
      title: "Link Copied",
      description: "Farm profile URL copied to clipboard.",
    });
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (contactMessage.trim().length < 5) {
      toast({
        title: "Message Too Short",
        description: "Please enter at least 5 characters.",
        variant: "error",
      });
      return;
    }

    setSendingContact(true);
    try {
      await exploreApi.contactFarmer(farmId, contactMessage.trim());
      toast({
        title: "Inquiry Sent",
        description: "Your message has been delivered to the farmer.",
      });
      setContactMessage("");
      setContactOpen(false);
    } catch (err) {
      toast({
        title: "Could Not Send Message",
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setSendingContact(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      router.push("/login");
      return;
    }
    if (reviewComment.trim().length < 5) {
      toast({
        title: "Review Too Short",
        description: "Please write at least 5 characters.",
        variant: "error",
      });
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await exploreApi.addFarmReview(farmId, {
        rating: reviewRating,
        comment: reviewComment.trim(),
      });
      const nextReviews = [res.review, ...reviews];
      setReviews(nextReviews);
      const avg = Number(
        (
          nextReviews.reduce((s, r) => s + r.rating, 0) / nextReviews.length
        ).toFixed(1)
      );
      setReviewSummary({ averageRating: avg, totalReviews: nextReviews.length });
      setReviewComment("");
      toast({ title: "Review Published!" });
    } catch (err) {
      toast({
        title: "Could Not Post Review",
        description:
          err instanceof ApiClientError ? err.message : "Please try again.",
        variant: "error",
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl">
        <DashboardSkeleton />
      </div>
    );
  }

  if (error || !farm) {
    return (
      <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-4xl space-y-6">
        <Button asChild variant="outline" size="sm">
          <Link href="/explore-farms">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Explore Farms</span>
          </Link>
        </Button>
        <EmptyState
          icon={AlertCircle}
          title="Farm Profile Unavailable"
          description={error || "This farm could not be found."}
          actionLabel="Explore Approved Farms"
          actionHref="/explore-farms"
        />
      </div>
    );
  }

  const galleryImages =
    farm.farmImages.length > 0 ? farm.farmImages : ["/images/farm-coorg.jpg"];
  const farmerInfo: ExploreFarmFarmerInfo =
    typeof farm.farmerId === "object"
      ? farm.farmerId
      : { _id: "", fullName: farm.farmerName };

  const practices = farm.farmingPractices || {};
  const hasPractices =
    farm.verificationStatus === "Approved" &&
    Boolean(
      practices.organicPractices ||
        practices.fertilizerUsage ||
        practices.harvestingMethods ||
        practices.certifications ||
        practices.sustainabilityPractices ||
        farm.irrigationType
    );

  const mapsQuery = encodeURIComponent(
    `${farm.location.village}, ${farm.location.district}, ${farm.location.state}, India`
  );
  const mapsDirectionsUrl = `https://www.google.com/maps/search/?api=1&query=${mapsQuery}`;

  return (
    <div className="pt-28 pb-24 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-10">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/explore-farms"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B4332] hover:text-[#52B788] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Farms</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleToggleFavourite()}
            disabled={favLoading}
          >
            <Heart
              className={cn(
                "h-4 w-4",
                isFavourited && "fill-[#A47148] text-[#A47148]"
              )}
            />
            <span>{isFavourited ? "Favourited" : "Add to Favourites"}</span>
          </Button>

          <Button type="button" variant="outline" size="sm" onClick={() => void handleShare()}>
            <Share2 className="h-4 w-4" />
            <span>Share</span>
          </Button>

          <Button
            type="button"
            size="sm"
            onClick={() => {
              if (!user) {
                toast({
                  title: "Sign In Required",
                  description: "Please sign in to message the farmer.",
                  variant: "info",
                });
                router.push("/login");
                return;
              }
              setContactOpen(true);
            }}
          >
            <MessageSquare className="h-4 w-4" />
            <span>Contact Farmer</span>
          </Button>
        </div>
      </div>

      {/* 1. Farm Overview & Gallery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl bg-[#D8F3DC]/30 border border-[#1B4332]/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={galleryImages[activeImage] || galleryImages[0]}
              alt={farm.farmName}
              className="h-full w-full object-cover"
            />
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5">
              {galleryImages.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(idx)}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-2xl border-2 transition-all cursor-pointer",
                    idx === activeImage
                      ? "border-[#1B4332] scale-[1.02]"
                      : "border-transparent opacity-70 hover:opacity-100"
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={`${farm.farmName} photo ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-6 rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{farm.verificationStatus} Farm</span>
              </Badge>
              <Badge variant="cream">
                <Sprout className="h-3.5 w-3.5 text-[#52B788]" />
                <span>{farm.farmingType || "Organic"}</span>
              </Badge>
              {reviewSummary.totalReviews > 0 && (
                <Badge variant="cream">
                  <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
                  <span>
                    {reviewSummary.averageRating} ({reviewSummary.totalReviews})
                  </span>
                </Badge>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1B4332]">
              {farm.farmName}
            </h1>

            <p className="text-sm text-[#1F2937]/75 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-[#A47148] shrink-0" />
              <span>
                {farm.location.village}, {farm.location.district},{" "}
                {farm.location.state}
              </span>
            </p>

            {farm.description && (
              <p className="text-sm text-[#1F2937]/80 leading-relaxed pt-1">
                {farm.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Total Farm Area
              </span>
              <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                <Maximize2 className="h-3.5 w-3.5 text-[#52B788]" />
                {farm.landArea} {farm.landAreaUnit}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Registered On
              </span>
              <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                <Calendar className="h-3.5 w-3.5 text-[#52B788]" />
                {new Date(farm.createdAt).toLocaleDateString()}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Soil Type
              </span>
              <span className="font-bold text-[#1B4332] mt-0.5 block">
                {farm.soilType}
              </span>
            </div>

            <div className="rounded-2xl bg-[#F8F5EC] p-3.5">
              <span className="text-[#A47148] font-semibold block">
                Water Sources
              </span>
              <span className="font-bold text-[#1B4332] inline-flex items-center gap-1 mt-0.5">
                <Droplets className="h-3.5 w-3.5 text-[#52B788]" />
                {farm.waterSources.join(", ")}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
              Cultivated Crops
            </p>
            <div className="flex flex-wrap gap-1.5">
              {farm.cultivatedCrops.map((c) => (
                <Badge key={c} variant="cream">
                  {c}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Farmer Information & Interactive Location */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Farmer Card */}
        <section className="lg:col-span-5 rounded-3xl bg-white p-6 sm:p-7 border border-[#1B4332]/10 shadow-sm space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Farmer Information
            </h2>
            {farmerInfo.isVerified && (
              <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                <ShieldCheck className="h-3.5 w-3.5" />
                Verified Farmer
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#D8F3DC] flex items-center justify-center text-[#1B4332]">
              {farmerInfo.profileImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={farmerInfo.profileImage}
                  alt={farmerInfo.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <User className="h-7 w-7" />
              )}
            </div>
            <div>
              <p className="font-sans text-lg font-bold text-[#1B4332]">
                {farmerInfo.fullName}
              </p>
              <p className="text-xs text-[#1F2937]/70">
                {farmerInfo.village || farm.location.village},{" "}
                {farmerInfo.district || farm.location.district},{" "}
                {farmerInfo.state || farm.location.state}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-2 text-xs">
            <p className="font-semibold uppercase tracking-wider text-[#A47148]">
              Contact Permissions
            </p>
            {user ? (
              <div className="space-y-1.5 text-[#1B4332]">
                {farmerInfo.mobileNumber && (
                  <p className="flex items-center gap-2 font-medium">
                    <Phone className="h-3.5 w-3.5 text-[#52B788]" />
                    <span>{farmerInfo.mobileNumber}</span>
                  </p>
                )}
                {farmerInfo.email && (
                  <p className="flex items-center gap-2 font-medium">
                    <Mail className="h-3.5 w-3.5 text-[#52B788]" />
                    <span>{farmerInfo.email}</span>
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[#1F2937]/75">
                <Link
                  href="/login"
                  className="font-semibold text-[#1B4332] underline"
                >
                  Sign in
                </Link>{" "}
                to view authorized farmer contact details or send a message.
              </p>
            )}
          </div>
        </section>

        {/* Farm Location & Directions */}
        <section className="lg:col-span-7 rounded-3xl bg-white p-6 sm:p-7 border border-[#1B4332]/10 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                Farm Location
              </h2>
              <p className="text-xs text-[#1F2937]/70 mt-0.5">
                {farm.location.address}, {farm.location.village},{" "}
                {farm.location.district}, {farm.location.state}
              </p>
            </div>
            <Button asChild size="sm" variant="outline">
              <a href={mapsDirectionsUrl} target="_blank" rel="noreferrer">
                <span>Get Directions</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </Button>
          </div>

          <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-[#1B4332]/10 bg-[#EBF4EC]">
            <iframe
              title={`Map of ${farm.farmName}`}
              src={`https://maps.google.com/maps?q=${mapsQuery}&output=embed`}
              className="h-full w-full border-0"
              loading="lazy"
            />
          </div>
        </section>
      </div>

      {/* 3. Farming Practices (Verified Only) */}
      {hasPractices && (
        <section className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-5">
          <div className="flex items-center gap-2.5">
            <Leaf className="h-5 w-5 text-[#52B788]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Verified Farming Practices
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
            {practices.organicPractices && (
              <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Organic Practices
                </p>
                <p className="text-[#1F2937]/85">{practices.organicPractices}</p>
              </div>
            )}
            {practices.fertilizerUsage && (
              <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Fertilizer Usage
                </p>
                <p className="text-[#1F2937]/85">{practices.fertilizerUsage}</p>
              </div>
            )}
            <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                Irrigation Method
              </p>
              <p className="text-[#1F2937]/85">{farm.irrigationType}</p>
            </div>
            {practices.harvestingMethods && (
              <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Harvesting Methods
                </p>
                <p className="text-[#1F2937]/85">
                  {practices.harvestingMethods}
                </p>
              </div>
            )}
            {practices.certifications && (
              <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] flex items-center gap-1">
                  <Award className="h-3.5 w-3.5" />
                  <span>Certifications</span>
                </p>
                <p className="text-[#1F2937]/85">{practices.certifications}</p>
              </div>
            )}
            {practices.sustainabilityPractices && (
              <div className="rounded-2xl bg-[#F8F5EC] p-4 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                  Sustainability Practices
                </p>
                <p className="text-[#1F2937]/85">
                  {practices.sustainabilityPractices}
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Available Crops and Produce */}
      <section className="space-y-5">
        <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1B4332]">
          Available Crops & Produce ({products.length})
        </h2>

        {products.length === 0 ? (
          <EmptyState
            icon={Wheat}
            title="No produce currently listed"
            description="This farm has no approved crop listings available right now."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((crop) => {
              const availableNow =
                crop.quantity > 0 &&
                new Date(crop.availabilityDate) <= new Date();
              return (
                <article
                  key={crop._id}
                  className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="relative h-44 w-full bg-[#D8F3DC]/30">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={crop.images[0] || "/images/exp-organic-farming.jpg"}
                        alt={crop.cropName}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute top-3 left-3 flex gap-1.5">
                        <Badge className="bg-white/95 text-[#1B4332]">
                          {crop.category}
                        </Badge>
                        <Badge
                          className={
                            availableNow
                              ? "bg-[#D8F3DC] text-[#1B4332]"
                              : "bg-amber-100 text-amber-800"
                          }
                        >
                          {availableNow ? "Available Now" : "Upcoming"}
                        </Badge>
                      </div>
                    </div>

                    <div className="p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-sans text-lg font-semibold text-[#1B4332]">
                          {crop.cropName}
                        </h3>
                        <Badge variant="cream">{crop.quality}</Badge>
                      </div>

                      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#F8F5EC] p-3 text-xs">
                        <div>
                          <span className="text-[#A47148] font-semibold block">
                            Quantity
                          </span>
                          <span className="font-bold text-[#1B4332]">
                            {crop.quantity} {crop.quantityUnit}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#A47148] font-semibold block">
                            Price
                          </span>
                          <span className="font-bold text-[#1B4332]">
                            {formatCurrency(crop.expectedPrice)}{" "}
                            {crop.priceUnit}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-[#1F2937]/65">
                        Harvest: {new Date(crop.harvestDate).toLocaleDateString()} ·
                        Available:{" "}
                        {new Date(crop.availabilityDate).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full"
                      onClick={() => setSelectedProduct(crop)}
                    >
                      View Product Details
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. Farm Reviews */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
            Buyer Reviews ({reviewSummary.totalReviews})
          </h2>
          {reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews yet"
              description="Be the first buyer to share feedback on this farm's produce and hospitality."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-sm text-[#1B4332]">
                      {rev.reviewerName}
                    </p>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1B4332]">
                      <Star className="h-3.5 w-3.5 fill-[#A47148] text-[#A47148]" />
                      {rev.rating}.0
                    </span>
                  </div>
                  <p className="text-sm text-[#1F2937]/80">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleReviewSubmit}
          className="lg:col-span-5 rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-4"
        >
          <h3 className="font-sans text-lg font-bold text-[#1B4332]">
            Leave a Review
          </h3>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
              Rating
            </label>
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="h-10 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-sm"
            >
              {[5, 4, 3, 2, 1].map((r) => (
                <option key={r} value={r}>
                  {r} Stars
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
              Your Review
            </label>
            <textarea
              rows={3}
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Share your experience with this farm's produce..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3 text-sm"
            />
          </div>
          <Button type="submit" disabled={submittingReview} className="w-full">
            {submittingReview ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Submit Review"
            )}
          </Button>
        </form>
      </section>

      {/* Product Details Modal */}
      <Dialog
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => !open && setSelectedProduct(null)}
      >
        <DialogContent className="max-w-lg rounded-3xl p-6">
          {selectedProduct && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="cream">{selectedProduct.category}</Badge>
                  <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                    {selectedProduct.quality}
                  </Badge>
                </div>
                <DialogTitle className="font-serif text-2xl font-bold text-[#1B4332]">
                  {selectedProduct.cropName}
                </DialogTitle>
                <DialogDescription className="text-sm text-[#1F2937]/75">
                  {selectedProduct.description}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F5EC] p-4 text-xs">
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Available Quantity
                  </span>
                  <span className="font-bold text-[#1B4332]">
                    {selectedProduct.quantity} {selectedProduct.quantityUnit}
                  </span>
                </div>
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Expected Price
                  </span>
                  <span className="font-bold text-[#1B4332]">
                    {formatCurrency(selectedProduct.expectedPrice)}{" "}
                    {selectedProduct.priceUnit}
                  </span>
                </div>
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Harvest Date
                  </span>
                  <span className="font-bold text-[#1B4332]">
                    {new Date(selectedProduct.harvestDate).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Availability Date
                  </span>
                  <span className="font-bold text-[#1B4332]">
                    {new Date(
                      selectedProduct.availabilityDate
                    ).toLocaleDateString()}
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedProduct(null)}
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setSelectedProduct(null);
                    setContactOpen(true);
                  }}
                >
                  Inquire About This Crop
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Contact Farmer Modal */}
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <DialogTitle className="font-serif text-xl font-bold text-[#1B4332]">
              Contact {farmerInfo.fullName}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#1F2937]/70">
              Send a direct inquiry regarding produce availability, bulk orders,
              or farm visits.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleContactSubmit} className="space-y-4 pt-2">
            <textarea
              rows={4}
              required
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              placeholder="Write your inquiry..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm"
            />
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setContactOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={sendingContact}>
                {sendingContact ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Send Inquiry"
                )}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
