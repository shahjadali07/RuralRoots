"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, ShoppingBasket, AlertCircle } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ImageUploadField } from "@/components/farmer/ImageUploadField";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { EmptyState } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { farmerApi, FarmRecord } from "@/lib/api/farmerApi";
import {
  productApi,
  ProductOrganicStatus,
  ProductQualityGrade,
  ProductUnit,
} from "@/lib/api/productApi";

function AddProductFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [farms, setFarms] = useState<FarmRecord[]>([]);

  // Basic Info
  const [farmId, setFarmId] = useState("");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("Spices & Plantation");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  // Quantity Info
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState<ProductUnit>("kg");
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState("1");
  const [expectedFutureQuantity, setExpectedFutureQuantity] = useState("0");

  // Pricing Info
  const [price, setPrice] = useState("");
  const [minNegotiablePrice, setMinNegotiablePrice] = useState("");
  const [bulkPricing, setBulkPricing] = useState("");

  // Quality Info
  const [qualityGrade, setQualityGrade] =
    useState<ProductQualityGrade>("Grade A");
  const [qualityDescription, setQualityDescription] = useState("");
  const [organicStatus, setOrganicStatus] =
    useState<ProductOrganicStatus>("Organic");
  const [certifications, setCertifications] = useState("");

  // Harvest Info
  const [harvestDate, setHarvestDate] = useState("");
  const [availabilityDate, setAvailabilityDate] = useState("");
  const [freshnessInfo, setFreshnessInfo] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    Promise.all([
      farmerApi.getMyFarms(),
      editId ? productApi.getProductById(editId) : Promise.resolve(null),
    ])
      .then(([farmsRes, prodRes]) => {
        if (!active) return;
        setFarms(farmsRes.farms);
        if (prodRes?.product) {
          const p = prodRes.product;
          setFarmId(typeof p.farmId === "object" ? p.farmId._id : p.farmId);
          setProductName(p.productName);
          setCategory(p.category);
          setDescription(p.description);
          setExistingImages(p.images || []);
          setQuantity(String(p.quantity));
          setUnit(p.unit);
          setMinimumOrderQuantity(String(p.minimumOrderQuantity));
          setExpectedFutureQuantity(String(p.expectedFutureQuantity || 0));
          setPrice(String(p.price));
          setMinNegotiablePrice(
            p.minNegotiablePrice !== null ? String(p.minNegotiablePrice) : ""
          );
          setBulkPricing(p.bulkPricing || "");
          setQualityGrade(p.qualityGrade);
          setQualityDescription(p.qualityDescription || "");
          setOrganicStatus(p.organicStatus);
          setCertifications(p.certifications || "");
          setHarvestDate(p.harvestDate.slice(0, 10));
          setAvailabilityDate(p.availabilityDate.slice(0, 10));
          setFreshnessInfo(p.freshnessInfo || "");
        } else if (farmsRes.farms[0]) {
          setFarmId(farmsRes.farms[0]._id);
        }
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Error Loading Form",
          description:
            err instanceof ApiClientError ? err.message : "Could not load data.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId, toast]);

  const validate = () => {
    const next: Record<string, string> = {};
    if (!farmId) next.farmId = "Please select a farm.";
    if (productName.trim().length < 2)
      next.productName = "Product name is required.";
    if (description.trim().length < 10)
      next.description = "Description must be at least 10 characters.";
    if (quantity === "" || Number(quantity) < 0)
      next.quantity = "Quantity cannot be negative.";
    if (!price || Number(price) < 1) next.price = "Enter a valid price.";
    if (!harvestDate) next.harvestDate = "Harvest date is required.";
    if (!availabilityDate)
      next.availabilityDate = "Availability date is required.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append("farmId", farmId);
    formData.append("productName", productName.trim());
    formData.append("category", category);
    formData.append("description", description.trim());
    formData.append("quantity", String(Number(quantity)));
    formData.append("unit", unit);
    formData.append(
      "minimumOrderQuantity",
      String(Math.max(1, Number(minimumOrderQuantity) || 1))
    );
    formData.append(
      "expectedFutureQuantity",
      String(Math.max(0, Number(expectedFutureQuantity) || 0))
    );
    formData.append("price", String(Number(price)));
    if (minNegotiablePrice.trim()) {
      formData.append("minNegotiablePrice", minNegotiablePrice.trim());
    }
    formData.append("bulkPricing", bulkPricing.trim());
    formData.append("qualityGrade", qualityGrade);
    formData.append("qualityDescription", qualityDescription.trim());
    formData.append("organicStatus", organicStatus);
    formData.append("certifications", certifications.trim());
    formData.append("harvestDate", harvestDate);
    formData.append("availabilityDate", availabilityDate);
    formData.append("freshnessInfo", freshnessInfo.trim());
    for (const file of files) {
      formData.append("images", file);
    }

    setSubmitting(true);
    try {
      if (editId) {
        await productApi.updateProduct(editId, formData);
        toast({ title: "Product Updated!" });
      } else {
        await productApi.createProduct(formData);
        toast({ title: "Product Published!" });
      }
      router.push("/farmer/products");
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Could not save product.";
      if (err instanceof ApiClientError && err.errors) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      toast({ title: "Save Failed", description: msg, variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge={editId ? "Edit Product" : "New Produce"}
      headerTitle={editId ? "Edit Agricultural Product" : "Add New Product"}
      headerSubtitle="Provide complete quantity, pricing, quality, and harvest details for buyers."
      headerActions={
        <Button asChild size="sm" variant="outline">
          <Link href="/farmer/products">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Products</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : farms.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Register a farm first"
          description="Products must be linked to one of your registered farms."
          actionLabel="Register a Farm"
          actionHref="/farmer/farms/add"
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 max-w-4xl"
        >
          {/* 1. Basic Information */}
          <section className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-4">
            <h2 className="font-sans text-lg font-bold text-[#1B4332]">
              1. Basic Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Associated Farm *
                </label>
                <select
                  value={farmId}
                  onChange={(e) => setFarmId(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm"
                >
                  {farms.map((f) => (
                    <option key={f._id} value={f._id}>
                      {f.farmName} ({f.location.village}, {f.location.state})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Product Name *
                </label>
                <Input
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="e.g. Single-Estate Arabica Coffee"
                />
                {errors.productName && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.productName}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Product Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm"
                >
                  <option>Spices & Plantation</option>
                  <option>Grains & Millets</option>
                  <option>Vegetables</option>
                  <option>Fruits</option>
                  <option>Pulses</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Product Description *
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe aroma, variety, growing method, and packaging..."
                  className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm"
                />
                {errors.description && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.description}
                  </p>
                )}
              </div>
            </div>

            <ImageUploadField
              label="Product Images"
              multiple
              maxFiles={6}
              files={files}
              existingUrls={existingImages}
              onChange={setFiles}
            />
          </section>

          {/* 2. Quantity & Pricing */}
          <section className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-4">
            <h2 className="font-sans text-lg font-bold text-[#1B4332]">
              2. Quantity & Pricing Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Available Quantity *
                </label>
                <Input
                  type="number"
                  min={0}
                  step="0.1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
                {errors.quantity && (
                  <p className="text-xs text-red-600 mt-1">{errors.quantity}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Unit *
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as ProductUnit)}
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm"
                >
                  <option value="kg">kg</option>
                  <option value="quintal">quintal</option>
                  <option value="ton">ton</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Min Order Qty
                </label>
                <Input
                  type="number"
                  min={1}
                  value={minimumOrderQuantity}
                  onChange={(e) => setMinimumOrderQuantity(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Expected Future Qty
                </label>
                <Input
                  type="number"
                  min={0}
                  value={expectedFutureQuantity}
                  onChange={(e) => setExpectedFutureQuantity(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Price Per Unit (INR) *
                </label>
                <Input
                  type="number"
                  min={1}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
                {errors.price && (
                  <p className="text-xs text-red-600 mt-1">{errors.price}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Min Negotiable (Opt.)
                </label>
                <Input
                  type="number"
                  min={0}
                  value={minNegotiablePrice}
                  onChange={(e) => setMinNegotiablePrice(e.target.value)}
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Bulk Pricing Note (Optional)
                </label>
                <Input
                  value={bulkPricing}
                  onChange={(e) => setBulkPricing(e.target.value)}
                  placeholder="e.g. 5% off on orders above 10 quintals"
                />
              </div>
            </div>
          </section>

          {/* 3. Quality & Harvest */}
          <section className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-4">
            <h2 className="font-sans text-lg font-bold text-[#1B4332]">
              3. Quality & Harvest Information
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Product Grade *
                </label>
                <select
                  value={qualityGrade}
                  onChange={(e) =>
                    setQualityGrade(e.target.value as ProductQualityGrade)
                  }
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm"
                >
                  <option value="Grade A">Grade A</option>
                  <option value="Grade B">Grade B</option>
                  <option value="Grade C">Grade C</option>
                  <option value="Export Quality">Export Quality</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Organic Status *
                </label>
                <select
                  value={organicStatus}
                  onChange={(e) =>
                    setOrganicStatus(e.target.value as ProductOrganicStatus)
                  }
                  className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm"
                >
                  <option value="Organic">Organic</option>
                  <option value="Conventional">Conventional</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Quality Description
                </label>
                <Input
                  value={qualityDescription}
                  onChange={(e) => setQualityDescription(e.target.value)}
                  placeholder="Moisture < 11%, hand-sorted"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Certifications (Optional)
                </label>
                <Input
                  value={certifications}
                  onChange={(e) => setCertifications(e.target.value)}
                  placeholder="NPOP Organic, FSSAI"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Harvest Date *
                </label>
                <Input
                  type="date"
                  value={harvestDate}
                  onChange={(e) => setHarvestDate(e.target.value)}
                />
                {errors.harvestDate && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.harvestDate}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Expected Availability Date *
                </label>
                <Input
                  type="date"
                  value={availabilityDate}
                  onChange={(e) => setAvailabilityDate(e.target.value)}
                />
                {errors.availabilityDate && (
                  <p className="text-xs text-red-600 mt-1">
                    {errors.availabilityDate}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1">
                  Freshness / Shelf-Life Information
                </label>
                <Input
                  value={freshnessInfo}
                  onChange={(e) => setFreshnessInfo(e.target.value)}
                  placeholder="e.g. Best used within 6 months; stored in moisture-free jute bags"
                />
              </div>
            </div>
          </section>

          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Product...</span>
              </>
            ) : (
              <>
                <ShoppingBasket className="h-4 w-4" />
                <span>{editId ? "Update Product" : "Publish Product"}</span>
              </>
            )}
          </Button>
        </form>
      )}
    </DashboardShell>
  );
}

export default function AddProductPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <Suspense fallback={<div className="pt-28 text-center text-sm">Loading...</div>}>
        <AddProductFormContent />
      </Suspense>
    </ProtectedRoute>
  );
}
