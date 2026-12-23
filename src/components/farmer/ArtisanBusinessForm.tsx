"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { ImageUploadField } from "@/components/farmer/ImageUploadField";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import {
  artisanBusinessApi,
  ArtisanProductEntry,
} from "@/lib/api/artisanBusinessApi";
import {
  ARTISAN_CATEGORY_CONFIGS,
  PRODUCTION_UNIT_OPTIONS,
} from "@/data/artisanCategories";
import { cn } from "@/lib/utils";

interface ArtisanBusinessFormProps {
  editId?: string | null;
  redirectOnSuccess?: string;
}

export function ArtisanBusinessForm({
  editId,
  redirectOnSuccess = "/farmer/artisan-businesses",
}: ArtisanBusinessFormProps) {
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);

  // Business Information
  const [businessName, setBusinessName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [businessPhone, setBusinessPhone] = useState(user?.phone || "");
  const [businessDescription, setBusinessDescription] = useState("");
  const [establishmentYear, setEstablishmentYear] = useState("2015");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [villageOrCity, setVillageOrCity] = useState("");
  const [address, setAddress] = useState("");
  const [pincode, setPincode] = useState("");

  // Product Information
  const [productCategories, setProductCategories] = useState<string[]>([
    "Textile & Handloom",
  ]);
  const [products, setProducts] = useState<ArtisanProductEntry[]>([]);
  const [newProdName, setNewProdName] = useState("");
  const [newProdDesc, setNewProdDesc] = useState("");
  const [newProdMethod, setNewProdMethod] = useState("");
  const [newProdMaterials, setNewProdMaterials] = useState("");

  const [materialsUsed, setMaterialsUsed] = useState("");
  const [monthlyCapacity, setMonthlyCapacity] = useState("40");
  const [productionUnit, setProductionUnit] = useState("Pieces");
  const [minPrice, setMinPrice] = useState("500");
  const [maxPrice, setMaxPrice] = useState("15000");
  const [customOrdersAvailable, setCustomOrdersAvailable] = useState(true);

  // Workshop Information
  const [workshopName, setWorkshopName] = useState("");
  const [workshopSize, setWorkshopSize] = useState("");
  const [numberOfArtisans, setNumberOfArtisans] = useState("4");
  const [yearsOfExperience, setYearsOfExperience] = useState("10");
  const [traditionalHandloomAvailable, setTraditionalHandloomAvailable] =
    useState(true);
  const [traditionalToolsUsed, setTraditionalToolsUsed] = useState("");
  const [workshopDescription, setWorkshopDescription] = useState("");
  const [manufacturingProcess, setManufacturingProcess] = useState("");

  // Media Uploads
  const [logoFiles, setLogoFiles] = useState<File[]>([]);
  const [existingLogo, setExistingLogo] = useState<string>("");
  const [removeLogo, setRemoveLogo] = useState(false);

  const [workshopFiles, setWorkshopFiles] = useState<File[]>([]);
  const [existingWorkshopImages, setExistingWorkshopImages] = useState<
    string[]
  >([]);

  const [productFiles, setProductFiles] = useState<File[]>([]);
  const [existingProductImages, setExistingProductImages] = useState<string[]>(
    []
  );

  const [processFiles, setProcessFiles] = useState<File[]>([]);
  const [existingProcessImages, setExistingProcessImages] = useState<string[]>(
    []
  );

  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [existingDocs, setExistingDocs] = useState<string[]>([]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Dynamic category-based suggestions
  const { suggestedProducts, suggestedMaterials } = useMemo(() => {
    const prodSet = new Set<string>();
    const matSet = new Set<string>();
    for (const cfg of ARTISAN_CATEGORY_CONFIGS) {
      if (productCategories.includes(cfg.id)) {
        cfg.suggestedProducts.forEach((p) => prodSet.add(p));
        cfg.suggestedMaterials.forEach((m) => matSet.add(m));
      }
    }
    return {
      suggestedProducts: Array.from(prodSet),
      suggestedMaterials: Array.from(matSet),
    };
  }, [productCategories]);

  useEffect(() => {
    if (!editId) return;
    let active = true;
    artisanBusinessApi
      .getById(editId)
      .then((res) => {
        if (!active) return;
        const b = res.business;
        setBusinessName(b.businessName);
        setOwnerName(b.ownerName);
        setBusinessPhone(b.businessPhone || user?.phone || "");
        setBusinessDescription(b.businessDescription);
        setEstablishmentYear(String(b.establishmentYear));
        setState(b.location.state);
        setDistrict(b.location.district);
        setVillageOrCity(b.location.villageOrCity);
        setAddress(b.location.address);
        setPincode(b.location.pincode);
        setProductCategories(b.productCategories || []);
        setProducts(b.products || []);
        setMaterialsUsed((b.materialsUsed || []).join(", "));
        setMonthlyCapacity(String(b.monthlyCapacity));
        setProductionUnit(b.productionUnit || "Pieces");
        setMinPrice(String(b.minPrice));
        setMaxPrice(String(b.maxPrice));
        setCustomOrdersAvailable(Boolean(b.customOrdersAvailable));
        setWorkshopName(b.workshopName || "");
        setWorkshopSize(b.workshopSize || "");
        setNumberOfArtisans(String(b.numberOfArtisans));
        setTraditionalHandloomAvailable(
          Boolean(b.traditionalHandloomAvailable)
        );
        setTraditionalToolsUsed((b.traditionalToolsUsed || []).join(", "));
        setWorkshopDescription(b.workshopDescription);
        setManufacturingProcess(b.manufacturingProcess);
        setYearsOfExperience(String(b.yearsOfExperience));
        setExistingLogo(b.businessLogo || "");
        setExistingWorkshopImages(b.workshopImages || []);
        setExistingProductImages(b.productImages || []);
        setExistingProcessImages(b.processImages || []);
        setExistingDocs(b.businessDocuments || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Business",
          description:
            err instanceof ApiClientError
              ? err.message
              : "Artisan business not found.",
          variant: "error",
        });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [editId, toast, user?.phone]);

  const toggleCategory = (cat: string) => {
    setProductCategories((prev) =>
      prev.includes(cat) ? prev.filter((item) => item !== cat) : [...prev, cat]
    );
  };

  const addProductEntry = (nameToAdd?: string) => {
    const finalName = (nameToAdd ?? newProdName).trim();
    if (!finalName) return;
    if (products.some((p) => p.name.toLowerCase() === finalName.toLowerCase())) {
      return;
    }
    const mats = (newProdMaterials || materialsUsed)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    setProducts((prev) => [
      ...prev,
      {
        name: finalName,
        description: newProdDesc.trim(),
        materials: mats,
        manufacturingMethod: newProdMethod.trim() || "Handmade",
      },
    ]);
    if (!nameToAdd) {
      setNewProdName("");
      setNewProdDesc("");
      setNewProdMethod("");
      setNewProdMaterials("");
    }
  };

  const addMaterialChip = (mat: string) => {
    const current = materialsUsed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!current.some((c) => c.toLowerCase() === mat.toLowerCase())) {
      setMaterialsUsed([...current, mat].join(", "));
    }
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (businessName.trim().length < 2)
      next.businessName = "Business name is required.";
    if (ownerName.trim().length < 2)
      next.ownerName = "Owner / Artisan name is required.";
    if (businessDescription.trim().length < 10)
      next.businessDescription =
        "Business description must be at least 10 characters.";
    if (!establishmentYear || Number(establishmentYear) < 1800)
      next.establishmentYear = "Enter a valid establishment year.";
    if (state.trim().length < 2) next.state = "State is required.";
    if (district.trim().length < 2) next.district = "District is required.";
    if (villageOrCity.trim().length < 2)
      next.villageOrCity = "Village / City is required.";
    if (address.trim().length < 5)
      next.address = "Complete address is required.";
    if (!/^\d{6}$/.test(pincode.trim()))
      next.pincode = "PIN code must be 6 digits.";
    if (productCategories.length === 0)
      next.productCategories = "Select at least one product category.";
    if (!materialsUsed.trim())
      next.materialsUsed = "List at least one material used.";
    if (!monthlyCapacity || Number(monthlyCapacity) < 1)
      next.monthlyCapacity = "Production capacity must be at least 1.";
    if (minPrice === "" || Number(minPrice) < 0)
      next.minPrice = "Enter a valid minimum price.";
    if (maxPrice === "" || Number(maxPrice) < Number(minPrice))
      next.maxPrice = "Maximum price must be >= minimum price.";
    if (!numberOfArtisans || Number(numberOfArtisans) < 1)
      next.numberOfArtisans = "Enter at least 1 artisan.";
    if (workshopDescription.trim().length < 10)
      next.workshopDescription =
        "Workshop description must be at least 10 characters.";
    if (manufacturingProcess.trim().length < 10)
      next.manufacturingProcess =
        "Manufacturing process must be at least 10 characters.";
    if (yearsOfExperience === "" || Number(yearsOfExperience) < 0)
      next.yearsOfExperience = "Enter valid years of experience.";

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append("businessCategory", "Artisan & Handicraft Business");
    formData.append("businessName", businessName.trim());
    formData.append("ownerName", ownerName.trim());
    formData.append("businessPhone", businessPhone.trim());
    formData.append("businessDescription", businessDescription.trim());
    formData.append("establishmentYear", String(Number(establishmentYear)));
    formData.append("state", state.trim());
    formData.append("district", district.trim());
    formData.append("villageOrCity", villageOrCity.trim());
    formData.append("address", address.trim());
    formData.append("pincode", pincode.trim());
    formData.append("productCategories", JSON.stringify(productCategories));
    formData.append("products", JSON.stringify(products));
    formData.append("materialsUsed", materialsUsed.trim());
    formData.append("monthlyCapacity", String(Number(monthlyCapacity)));
    formData.append("productionUnit", productionUnit);
    formData.append("minPrice", String(Number(minPrice)));
    formData.append("maxPrice", String(Number(maxPrice)));
    formData.append("customOrdersAvailable", String(customOrdersAvailable));
    formData.append("workshopName", workshopName.trim());
    formData.append("workshopSize", workshopSize.trim());
    formData.append("numberOfArtisans", String(Number(numberOfArtisans)));
    formData.append(
      "traditionalHandloomAvailable",
      String(traditionalHandloomAvailable)
    );
    formData.append("traditionalToolsUsed", traditionalToolsUsed.trim());
    formData.append("workshopDescription", workshopDescription.trim());
    formData.append("manufacturingProcess", manufacturingProcess.trim());
    formData.append("yearsOfExperience", String(Number(yearsOfExperience)));

    if (editId) {
      formData.append(
        "retainedWorkshopImages",
        JSON.stringify(existingWorkshopImages)
      );
      formData.append(
        "retainedProductImages",
        JSON.stringify(existingProductImages)
      );
      formData.append(
        "retainedProcessImages",
        JSON.stringify(existingProcessImages)
      );
      formData.append(
        "retainedBusinessDocuments",
        JSON.stringify(existingDocs)
      );
      if (removeLogo) {
        formData.append("removeBusinessLogo", "true");
      }
    }

    if (logoFiles[0]) formData.append("businessLogo", logoFiles[0]);
    for (const file of workshopFiles) formData.append("workshopImages", file);
    for (const file of productFiles) formData.append("productImages", file);
    for (const file of processFiles) formData.append("processImages", file);
    for (const file of docFiles) formData.append("businessDocuments", file);

    setSubmitting(true);
    try {
      if (editId) {
        await artisanBusinessApi.update(editId, formData);
        toast({
          title: "Artisan Business Updated",
          description: "Updated details submitted for admin verification.",
        });
      } else {
        await artisanBusinessApi.create(formData);
        toast({
          title: "Artisan Business Registered!",
          description: "Submitted for admin verification.",
        });
      }
      router.push(redirectOnSuccess);
    } catch (err) {
      const msg =
        err instanceof ApiClientError
          ? err.message
          : "Could not save artisan business.";
      if (err instanceof ApiClientError && err.errors) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
      toast({
        title: "Submission Failed",
        description: msg,
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-8 max-w-4xl"
    >
      {/* Section 1: Business Information */}
      <div className="space-y-4">
        <div className="border-b border-[#1B4332]/10 pb-2">
          <h2 className="font-serif text-xl font-bold text-[#1B4332]">
            Business Information
          </h2>
          <p className="text-xs text-[#1F2937]/65">
            Register any traditional artisan studio, handicraft workshop, or
            handmade product business.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Business Name *
            </label>
            <Input
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="e.g. Kashi Clay & Terracotta Studio"
              disabled={submitting}
            />
            {errors.businessName && (
              <p className="text-xs text-red-600 mt-1">{errors.businessName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Owner / Master Artisan Name *
            </label>
            <Input
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              placeholder="e.g. Ramesh Prajapati"
              disabled={submitting}
            />
            {errors.ownerName && (
              <p className="text-xs text-red-600 mt-1">{errors.ownerName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Business Phone
            </label>
            <Input
              value={businessPhone}
              onChange={(e) => setBusinessPhone(e.target.value)}
              placeholder="+91 98450 32109"
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Establishment Year *
            </label>
            <Input
              type="number"
              min={1800}
              max={new Date().getFullYear()}
              value={establishmentYear}
              onChange={(e) => setEstablishmentYear(e.target.value)}
              disabled={submitting}
            />
            {errors.establishmentYear && (
              <p className="text-xs text-red-600 mt-1">
                {errors.establishmentYear}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Business Description *
            </label>
            <textarea
              rows={3}
              value={businessDescription}
              onChange={(e) => setBusinessDescription(e.target.value)}
              disabled={submitting}
              placeholder="Describe your craft heritage, handmade specialties, and artisan story..."
              className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-4 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
            />
            {errors.businessDescription && (
              <p className="text-xs text-red-600 mt-1">
                {errors.businessDescription}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              State *
            </label>
            <Input
              value={state}
              onChange={(e) => setState(e.target.value)}
              placeholder="Uttar Pradesh"
              disabled={submitting}
            />
            {errors.state && (
              <p className="text-xs text-red-600 mt-1">{errors.state}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              District *
            </label>
            <Input
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="Varanasi"
              disabled={submitting}
            />
            {errors.district && (
              <p className="text-xs text-red-600 mt-1">{errors.district}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Village / City *
            </label>
            <Input
              value={villageOrCity}
              onChange={(e) => setVillageOrCity(e.target.value)}
              placeholder="Ramnagar"
              disabled={submitting}
            />
            {errors.villageOrCity && (
              <p className="text-xs text-red-600 mt-1">
                {errors.villageOrCity}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              PIN Code *
            </label>
            <Input
              value={pincode}
              maxLength={6}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="221008"
              disabled={submitting}
            />
            {errors.pincode && (
              <p className="text-xs text-red-600 mt-1">{errors.pincode}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Complete Address *
            </label>
            <Input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, Artisan Colony, Landmark"
              disabled={submitting}
            />
            {errors.address && (
              <p className="text-xs text-red-600 mt-1">{errors.address}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section 2: Product Information */}
      <div className="space-y-4">
        <div className="border-b border-[#1B4332]/10 pb-2">
          <h2 className="font-serif text-xl font-bold text-[#1B4332]">
            Product Categories &amp; Catalog
          </h2>
          <p className="text-xs text-[#1F2937]/65">
            Select one or more craft categories to view editable product and
            material suggestions, or add your own custom products.
          </p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Product Categories (Multi-select) *
          </label>
          <div className="flex flex-wrap gap-2">
            {ARTISAN_CATEGORY_CONFIGS.map((cfg) => {
              const selected = productCategories.includes(cfg.id);
              return (
                <button
                  key={cfg.id}
                  type="button"
                  disabled={submitting}
                  onClick={() => toggleCategory(cfg.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold border transition-colors cursor-pointer",
                    selected
                      ? "bg-[#1B4332] text-white border-[#1B4332]"
                      : "bg-[#F8F5EC] text-[#1B4332] border-[#1B4332]/15 hover:bg-[#D8F3DC]/50"
                  )}
                >
                  {selected && <Check className="h-3.5 w-3.5 text-[#52B788]" />}
                  <span>{cfg.label}</span>
                </button>
              );
            })}
          </div>
          {errors.productCategories && (
            <p className="text-xs text-red-600">{errors.productCategories}</p>
          )}
        </div>

        {/* Dynamic Category-Based Suggestions */}
        {suggestedProducts.length > 0 && (
          <div className="rounded-2xl bg-[#F8F5EC] p-4 border border-[#1B4332]/10 space-y-2">
            <p className="text-xs font-semibold text-[#1B4332]">
              Suggested Products (click to add, or customize below):
            </p>
            <div className="flex flex-wrap gap-1.5">
              {suggestedProducts.map((prod) => {
                const added = products.some(
                  (p) => p.name.toLowerCase() === prod.toLowerCase()
                );
                return (
                  <button
                    key={prod}
                    type="button"
                    onClick={() => addProductEntry(prod)}
                    className={cn(
                      "rounded-full px-3 py-1 text-xs font-medium border cursor-pointer transition-colors",
                      added
                        ? "bg-[#D8F3DC] text-[#1B4332] border-[#52B788]"
                        : "bg-white text-[#1F2937] border-[#1B4332]/15 hover:border-[#1B4332]"
                    )}
                  >
                    {added ? `✓ ${prod}` : `+ ${prod}`}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main Products Builder (custom + editable) */}
        <div className="rounded-2xl border border-[#1B4332]/15 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Main Products ({products.length})
          </p>

          {products.length > 0 && (
            <div className="space-y-2">
              {products.map((prod, idx) => (
                <div
                  key={`${prod.name}-${idx}`}
                  className="rounded-xl bg-[#FAF8F2] p-3 flex items-start justify-between gap-3 text-xs"
                >
                  <div className="space-y-1 flex-1">
                    <p className="font-bold text-[#1B4332]">{prod.name}</p>
                    {prod.description && (
                      <p className="text-[#1F2937]/75">{prod.description}</p>
                    )}
                    <p className="text-[#A47148]">
                      Method: {prod.manufacturingMethod || "Handmade"}
                      {prod.materials.length > 0
                        ? ` · Materials: ${prod.materials.join(", ")}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setProducts((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="text-red-600 hover:text-red-800 p-1 cursor-pointer"
                    aria-label="Remove product"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <Input
              value={newProdName}
              onChange={(e) => setNewProdName(e.target.value)}
              placeholder="Custom product name (e.g. Carved Teak Lamp)"
              disabled={submitting}
            />
            <Input
              value={newProdMethod}
              onChange={(e) => setNewProdMethod(e.target.value)}
              placeholder="Manufacturing method (e.g. Hand-carved)"
              disabled={submitting}
            />
            <Input
              value={newProdMaterials}
              onChange={(e) => setNewProdMaterials(e.target.value)}
              placeholder="Product materials (comma-separated)"
              disabled={submitting}
            />
            <Input
              value={newProdDesc}
              onChange={(e) => setNewProdDesc(e.target.value)}
              placeholder="Short product description"
              disabled={submitting}
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => addProductEntry()}
          >
            <Plus className="h-3.5 w-3.5 mr-1" />
            Add Product Entry
          </Button>
        </div>

        {/* Materials Used + Suggestions */}
        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Materials Used (comma-separated) *
          </label>
          <Input
            value={materialsUsed}
            onChange={(e) => setMaterialsUsed(e.target.value)}
            placeholder="River Clay, Natural Glaze, Sheesham Wood, Brass..."
            disabled={submitting}
          />
          {suggestedMaterials.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {suggestedMaterials.map((mat) => (
                <button
                  key={mat}
                  type="button"
                  onClick={() => addMaterialChip(mat)}
                  className="rounded-full bg-[#F8F5EC] border border-[#1B4332]/15 px-2.5 py-1 text-[11px] text-[#1B4332] hover:bg-[#D8F3DC]/40 cursor-pointer"
                >
                  + {mat}
                </button>
              ))}
            </div>
          )}
          {errors.materialsUsed && (
            <p className="text-xs text-red-600">{errors.materialsUsed}</p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Production Capacity / Month *
            </label>
            <Input
              type="number"
              min={1}
              value={monthlyCapacity}
              onChange={(e) => setMonthlyCapacity(e.target.value)}
              disabled={submitting}
            />
            {errors.monthlyCapacity && (
              <p className="text-xs text-red-600 mt-1">
                {errors.monthlyCapacity}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Production Unit *
            </label>
            <select
              value={productionUnit}
              onChange={(e) => setProductionUnit(e.target.value)}
              disabled={submitting}
              className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              {PRODUCTION_UNIT_OPTIONS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Custom Orders Available
            </label>
            <select
              value={customOrdersAvailable ? "true" : "false"}
              onChange={(e) =>
                setCustomOrdersAvailable(e.target.value === "true")
              }
              disabled={submitting}
              className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Minimum Product Price (INR) *
            </label>
            <Input
              type="number"
              min={0}
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              disabled={submitting}
            />
            {errors.minPrice && (
              <p className="text-xs text-red-600 mt-1">{errors.minPrice}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Maximum Product Price (INR) *
            </label>
            <Input
              type="number"
              min={0}
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              disabled={submitting}
            />
            {errors.maxPrice && (
              <p className="text-xs text-red-600 mt-1">{errors.maxPrice}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section 3: Workshop Information */}
      <div className="space-y-4">
        <div className="border-b border-[#1B4332]/10 pb-2">
          <h2 className="font-serif text-xl font-bold text-[#1B4332]">
            Workshop Information
          </h2>
          <p className="text-xs text-[#1F2937]/65">
            Share details about your craft workshop, tools, artisans, and
            traditional techniques.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Workshop Name
            </label>
            <Input
              value={workshopName}
              onChange={(e) => setWorkshopName(e.target.value)}
              placeholder="e.g. Prajapati Terracotta Karkhana"
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Workshop Size (Optional)
            </label>
            <Input
              value={workshopSize}
              onChange={(e) => setWorkshopSize(e.target.value)}
              placeholder="e.g. 1200 sq ft"
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Number of Artisans *
            </label>
            <Input
              type="number"
              min={1}
              value={numberOfArtisans}
              onChange={(e) => setNumberOfArtisans(e.target.value)}
              disabled={submitting}
            />
            {errors.numberOfArtisans && (
              <p className="text-xs text-red-600 mt-1">
                {errors.numberOfArtisans}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Years of Experience *
            </label>
            <Input
              type="number"
              min={0}
              value={yearsOfExperience}
              onChange={(e) => setYearsOfExperience(e.target.value)}
              disabled={submitting}
            />
            {errors.yearsOfExperience && (
              <p className="text-xs text-red-600 mt-1">
                {errors.yearsOfExperience}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Traditional Tools Used (comma-separated)
            </label>
            <Input
              value={traditionalToolsUsed}
              onChange={(e) => setTraditionalToolsUsed(e.target.value)}
              placeholder="Potter's Wheel, Wood Chisel, Pit Loom"
              disabled={submitting}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
              Live Visitor Craft Demo Available
            </label>
            <select
              value={traditionalHandloomAvailable ? "true" : "false"}
              onChange={(e) =>
                setTraditionalHandloomAvailable(e.target.value === "true")
              }
              disabled={submitting}
              className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
            >
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
            Workshop Description *
          </label>
          <textarea
            rows={3}
            value={workshopDescription}
            onChange={(e) => setWorkshopDescription(e.target.value)}
            disabled={submitting}
            placeholder="Describe your workshop environment, visitor experience, and craft workspace..."
            className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-4 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
          />
          {errors.workshopDescription && (
            <p className="text-xs text-red-600 mt-1">
              {errors.workshopDescription}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
            Manufacturing Process *
          </label>
          <textarea
            rows={3}
            value={manufacturingProcess}
            onChange={(e) => setManufacturingProcess(e.target.value)}
            disabled={submitting}
            placeholder="Explain raw material preparation, crafting steps, finishing, and quality checks..."
            className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-4 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
          />
          {errors.manufacturingProcess && (
            <p className="text-xs text-red-600 mt-1">
              {errors.manufacturingProcess}
            </p>
          )}
        </div>
      </div>

      {/* Section 4: Media Uploads */}
      <div className="space-y-6">
        <div className="border-b border-[#1B4332]/10 pb-2">
          <h2 className="font-serif text-xl font-bold text-[#1B4332]">
            Media &amp; Optional Documents
          </h2>
        </div>

        <ImageUploadField
          label="Business Logo"
          multiple={false}
          maxFiles={1}
          files={logoFiles}
          existingUrls={existingLogo && !removeLogo ? [existingLogo] : []}
          onChange={(files) => {
            setLogoFiles(files);
            if (files.length > 0) setRemoveLogo(false);
          }}
          onRemoveExisting={() => {
            setExistingLogo("");
            setRemoveLogo(true);
          }}
        />

        <ImageUploadField
          label="Workshop Images"
          multiple
          maxFiles={6}
          files={workshopFiles}
          existingUrls={existingWorkshopImages}
          onChange={setWorkshopFiles}
          onRemoveExisting={(url) =>
            setExistingWorkshopImages((prev) => prev.filter((u) => u !== url))
          }
        />

        <ImageUploadField
          label="Product Images"
          multiple
          maxFiles={6}
          files={productFiles}
          existingUrls={existingProductImages}
          onChange={setProductFiles}
          onRemoveExisting={(url) =>
            setExistingProductImages((prev) => prev.filter((u) => u !== url))
          }
        />

        <ImageUploadField
          label="Manufacturing Process Images"
          multiple
          maxFiles={6}
          files={processFiles}
          existingUrls={existingProcessImages}
          onChange={setProcessFiles}
          onRemoveExisting={(url) =>
            setExistingProcessImages((prev) => prev.filter((u) => u !== url))
          }
        />

        <div className="space-y-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148]">
            Optional Business Documents (PDF / JPEG / PNG)
          </label>
          <input
            type="file"
            multiple
            accept="application/pdf,image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const selected = Array.from(e.target.files || []).slice(0, 4);
              setDocFiles(selected);
            }}
            className="block w-full text-xs text-[#1F2937] file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#D8F3DC] file:text-[#1B4332] hover:file:bg-[#52B788]/30"
          />
          {existingDocs.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {existingDocs.map((docUrl, i) => (
                <div
                  key={i}
                  className="inline-flex items-center gap-2 rounded-full bg-[#F8F5EC] px-3 py-1 text-xs border border-[#1B4332]/15"
                >
                  <a
                    href={docUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#1B4332] hover:underline"
                  >
                    Document {i + 1}
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      setExistingDocs((prev) => prev.filter((u) => u !== docUrl))
                    }
                    className="text-red-600 cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Button type="submit" size="lg" disabled={submitting}>
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Submitting...</span>
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" />
            <span>
              {editId ? "Update Artisan Business" : "Register Artisan Business"}
            </span>
          </>
        )}
      </Button>
    </form>
  );
}
