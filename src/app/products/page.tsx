"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBasket,
  MapPin,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import {
  productApi,
  ProductQueryParams,
  ProductRecord,
} from "@/lib/api/productApi";
import { EmptyState } from "@/components/common/EmptyState";
import { Skeleton } from "@/components/common/SkeletonCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/lib/utils";

export default function ProductsMarketplacePage() {
  const [filters, setFilters] = useState<ProductQueryParams>({
    search: "",
    category: "all",
    organicStatus: "all",
    qualityGrade: "all",
    availabilityStatus: "all",
    location: "",
    minPrice: "",
    maxPrice: "",
    minQuantity: "",
    sort: "recent",
    page: 1,
    limit: 12,
  });

  const [searchInput, setSearchInput] = useState("");
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 12,
    totalPages: 1,
    hasNextPage: false,
    hasPrevPage: false,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if ((prev.search || "") === searchInput.trim()) return prev;
        return { ...prev, search: searchInput.trim(), page: 1 };
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    productApi
      .getProducts(filters)
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setPagination(res.pagination);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters]);

  const update = (patch: Partial<ProductQueryParams>) => {
    setLoading(true);
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const resetAll = () => {
    setSearchInput("");
    setLoading(true);
    setFilters({
      search: "",
      category: "all",
      organicStatus: "all",
      qualityGrade: "all",
      availabilityStatus: "all",
      location: "",
      minPrice: "",
      maxPrice: "",
      minQuantity: "",
      sort: "recent",
      page: 1,
      limit: 12,
    });
  };

  return (
    <div className="pt-28 pb-20 px-4 sm:px-6 lg:px-8 mx-auto max-w-7xl space-y-8">
      <div className="space-y-3 max-w-2xl">
        <span className="inline-flex items-center rounded-full bg-[#D8F3DC] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#1B4332]">
          Fresh From Registered Farms
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-[48px] font-bold tracking-[-0.02em] leading-[1.15] text-[#1B4332]">
          Agricultural Produce Marketplace
        </h1>
        <p className="text-base text-[#1F2937]/75 leading-relaxed">
          Browse verified grains, spices, fruits, and vegetables directly from
          Indian farming families.
        </p>
      </div>

      {/* Search & Filter Bar */}
      <div className="rounded-3xl bg-white p-4 sm:p-5 border border-[#1B4332]/10 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#1B4332]/50" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search products, crops, or farms..."
              className="pl-11 h-11 rounded-2xl bg-[#F8F5EC]/70"
            />
          </div>

          <Input
            value={filters.location || ""}
            onChange={(e) => update({ location: e.target.value, page: 1 })}
            placeholder="Location (State / District)"
            className="md:w-52 h-11 rounded-2xl bg-[#F8F5EC]/70"
          />

          <select
            value={filters.sort || "recent"}
            onChange={(e) =>
              update({
                sort: e.target.value as ProductQueryParams["sort"],
                page: 1,
              })
            }
            className="h-11 rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-xs font-semibold text-[#1B4332]"
          >
            <option value="recent">Sort: Recently Added</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="quantity_desc">Most Available</option>
          </select>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5">
          <select
            value={filters.category || "all"}
            onChange={(e) => update({ category: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium"
          >
            <option value="all">All Categories</option>
            <option value="Spices & Plantation">Spices & Plantation</option>
            <option value="Grains & Millets">Grains & Millets</option>
            <option value="Vegetables">Vegetables</option>
            <option value="Fruits">Fruits</option>
            <option value="Pulses">Pulses</option>
          </select>

          <select
            value={filters.organicStatus || "all"}
            onChange={(e) =>
              update({ organicStatus: e.target.value, page: 1 })
            }
            className="h-10 rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium"
          >
            <option value="all">All Farming</option>
            <option value="Organic">Organic</option>
            <option value="Conventional">Conventional</option>
          </select>

          <select
            value={filters.qualityGrade || "all"}
            onChange={(e) => update({ qualityGrade: e.target.value, page: 1 })}
            className="h-10 rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium"
          >
            <option value="all">All Grades</option>
            <option value="Grade A">Grade A</option>
            <option value="Grade B">Grade B</option>
            <option value="Grade C">Grade C</option>
            <option value="Export Quality">Export Quality</option>
          </select>

          <select
            value={filters.availabilityStatus || "all"}
            onChange={(e) =>
              update({ availabilityStatus: e.target.value, page: 1 })
            }
            className="h-10 rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-medium"
          >
            <option value="all">All Availability</option>
            <option value="Available">Available</option>
            <option value="Limited Stock">Limited Stock</option>
            <option value="Upcoming Harvest">Upcoming Harvest</option>
            <option value="Out of Stock">Out of Stock</option>
          </select>

          <Input
            type="number"
            min={0}
            value={filters.minPrice || ""}
            onChange={(e) => update({ minPrice: e.target.value, page: 1 })}
            placeholder="Min ₹"
            className="h-10 rounded-xl text-xs"
          />

          <Input
            type="number"
            min={0}
            value={filters.maxPrice || ""}
            onChange={(e) => update({ maxPrice: e.target.value, page: 1 })}
            placeholder="Max ₹"
            className="h-10 rounded-xl text-xs"
          />

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={resetAll}
            className="h-10 rounded-xl"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset</span>
          </Button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-3xl bg-white p-4 border border-[#1B4332]/10 space-y-4"
            >
              <Skeleton className="h-44 w-full rounded-2xl" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title="No matching produce found"
          description="Try clearing some filters or searching for another crop."
          actionLabel="Reset Filters"
          onAction={resetAll}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((product) => {
            const farm =
              typeof product.farmId === "object" ? product.farmId : null;
            return (
              <article
                key={product._id}
                className="group overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-48 w-full bg-[#D8F3DC]/30 overflow-hidden">
                    <Link
                      href={`/products/${product._id}`}
                      className="relative block h-full w-full"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          product.images[0] || "/images/exp-organic-farming.jpg"
                        }
                        alt={product.productName}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </Link>
                    <div className="absolute top-3 left-3 flex gap-1.5 pointer-events-none">
                      <Badge className="bg-white/95 text-[#1B4332]">
                        {product.organicStatus}
                      </Badge>
                      <Badge
                        className={
                          product.availabilityStatus === "Available"
                            ? "bg-[#D8F3DC] text-[#1B4332]"
                            : product.availabilityStatus === "Out of Stock"
                              ? "bg-red-100 text-red-700"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {product.availabilityStatus}
                      </Badge>
                    </div>
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <Badge variant="cream">{product.category}</Badge>
                      <span className="font-semibold text-[#1B4332]">
                        {product.qualityGrade}
                      </span>
                    </div>

                    <Link href={`/products/${product._id}`} className="block">
                      <h2 className="font-sans text-[20px] font-semibold text-[#1B4332] group-hover:text-[#52B788] transition-colors line-clamp-1">
                        {product.productName}
                      </h2>
                    </Link>

                    {farm?.location && (
                      <p className="text-xs text-[#1F2937]/70 flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#A47148]" />
                        <span>
                          {farm.farmName} · {farm.location.district},{" "}
                          {farm.location.state}
                        </span>
                      </p>
                    )}

                    <p className="text-sm text-[#1F2937]/75 line-clamp-2">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 py-4 border-t border-[#1B4332]/10 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-lg text-[#1B4332]">
                      {formatCurrency(product.price)}
                      <span className="text-xs font-normal text-[#1F2937]/65">
                        {" "}
                        / {product.unit}
                      </span>
                    </p>
                    <p className="text-[11px] text-[#A47148] font-medium">
                      {product.quantity} {product.unit} available
                    </p>
                  </div>

                  <Button asChild size="sm">
                    <Link href={`/products/${product._id}`}>
                      <span>View Product</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {!loading && pagination.totalPages > 1 && (
        <div className="pt-2 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.hasPrevPage}
            onClick={() => update({ page: pagination.page - 1 })}
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous</span>
          </Button>
          <span className="text-xs font-semibold text-[#1B4332]">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!pagination.hasNextPage}
            onClick={() => update({ page: pagination.page + 1 })}
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
