"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  Sparkles,
  AlertCircle,
  Users,
  Calendar,
  Send,
} from "lucide-react";
import {
  MarketplaceListingRecord,
  unifiedApi,
} from "@/lib/api/unifiedApi";
import { artisanBusinessApi } from "@/lib/api/artisanBusinessApi";
import { FarmBookingSection } from "@/components/booking/FarmBookingSection";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { formatCurrency } from "@/lib/utils";

function DynamicListingContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { user } = useAuth();
  const { toast } = useToast();

  const [listing, setListing] = useState<MarketplaceListingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    unifiedApi
      .getMarketplaceListingById(id)
      .then((res) => {
        if (active) setListing(res.listing);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Experience details unavailable."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleArtisanInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast({
        title: "Sign In Required",
        description: "Please sign in to contact this artisan studio.",
        variant: "error",
      });
      return;
    }
    if (message.trim().length < 5) {
      toast({
        title: "Message Too Short",
        description: "Enter at least 5 characters.",
        variant: "error",
      });
      return;
    }
    setSending(true);
    try {
      const res = await artisanBusinessApi.contact(id, message.trim());
      toast({ title: "Inquiry Sent", description: res.message });
      setMessage("");
    } catch (err) {
      toast({
        title: "Failed",
        description:
          err instanceof ApiClientError ? err.message : "Could not send.",
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  };

  const d = (listing?.details || {}) as Record<string, unknown>;

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl space-y-8">
      <Button asChild variant="outline" size="sm">
        <Link href="/explore">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore Rural Experiences</span>
        </Link>
      </Button>

      {loading ? (
        <DashboardSkeleton />
      ) : error || !listing ? (
        <EmptyState
          icon={AlertCircle}
          title="Experience Unavailable"
          description={error || "This listing could not be found."}
          actionLabel="Explore Rural Experiences"
          actionHref="/explore"
        />
      ) : (
        <div className="space-y-8">
          {/* Header Card */}
          <div className="rounded-[2rem] bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] bg-[#F8F5EC]">
              {listing.coverImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={listing.coverImage}
                  alt={listing.businessName}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                  <Sparkles className="h-16 w-16" />
                </div>
              )}
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 space-y-4">
              <div className="flex flex-wrap gap-2">
                <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                  <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                  Verified {listing.businessType}
                </Badge>
              </div>

              <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
                {listing.businessName}
              </h1>

              <p className="text-sm text-[#1F2937]/75 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#52B788]" />
                <span>
                  {listing.location.villageOrCity}, {listing.location.district},{" "}
                  {listing.location.state}
                </span>
              </p>

              <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                {listing.shortDescription}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {listing.experiences.map((exp) => (
                  <Badge key={exp} variant="cream">
                    {exp}
                  </Badge>
                ))}
              </div>

              {listing.entityType === "Farm" && (
                <div className="pt-2">
                  <Button asChild size="lg">
                    <a href="#book-farm-visit">
                      <Calendar className="h-4 w-4 mr-2" />
                      Book Visit / Stay
                    </a>
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Dynamic Category-Specific Details */}
          {listing.entityType === "Farm" ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    {listing.businessType} Details
                  </h2>
                  <div className="grid grid-cols-2 gap-3 text-xs rounded-2xl bg-[#F8F5EC] p-4">
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Area
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {String(d.landArea || "")} {String(d.landAreaUnit || "")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Farming Type
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {String(d.farmingType || "Organic")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Primary Setup
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {String(d.soilType || "")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        System
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {String(d.irrigationType || "")}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    Produce &amp; Sources
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(d.cultivatedCrops) &&
                      d.cultivatedCrops.map((crop: string) => (
                        <Badge key={crop} variant="cream">
                          {crop}
                        </Badge>
                      ))}
                  </div>
                  <p className="text-xs text-[#1F2937]/75 pt-2">
                    <span className="font-semibold text-[#1B4332]">
                      Sources:
                    </span>{" "}
                    {Array.isArray(d.waterSources)
                      ? d.waterSources.join(", ")
                      : ""}
                  </p>
                </div>
              </div>

              <FarmBookingSection
                farmId={listing._id}
                farmName={listing.businessName}
              />
            </>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    Artisan Craft &amp; Products
                  </h2>
                  <div className="flex flex-wrap gap-1.5">
                    {Array.isArray(d.productCategories) &&
                      d.productCategories.map((cat: string) => (
                        <Badge key={cat} variant="cream">
                          {cat}
                        </Badge>
                      ))}
                  </div>
                  {Array.isArray(d.products) && d.products.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                        Featured Products
                      </p>
                      <div className="space-y-1.5">
                        {(
                          d.products as {
                            name: string;
                            description?: string;
                            manufacturingMethod?: string;
                          }[]
                        ).map((prod, idx) => (
                          <div
                            key={idx}
                            className="rounded-xl bg-[#FAF8F2] p-2.5 text-xs"
                          >
                            <span className="font-bold text-[#1B4332]">
                              {prod.name}
                            </span>
                            {prod.manufacturingMethod && (
                              <span className="text-[#A47148] ml-2">
                                ({prod.manufacturingMethod})
                              </span>
                            )}
                            {prod.description && (
                              <p className="text-[#1F2937]/75 mt-0.5">
                                {prod.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F5EC] p-4 text-xs">
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Price Range
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {formatCurrency(Number(d.minPrice || 0))} –{" "}
                        {formatCurrency(Number(d.maxPrice || 0))}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#A47148] font-semibold block">
                        Artisans &amp; Capacity
                      </span>
                      <span className="font-bold text-[#1B4332] flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-[#52B788]" />
                        {String(d.numberOfArtisans || 0)} artisans ·{" "}
                        {String(d.monthlyCapacity || 0)}{" "}
                        {String(d.productionUnit || "Pieces")}/mo
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[#1F2937]/75">
                    <span className="font-semibold text-[#1B4332]">
                      Materials Used:
                    </span>{" "}
                    {Array.isArray(d.materialsUsed)
                      ? d.materialsUsed.join(", ")
                      : ""}
                  </p>
                </div>

                <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    {d.workshopName
                      ? String(d.workshopName)
                      : "Workshop & Craft Process"}
                  </h2>
                  <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                    {String(d.workshopDescription || "")}
                  </p>
                  <p className="text-xs text-[#1F2937]/75 leading-relaxed">
                    <span className="font-semibold text-[#1B4332]">
                      Process:
                    </span>{" "}
                    {String(d.manufacturingProcess || "")}
                  </p>
                  {Array.isArray(d.traditionalToolsUsed) &&
                    d.traditionalToolsUsed.length > 0 && (
                      <p className="text-xs text-[#1F2937]/75">
                        <span className="font-semibold text-[#1B4332]">
                          Traditional Tools:
                        </span>{" "}
                        {d.traditionalToolsUsed.join(", ")}
                      </p>
                    )}
                </div>
              </div>

              {listing.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {listing.images.map((img, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={i}
                      src={img}
                      alt={`${listing.businessName} ${i + 1}`}
                      className="h-44 w-full rounded-2xl object-cover border border-[#1B4332]/10"
                    />
                  ))}
                </div>
              )}

              <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
                <h2 className="font-serif text-xl font-semibold text-[#1B4332]">
                  Contact Artisan / Custom Order Inquiry
                </h2>
                <form onSubmit={handleArtisanInquiry} className="space-y-3">
                  <textarea
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about sarees, custom weaving, or visiting the workshop..."
                    className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3 text-sm"
                  />
                  <Button type="submit" disabled={sending}>
                    <Send className="h-4 w-4 mr-2" />
                    <span>{sending ? "Sending..." : "Send Inquiry"}</span>
                  </Button>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function DynamicMarketplaceListingPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-32 text-center text-sm">Loading details...</div>
      }
    >
      <DynamicListingContent />
    </Suspense>
  );
}
