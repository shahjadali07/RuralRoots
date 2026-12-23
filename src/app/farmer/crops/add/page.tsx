"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Wheat, AlertCircle } from "lucide-react";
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
import {
  CropQuality,
  farmerApi,
  FarmRecord,
  QuantityUnit,
} from "@/lib/api/farmerApi";

function AddCropFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [farms, setFarms] = useState<FarmRecord[]>([]);

  const [farmId, setFarmId] = useState("");
  const [cropName, setCropName] = useState("");
  const [category, setCategory] = useState("Grains & Millets");
  const [quantity, setQuantity] = useState("");
  const [quantityUnit, setQuantityUnit] = useState<QuantityUnit>("Quintal");
  const [expectedPrice, setExpectedPrice] = useState("");
  const [priceUnit, setPriceUnit] = useState("per Quintal");
  const [quality, setQuality] = useState<CropQuality>("Grade A");
  const [harvestDate, setHarvestDate] = useState("");
  const [availabilityDate, setAvailabilityDate] = useState("");
  const [description, setDescription] = useState("");
  const [listingStatus, setListingStatus] = useState<
    "Draft" | "Pending Approval" | "Sold Out"
  >("Pending Approval");
  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    Promise.all([
      farmerApi.getMyFarms(),
      editId ? farmerApi.getCropById(editId) : Promise.resolve(null),
    ])
      .then(([farmsRes, cropRes]) => {
        if (!active) return;
        setFarms(farmsRes.farms);
        if (cropRes?.crop) {
          const c = cropRes.crop;
          setFarmId(typeof c.farmId === "object" ? c.farmId._id : c.farmId);
          setCropName(c.cropName);
          setCategory(c.category);
          setQuantity(String(c.quantity));
          setQuantityUnit(c.quantityUnit);
          setExpectedPrice(String(c.expectedPrice));
          setPriceUnit(c.priceUnit);
          setQuality(c.quality);
          setHarvestDate(c.harvestDate.slice(0, 10));
          setAvailabilityDate(c.availabilityDate.slice(0, 10));
          setDescription(c.description);
          setListingStatus(
            c.listingStatus === "Draft" || c.listingStatus === "Sold Out"
              ? c.listingStatus
              : "Pending Approval"
          );
          setExistingImages(c.images || []);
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
    if (cropName.trim().length < 2) next.cropName = "Crop name is required.";
    if (!quantity || Number(quantity) <= 0)
      next.quantity = "Enter a valid quantity.";
    if (!expectedPrice || Number(expectedPrice) < 1)
      next.expectedPrice = "Enter expected price.";
    if (!harvestDate) next.harvestDate = "Harvest date is required.";
    if (!availabilityDate)
      next.availabilityDate = "Availability date is required.";
    if (description.trim().length < 10)
      next.description = "Description must be at least 10 characters.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append("farmId", farmId);
    formData.append("cropName", cropName.trim());
    formData.append("category", category);
    formData.append("quantity", String(Number(quantity)));
    formData.append("quantityUnit", quantityUnit);
    formData.append("expectedPrice", String(Number(expectedPrice)));
    formData.append("priceUnit", priceUnit.trim());
    formData.append("quality", quality);
    formData.append("harvestDate", harvestDate);
    formData.append("availabilityDate", availabilityDate);
    formData.append("description", description.trim());
    formData.append("listingStatus", listingStatus);
    for (const file of files) {
      formData.append("images", file);
    }

    setSubmitting(true);
    try {
      if (editId) {
        await farmerApi.updateCrop(editId, formData);
        toast({
          title: "Crop Listing Updated",
          description: "Your crop listing changes have been saved.",
        });
      } else {
        await farmerApi.createCrop(formData);
        toast({
          title:
            listingStatus === "Draft"
              ? "Draft Saved"
              : "Crop Listing Submitted!",
          description:
            listingStatus === "Draft"
              ? "Saved in your drafts."
              : "Queued for admin approval before marketplace visibility.",
        });
      }
      router.push("/farmer/crops");
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Could not save crop listing.";
      if (err instanceof ApiClientError && err.errors) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      toast({ title: "Submission Failed", description: msg, variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardShell
      portalTitle="Farmer Portal"
      portalSubtitle={user?.email || "Farmer"}
      navItems={FARMER_NAV_ITEMS}
      headerBadge={editId ? "Edit Crop" : "Publish Produce"}
      headerTitle={editId ? "Edit Crop Listing" : "Add Crop Listing"}
      headerSubtitle="Publish agricultural produce from your registered farms to reach buyers."
      headerActions={
        <Button asChild size="sm" variant="outline">
          <Link href="/farmer/crops">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Crops</span>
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
          description="Every crop listing must be linked to one of your registered farms."
          actionLabel="Register a Farm"
          actionHref="/farmer/farms/add"
        />
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-5 max-w-3xl"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Select Farm *
              </label>
              <select
                value={farmId}
                onChange={(e) => setFarmId(e.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                {farms.map((f) => (
                  <option key={f._id} value={f._id}>
                    {f.farmName} ({f.location.village}, {f.location.state})
                  </option>
                ))}
              </select>
              {errors.farmId && (
                <p className="text-xs text-red-600 mt-1">{errors.farmId}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Crop Name *
              </label>
              <Input
                value={cropName}
                onChange={(e) => setCropName(e.target.value)}
                placeholder="e.g. Organic Arabica Coffee"
                disabled={submitting}
              />
              {errors.cropName && (
                <p className="text-xs text-red-600 mt-1">{errors.cropName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Crop Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option>Grains & Millets</option>
                <option>Spices & Plantation</option>
                <option>Fresh Fruits</option>
                <option>Organic Vegetables</option>
                <option>Pulses & Oilseeds</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Available Quantity *
              </label>
              <Input
                type="number"
                step="0.1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="25"
                disabled={submitting}
              />
              {errors.quantity && (
                <p className="text-xs text-red-600 mt-1">{errors.quantity}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Quantity Unit *
              </label>
              <select
                value={quantityUnit}
                onChange={(e) =>
                  setQuantityUnit(e.target.value as QuantityUnit)
                }
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="KG">KG</option>
                <option value="Quintal">Quintal</option>
                <option value="Ton">Ton</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Expected Price (INR) *
              </label>
              <Input
                type="number"
                value={expectedPrice}
                onChange={(e) => setExpectedPrice(e.target.value)}
                placeholder="28000"
                disabled={submitting}
              />
              {errors.expectedPrice && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.expectedPrice}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Price Unit *
              </label>
              <select
                value={priceUnit}
                onChange={(e) => setPriceUnit(e.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="per KG">per KG</option>
                <option value="per Quintal">per Quintal</option>
                <option value="per Ton">per Ton</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Crop Quality *
              </label>
              <select
                value={quality}
                onChange={(e) => setQuality(e.target.value as CropQuality)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="Grade A">Grade A</option>
                <option value="Grade B">Grade B</option>
                <option value="Grade C">Grade C</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Listing Action
              </label>
              <select
                value={listingStatus}
                onChange={(e) =>
                  setListingStatus(
                    e.target.value as "Draft" | "Pending Approval" | "Sold Out"
                  )
                }
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="Pending Approval">Submit for Approval</option>
                <option value="Draft">Save as Draft</option>
                {editId && <option value="Sold Out">Mark Sold Out</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Harvest Date *
              </label>
              <Input
                type="date"
                value={harvestDate}
                onChange={(e) => setHarvestDate(e.target.value)}
                disabled={submitting}
              />
              {errors.harvestDate && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.harvestDate}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Expected Availability Date *
              </label>
              <Input
                type="date"
                value={availabilityDate}
                onChange={(e) => setAvailabilityDate(e.target.value)}
                disabled={submitting}
              />
              {errors.availabilityDate && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.availabilityDate}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Crop Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe cultivation practices, organic inputs, moisture level, packaging..."
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
                disabled={submitting}
              />
              {errors.description && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.description}
                </p>
              )}
            </div>
          </div>

          <ImageUploadField
            label="Crop Images"
            multiple
            maxFiles={6}
            files={files}
            existingUrls={existingImages}
            onChange={setFiles}
          />

          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Wheat className="h-4 w-4" />
                <span>
                  {editId ? "Update Crop Listing" : "Publish Crop Listing"}
                </span>
              </>
            )}
          </Button>
        </form>
      )}
    </DashboardShell>
  );
}

export default function AddCropPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <Suspense fallback={<div className="pt-28 text-center text-sm">Loading...</div>}>
        <AddCropFormContent />
      </Suspense>
    </ProtectedRoute>
  );
}
