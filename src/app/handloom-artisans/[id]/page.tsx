"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Palette,
  Users,
  Sparkles,
  ShieldCheck,
  Send,
  ShoppingBasket,
  AlertCircle,
} from "lucide-react";
import {
  artisanBusinessApi,
  ArtisanBusinessRecord,
} from "@/lib/api/artisanBusinessApi";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { formatCurrency } from "@/lib/utils";

function ArtisanDetailContent() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const { user } = useAuth();
  const { toast } = useToast();

  const [business, setBusiness] = useState<ArtisanBusinessRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    artisanBusinessApi
      .getById(id)
      .then((res) => {
        if (active) setBusiness(res.business);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof ApiClientError
            ? err.message
            : "Artisan business not found."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleContact = async (e: React.FormEvent) => {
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
        description: "Please enter at least 5 characters.",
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
        title: "Failed to Send",
        description:
          err instanceof ApiClientError ? err.message : "Could not send inquiry.",
        variant: "error",
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-6xl space-y-8">
      <Button asChild variant="outline" size="sm">
        <Link href="/handloom-artisans">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Artisan &amp; Crafts</span>
        </Link>
      </Button>

      {loading ? (
        <DashboardSkeleton />
      ) : error || !business ? (
        <EmptyState
          icon={AlertCircle}
          title="Artisan Studio Unavailable"
          description={error || "This artisan business could not be found."}
          actionLabel="Explore Artisan & Crafts"
          actionHref="/handloom-artisans"
        />
      ) : (
        <div className="space-y-8">
          {/* Hero Header */}
          <div className="rounded-[2rem] bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-6 relative min-h-[280px] sm:min-h-[360px] bg-[#F8F5EC]">
              {business.productImages?.[0] || business.workshopImages?.[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={
                    business.productImages?.[0] || business.workshopImages?.[0]
                  }
                  alt={business.businessName}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                  <Palette className="h-16 w-16" />
                </div>
              )}
            </div>

            <div className="lg:col-span-6 p-7 sm:p-10 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                  <ShieldCheck className="h-3.5 w-3.5 mr-1" />
                  Verified Handloom Studio
                </Badge>
                {business.traditionalHandloomAvailable && (
                  <Badge variant="cream">Traditional Handloom</Badge>
                )}
                {business.customOrdersAvailable && (
                  <Badge variant="cream">Custom Orders</Badge>
                )}
              </div>

              <div className="flex items-center gap-3">
                {business.businessLogo && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={business.businessLogo}
                    alt="Logo"
                    className="h-12 w-12 rounded-2xl object-cover border border-[#1B4332]/15"
                  />
                )}
                <div>
                  <h1 className="font-serif text-3xl font-bold text-[#1B4332]">
                    {business.businessName}
                  </h1>
                  <p className="text-sm text-[#A47148] font-medium">
                    Master Artisan: {business.ownerName} · Est.{" "}
                    {business.establishmentYear}
                  </p>
                </div>
              </div>

              <p className="text-sm text-[#1F2937]/75 flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-[#52B788]" />
                <span>
                  {business.location.address}, {business.location.villageOrCity},{" "}
                  {business.location.district}, {business.location.state} -{" "}
                  {business.location.pincode}
                </span>
              </p>

              <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                {business.businessDescription}
              </p>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F8F5EC] p-4 text-xs">
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Price Range
                  </span>
                  <span className="text-base font-bold text-[#1B4332]">
                    {formatCurrency(business.minPrice)} –{" "}
                    {formatCurrency(business.maxPrice)}
                  </span>
                </div>
                <div>
                  <span className="text-[#A47148] font-semibold block">
                    Artisans & Experience
                  </span>
                  <span className="font-bold text-[#1B4332] flex items-center gap-1 mt-0.5">
                    <Users className="h-3.5 w-3.5 text-[#52B788]" />
                    {business.numberOfArtisans} Artisans ·{" "}
                    {business.yearsOfExperience} yrs
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {business.productCategories.map((cat) => (
                  <Badge key={cat} variant="cream">
                    {cat}
                  </Badge>
                ))}
              </div>

              <Button asChild variant="outline" size="sm">
                <Link href="/products">
                  <ShoppingBasket className="h-4 w-4 mr-2" />
                  Browse Marketplace Products
                </Link>
              </Button>
            </div>
          </div>

          {/* Workshop & Manufacturing Process */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                Traditional Weaving Workshop
              </h2>
              <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                {business.workshopDescription}
              </p>
              <div className="pt-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                  Materials Used
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {business.materialsUsed.map((mat) => (
                    <Badge key={mat} variant="cream">
                      {mat}
                    </Badge>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3">
              <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                Manufacturing Process
              </h2>
              <p className="text-sm text-[#1F2937]/80 leading-relaxed">
                {business.manufacturingProcess}
              </p>
              <p className="text-xs text-[#1B4332] font-semibold flex items-center gap-1.5 pt-2">
                <Sparkles className="h-4 w-4 text-[#52B788]" />
                Monthly Weaving Capacity: {business.monthlyCapacity} pieces
              </p>
            </div>
          </div>

          {/* Galleries */}
          {(business.productImages?.length > 0 ||
            business.workshopImages?.length > 0) && (
            <div className="space-y-6">
              {business.productImages?.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    Handloom & Saree Showcase
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {business.productImages.map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={img}
                        alt={`${business.businessName} product ${i + 1}`}
                        className="h-48 w-full rounded-2xl object-cover border border-[#1B4332]/10"
                      />
                    ))}
                  </div>
                </div>
              )}

              {business.workshopImages?.length > 0 && (
                <div className="space-y-3">
                  <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
                    Workshop & Loom Experiences
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                    {business.workshopImages.map((img, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={img}
                        alt={`${business.businessName} workshop ${i + 1}`}
                        className="h-48 w-full rounded-2xl object-cover border border-[#1B4332]/10"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Contact Artisan */}
          <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-[#1B4332]">
              Contact Artisan / Request Custom Weaving
            </h2>
            <form onSubmit={handleContact} className="space-y-3">
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask about Banarasi saree availability, bridal custom weaving, or visiting the workshop..."
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-4 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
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
  );
}

export default function ArtisanBusinessDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-32 text-center text-sm">Loading studio...</div>
      }
    >
      <ArtisanDetailContent />
    </Suspense>
  );
}
