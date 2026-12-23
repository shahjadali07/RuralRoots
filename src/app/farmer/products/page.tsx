"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  PackagePlus,
  ShoppingBasket,
  Eye,
  MessageSquare,
  CheckCircle2,
  Pencil,
  Trash2,
  ArrowUpRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ConfirmDeleteDialog } from "@/components/farmer/ConfirmDeleteDialog";
import { StatsCard } from "@/components/common/StatsCard";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  productApi,
  ProductAvailabilityStatus,
  ProductPerformance,
  ProductRecord,
} from "@/lib/api/productApi";
import { formatCurrency } from "@/lib/utils";

function FarmerProductsContent() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [performance, setPerformance] = useState<ProductPerformance>({
    totalProducts: 0,
    availableCount: 0,
    limitedOrOutCount: 0,
    totalViews: 0,
    totalInquiries: 0,
  });
  const [deleteTarget, setDeleteTarget] = useState<ProductRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    productApi
      .getMyProducts()
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setPerformance(res.performance);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Products",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Could not load products.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleAvailabilityChange = async (
    product: ProductRecord,
    availabilityStatus: ProductAvailabilityStatus
  ) => {
    try {
      const res = await productApi.updateAvailability(product._id, {
        availabilityStatus,
      });
      setProducts((prev) =>
        prev.map((p) => (p._id === product._id ? res.product : p))
      );
      toast({
        title: "Availability Updated",
        description: `${product.productName} marked as ${res.product.availabilityStatus}.`,
      });
    } catch (err) {
      toast({
        title: "Update Failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not update availability.",
        variant: "error",
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await productApi.deleteProduct(deleteTarget._id);
      setProducts((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      toast({
        title: "Product Deleted",
        description: `${deleteTarget.productName} was removed.`,
        variant: "info",
      });
      setDeleteTarget(null);
    } catch (err) {
      toast({
        title: "Delete Failed",
        description:
          err instanceof ApiClientError
            ? err.message
            : "Could not delete product.",
        variant: "error",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge="Produce Management"
      headerTitle="My Agricultural Products"
      headerSubtitle="Track product views, buyer inquiries, stock levels, and availability statuses."
      headerActions={
        <Button asChild size="sm">
          <Link href="/farmer/products/add">
            <PackagePlus className="h-4 w-4" />
            <span>Add New Product</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {/* Performance KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatsCard
              label="Total Products"
              value={performance.totalProducts}
              helper={`${performance.limitedOrOutCount} low/out of stock`}
              icon={ShoppingBasket}
              accent="forest"
            />
            <StatsCard
              label="Available Now"
              value={performance.availableCount}
              helper="Active for buyers"
              icon={CheckCircle2}
              accent="sage"
            />
            <StatsCard
              label="Product Views"
              value={performance.totalViews}
              helper="Buyer impressions"
              icon={Eye}
              accent="earth"
            />
            <StatsCard
              label="Buyer Inquiries"
              value={performance.totalInquiries}
              helper="Direct requests"
              icon={MessageSquare}
              accent="cream"
            />
          </div>

          {products.length === 0 ? (
            <EmptyState
              icon={ShoppingBasket}
              title="No products added yet"
              description="Add your farm produce with quantity, pricing, quality grade, and harvest details."
              actionLabel="Add Your First Product"
              actionHref="/farmer/products/add"
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {products.map((product) => {
                const farmName =
                  typeof product.farmId === "object"
                    ? product.farmId.farmName
                    : "Farm";
                return (
                  <article
                    key={product._id}
                    className="overflow-hidden rounded-3xl bg-white border border-[#1B4332]/10 shadow-sm flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative h-44 w-full bg-[#D8F3DC]/30">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={
                            product.images[0] ||
                            "/images/exp-organic-farming.jpg"
                          }
                          alt={product.productName}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute top-3 left-3 flex gap-1.5">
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

                      <div className="p-5 space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h2 className="font-sans text-lg font-bold text-[#1B4332]">
                              {product.productName}
                            </h2>
                            <p className="text-xs text-[#A47148] font-medium">
                              {farmName} · {product.category} ·{" "}
                              {product.qualityGrade}
                            </p>
                          </div>
                          <Link
                            href={`/products/${product._id}`}
                            className="text-xs font-semibold text-[#1B4332] hover:underline inline-flex items-center gap-0.5 shrink-0"
                          >
                            <span>View</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#F8F5EC] p-3 text-xs">
                          <div>
                            <span className="text-[#A47148] font-semibold block">
                              Stock
                            </span>
                            <span className="font-bold text-[#1B4332]">
                              {product.quantity} {product.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#A47148] font-semibold block">
                              Price
                            </span>
                            <span className="font-bold text-[#1B4332]">
                              {formatCurrency(product.price)}/{product.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#A47148] font-semibold block">
                              Views / Req
                            </span>
                            <span className="font-bold text-[#1B4332]">
                              {product.viewsCount} / {product.inquiriesCount}
                            </span>
                          </div>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                            Quick Availability Update
                          </label>
                          <select
                            value={product.availabilityStatus}
                            onChange={(e) =>
                              void handleAvailabilityChange(
                                product,
                                e.target.value as ProductAvailabilityStatus
                              )
                            }
                            className="h-9 w-full rounded-xl border border-[#1B4332]/15 bg-[#F8F5EC] px-3 text-xs font-semibold text-[#1B4332]"
                          >
                            <option value="Available">Available</option>
                            <option value="Limited Stock">Limited Stock</option>
                            <option value="Out of Stock">Out of Stock</option>
                            <option value="Upcoming Harvest">
                              Upcoming Harvest
                            </option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 py-4 border-t border-[#1B4332]/10 flex items-center justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/farmer/products/add?edit=${product._id}`}>
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setDeleteTarget(product)}
                        className="border-red-200 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.productName || "Product"}?`}
        description="This permanently removes the product from your inventory and the public marketplace."
        deleting={deleting}
        onConfirm={() => void handleConfirmDelete()}
      />
    </DashboardShell>
  );
}

export default function FarmerProductsPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <FarmerProductsContent />
    </ProtectedRoute>
  );
}
