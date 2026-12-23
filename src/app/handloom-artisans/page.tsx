"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Palette,
  Search,
  MapPin,
  Users,
  Sparkles,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  ARTISAN_PRODUCT_CATEGORY_OPTIONS,
  artisanBusinessApi,
  ArtisanBusinessRecord,
} from "@/lib/api/artisanBusinessApi";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

export default function HandloomArtisansMarketplacePage() {
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [stateFilter, setStateFilter] = useState("all");
  const [customOrders, setCustomOrders] = useState("all");

  const [businesses, setBusinesses] = useState<ArtisanBusinessRecord[]>([]);
  const [states, setStates] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    artisanBusinessApi
      .getPublic({
        search: search || undefined,
        category,
        state: stateFilter,
        customOrders,
        limit: 24,
      })
      .then((res) => {
        if (!active) return;
        setBusinesses(res.businesses || []);
        setStates(res.filters?.states || []);
      })
      .catch(() => {
        if (active) setBusinesses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, stateFilter, customOrders]);

  const resetFilters = () => {
    setSearchInput("");
    setSearch("");
    setCategory("all");
    setStateFilter("all");
    setCustomOrders("all");
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-8">
      <div className="max-w-3xl space-y-3">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Artisan &amp; Crafts
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Verified Artisans, Craft Studios &amp; Heritage Makers
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          Explore traditional craft workshops, browse pottery, woodcraft,
          metalwork, jewellery, and handloom textiles, and connect directly with
          master artisans.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="rounded-3xl bg-white p-5 border border-[#1B4332]/10 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Banarasi saree, Varanasi..."
              className="pl-10"
            />
          </div>

          <select
            value={category}
            onChange={(e) => {
              setLoading(true);
              setCategory(e.target.value);
            }}
            className="h-11 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
          >
            <option value="all">All Craft Categories</option>
            {ARTISAN_PRODUCT_CATEGORY_OPTIONS.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={stateFilter}
            onChange={(e) => {
              setLoading(true);
              setStateFilter(e.target.value);
            }}
            className="h-11 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
          >
            <option value="all">All States</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={customOrders}
              onChange={(e) => {
                setLoading(true);
                setCustomOrders(e.target.value);
              }}
              className="h-11 flex-1 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              <option value="all">All Order Types</option>
              <option value="true">Custom Orders Available</option>
            </select>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={resetFilters}
              title="Reset filters"
              className="h-11 px-3"
            >
              <RotateCcw className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-96 rounded-3xl" />
          ))}
        </div>
      ) : businesses.length === 0 ? (
        <EmptyState
          icon={Palette}
          title="No verified artisan businesses found"
          description="Try selecting a different handloom category or clearing your search filters."
          actionLabel="Reset Filters"
          onAction={resetFilters}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {businesses.map((biz) => {
            const cover =
              biz.productImages?.[0] ||
              biz.workshopImages?.[0] ||
              biz.businessLogo;

            return (
              <article
                key={biz._id}
                className="rounded-3xl bg-white border border-[#1B4332]/10 overflow-hidden shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-52 bg-[#F8F5EC]">
                    {cover ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover}
                        alt={biz.businessName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[#1B4332]/30">
                        <Palette className="h-12 w-12" />
                      </div>
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <Badge className="bg-[#D8F3DC] text-[#1B4332]">
                        Verified Artisan
                      </Badge>
                      {biz.traditionalHandloomAvailable && (
                        <Badge variant="cream">Handloom Workshop</Badge>
                      )}
                    </div>
                  </div>

                  <div className="p-6 space-y-3">
                    <div>
                      <h2 className="font-sans text-xl font-bold text-[#1B4332]">
                        {biz.businessName}
                      </h2>
                      <p className="text-xs text-[#A47148] font-medium">
                        By {biz.ownerName} · Est. {biz.establishmentYear}
                      </p>
                    </div>

                    <p className="text-xs text-[#1F2937]/70 flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#52B788] shrink-0" />
                      <span>
                        {biz.location.villageOrCity}, {biz.location.district},{" "}
                        {biz.location.state}
                      </span>
                    </p>

                    <p className="text-sm text-[#1F2937]/75 line-clamp-2">
                      {biz.businessDescription}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {biz.productCategories.slice(0, 3).map((cat) => (
                        <Badge key={cat} variant="cream">
                          {cat}
                        </Badge>
                      ))}
                    </div>

                    <div className="rounded-2xl bg-[#F8F5EC] p-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1 text-[#1B4332] font-semibold">
                        <Users className="h-3.5 w-3.5 text-[#52B788]" />
                        {biz.numberOfArtisans} Artisans
                      </span>
                      <span className="font-bold text-[#1B4332]">
                        {formatCurrency(biz.minPrice)} –{" "}
                        {formatCurrency(biz.maxPrice)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-6 pb-6">
                  <Button asChild className="w-full">
                    <Link href={`/handloom-artisans/${biz._id}`}>
                      <Sparkles className="h-4 w-4 mr-2" />
                      <span>Explore Studio & Sarees</span>
                      <ArrowRight className="h-4 w-4 ml-auto" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
