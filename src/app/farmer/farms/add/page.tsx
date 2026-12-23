"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Loader2, Sprout } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { FARMER_NAV_ITEMS } from "@/components/farmer/farmerNav";
import { ImageUploadField } from "@/components/farmer/ImageUploadField";
import { ArtisanBusinessForm } from "@/components/farmer/ArtisanBusinessForm";
import { DashboardSkeleton } from "@/components/common/SkeletonCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/toast";
import { ApiClientError } from "@/lib/api/authApi";
import { farmerApi, LandAreaUnit } from "@/lib/api/farmerApi";
import {
  BUSINESS_CATEGORY_OPTIONS,
  BusinessCategoryOption,
} from "@/lib/api/artisanBusinessApi";
import { cn } from "@/lib/utils";

type FarmCategoryKey = Exclude<
  BusinessCategoryOption,
  "Artisan & Handicraft Business"
>;

interface CategoryFieldConfig {
  formTitle: string;
  submitLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  areaLabel: string;
  primaryTypeLabel: string;
  primaryTypeOptions: string[];
  systemLabel: string;
  systemOptions: string[];
  waterSourcesLabel: string;
  waterSourcesPlaceholder: string;
  defaultWaterSources: string;
  produceLabel: string;
  producePlaceholder: string;
}

const CATEGORY_FIELD_CONFIG: Record<FarmCategoryKey, CategoryFieldConfig> = {
  "Agricultural Farm": {
    formTitle: "Register an Agricultural Farm",
    submitLabel: "Register Farm",
    nameLabel: "Farm Name *",
    namePlaceholder: "e.g. Misty Cardamom Estate",
    areaLabel: "Total Land Area *",
    primaryTypeLabel: "Soil Type *",
    primaryTypeOptions: [
      "Loamy Soil",
      "Red Soil",
      "Black Cotton Soil",
      "Alluvial Soil",
      "Sandy Soil",
      "Laterite Soil",
    ],
    systemLabel: "Irrigation Type *",
    systemOptions: [
      "Drip Irrigation",
      "Sprinkler Irrigation",
      "Canal / Flood Irrigation",
      "Rainfed",
    ],
    waterSourcesLabel: "Available Water Sources (comma-separated) *",
    waterSourcesPlaceholder: "Borewell, Natural Stream, Rainwater Pond",
    defaultWaterSources: "Borewell, Rainwater",
    produceLabel: "Current Cultivated Crops (comma-separated) *",
    producePlaceholder: "Arabica Coffee, Cardamom, Black Pepper",
  },
  "Dairy Farm": {
    formTitle: "Register a Dairy Farm",
    submitLabel: "Register Dairy Farm",
    nameLabel: "Dairy Farm Name *",
    namePlaceholder: "e.g. Gokul A2 Gir Dairy Homestead",
    areaLabel: "Total Shed & Fodder Area *",
    primaryTypeLabel: "Cattle Breed / Housing *",
    primaryTypeOptions: [
      "Gir & Sahiwal A2 Cows",
      "Murrah Buffalo Shed",
      "Crossbred Dairy Unit",
      "Free-Grazing Paddock",
      "Mixed Indigenous Herd",
    ],
    systemLabel: "Milking & Hygiene System *",
    systemOptions: [
      "Automated Milking Parlor",
      "Hand Milking & Chilling Unit",
      "Organic Zero-Antibiotic Dairy",
      "Solar Chiller & Biogas Setup",
    ],
    waterSourcesLabel: "Fodder & Water Sources (comma-separated) *",
    waterSourcesPlaceholder: "Napier Grass, Green Fodder, Borewell",
    defaultWaterSources: "Green Fodder, Borewell",
    produceLabel: "Dairy Products Offered (comma-separated) *",
    producePlaceholder: "A2 Cow Milk, Bilona Ghee, Paneer, Curd",
  },
  "Poultry Farm": {
    formTitle: "Register a Poultry Farm",
    submitLabel: "Register Poultry Farm",
    nameLabel: "Poultry Farm Name *",
    namePlaceholder: "e.g. Sahyadri Free-Range Poultry",
    areaLabel: "Total Coop & Range Area *",
    primaryTypeLabel: "Poultry Housing Type *",
    primaryTypeOptions: [
      "Free-Range Pasture",
      "Deep Litter Eco-Coop",
      "Semi-Intensive Shed",
      "Backyard Heritage Coop",
    ],
    systemLabel: "Feeding & Biosecurity System *",
    systemOptions: [
      "Organic Grain & Herb Feed",
      "Automated Nipple Drinker & Ventilation",
      "Solar-Heated Brooder Unit",
      "Natural Foraging System",
    ],
    waterSourcesLabel: "Water & Feed Sources (comma-separated) *",
    waterSourcesPlaceholder: "Filtered Borewell, Maize & Millet Feed",
    defaultWaterSources: "Filtered Borewell, Organic Grain Feed",
    produceLabel: "Poultry Breeds & Products (comma-separated) *",
    producePlaceholder: "Kadaknath, Country Eggs, Free-Range Broilers",
  },
  Fishery: {
    formTitle: "Register a Fishery / Aquaculture Farm",
    submitLabel: "Register Fishery",
    nameLabel: "Fishery / Pond Name *",
    namePlaceholder: "e.g. Ganga Freshwater Aquaculture",
    areaLabel: "Total Pond & Water Area *",
    primaryTypeLabel: "Aquaculture System *",
    primaryTypeOptions: [
      "Earthen Pond Culture",
      "Biofloc Tank System",
      "Recirculating Aquaculture (RAS)",
      "Integrated Paddy-Fish Culture",
    ],
    systemLabel: "Aeration & Water Management *",
    systemOptions: [
      "Paddle-Wheel Aerators",
      "Gravity Canal Exchange",
      "Solar Oxygenation & Bio-Filter",
      "Natural Rain-Fed Pond",
    ],
    waterSourcesLabel: "Water Sources (comma-separated) *",
    waterSourcesPlaceholder: "River Canal, Borewell, Rainwater Reservoir",
    defaultWaterSources: "River Canal, Borewell",
    produceLabel: "Fish & Aquatic Species (comma-separated) *",
    producePlaceholder: "Rohu, Catla, Mrigal, Freshwater Prawns",
  },
  "Sericulture Farm": {
    formTitle: "Register a Sericulture Farm",
    submitLabel: "Register Sericulture Farm",
    nameLabel: "Sericulture Farm Name *",
    namePlaceholder: "e.g. Kashi Mulberry & Silk Farm",
    areaLabel: "Total Mulberry & Rearing Area *",
    primaryTypeLabel: "Silk Variety & Rearing Type *",
    primaryTypeOptions: [
      "Mulberry Silkworm (Bombyx mori)",
      "Tasar Oak / Arjun Rearing",
      "Eri Castor Silk Rearing",
      "Muga Heritage Silk",
    ],
    systemLabel: "Rearing & Mulberry Irrigation *",
    systemOptions: [
      "Drip-Irrigated Mulberry + Shelf Rearing",
      "Shoot-Feeding Rearing House",
      "Climate-Controlled Chawkie Unit",
      "Traditional Bamboo Tray Rearing",
    ],
    waterSourcesLabel: "Host Plant & Water Sources (comma-separated) *",
    waterSourcesPlaceholder: "V1 Mulberry Plantation, Borewell, Drip Line",
    defaultWaterSources: "Mulberry Plantation, Borewell",
    produceLabel: "Silk & Cocoon Produce (comma-separated) *",
    producePlaceholder: "Bivoltine Cocoons, Raw Mulberry Silk, Silk Yarn",
  },
};

function AddFarmFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(Boolean(editId));
  const [submitting, setSubmitting] = useState(false);
  const [selectedCategory, setSelectedCategory] =
    useState<BusinessCategoryOption>("Agricultural Farm");

  const activeCategoryConfig =
    selectedCategory === "Artisan & Handicraft Business"
      ? CATEGORY_FIELD_CONFIG["Agricultural Farm"]
      : CATEGORY_FIELD_CONFIG[selectedCategory];

  const handleSelectCategory = (cat: BusinessCategoryOption) => {
    setSelectedCategory(cat);
    if (cat !== "Artisan & Handicraft Business") {
      const cfg = CATEGORY_FIELD_CONFIG[cat];
      setSoilType(cfg.primaryTypeOptions[0]);
      setIrrigationType(cfg.systemOptions[0]);
      setWaterSources(cfg.defaultWaterSources);
    }
  };

  const [farmName, setFarmName] = useState("");
  const [landArea, setLandArea] = useState("");
  const [landAreaUnit, setLandAreaUnit] = useState<LandAreaUnit>("Acre");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [village, setVillage] = useState("");
  const [address, setAddress] = useState("");
  const [soilType, setSoilType] = useState("Loamy Soil");
  const [farmingType, setFarmingType] = useState<"Organic" | "Conventional">("Organic");
  const [irrigationType, setIrrigationType] = useState("Drip Irrigation");
  const [waterSources, setWaterSources] = useState("Borewell, Rainwater");
  const [cultivatedCrops, setCultivatedCrops] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!editId) return;
    let active = true;
    farmerApi
      .getFarmById(editId)
      .then((res) => {
        if (!active) return;
        const f = res.farm;
        setFarmName(f.farmName);
        if (
          f.businessCategory &&
          f.businessCategory in CATEGORY_FIELD_CONFIG
        ) {
          setSelectedCategory(f.businessCategory as BusinessCategoryOption);
        }
        setLandArea(String(f.landArea));
        setLandAreaUnit(f.landAreaUnit);
        setState(f.location.state);
        setDistrict(f.location.district);
        setVillage(f.location.village);
        setAddress(f.location.address);
        setSoilType(f.soilType);
        setFarmingType(f.farmingType || "Organic");
        setIrrigationType(f.irrigationType);
        setWaterSources(f.waterSources.join(", "));
        setCultivatedCrops(f.cultivatedCrops.join(", "));
        setExistingImages(f.farmImages || []);
      })
      .catch((err) => {
        if (!active) return;
        toast({
          title: "Could Not Load Farm",
          description:
            err instanceof ApiClientError ? err.message : "Farm not found.",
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
    if (farmName.trim().length < 2) next.farmName = "Farm name is required.";
    if (!landArea || Number(landArea) <= 0)
      next.landArea = "Enter a valid land area.";
    if (state.trim().length < 2) next.state = "State is required.";
    if (district.trim().length < 2) next.district = "District is required.";
    if (village.trim().length < 2) next.village = "Village is required.";
    if (address.trim().length < 5)
      next.address = "Complete farm address is required.";
    if (!waterSources.trim())
      next.waterSources = "Enter at least one water source.";
    if (!cultivatedCrops.trim())
      next.cultivatedCrops = "Enter at least one cultivated crop.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const formData = new FormData();
    formData.append("farmName", farmName.trim());
    if (selectedCategory !== "Artisan & Handicraft Business") {
      formData.append("businessCategory", selectedCategory);
    }
    formData.append("landArea", String(Number(landArea)));
    formData.append("landAreaUnit", landAreaUnit);
    formData.append("state", state.trim());
    formData.append("district", district.trim());
    formData.append("village", village.trim());
    formData.append("address", address.trim());
    formData.append("soilType", soilType.trim());
    formData.append("farmingType", farmingType);
    formData.append("irrigationType", irrigationType.trim());
    formData.append("waterSources", waterSources.trim());
    formData.append("cultivatedCrops", cultivatedCrops.trim());
    if (editId) {
      formData.append("retainedImages", JSON.stringify(existingImages));
    }
    for (const file of files) {
      formData.append("farmImages", file);
    }

    setSubmitting(true);
    try {
      if (editId) {
        await farmerApi.updateFarm(editId, formData);
        toast({
          title: "Farm Updated",
          description: "Changes saved and queued for admin verification.",
        });
      } else {
        await farmerApi.createFarm(formData);
        toast({
          title: "Farm Registered!",
          description: "Submitted for admin verification.",
        });
      }
      router.push("/farmer/farms");
    } catch (err) {
      const msg =
        err instanceof ApiClientError ? err.message : "Could not save farm.";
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
      headerBadge={editId ? "Edit Farm" : selectedCategory}
      headerTitle={
        editId
          ? "Update Farm Details"
          : selectedCategory === "Artisan & Handicraft Business"
            ? "Register Artisan & Handicraft Business"
            : activeCategoryConfig.formTitle
      }
      headerSubtitle={
        selectedCategory === "Artisan & Handicraft Business"
          ? "Share your craft heritage, product catalog, and workshop details for verification."
          : "Provide accurate details for your selected business category for verification."
      }
      headerActions={
        <Button asChild size="sm" variant="outline">
          <Link href="/farmer/farms">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to My Farms</span>
          </Link>
        </Button>
      }
    >
      {loading ? (
        <DashboardSkeleton />
      ) : (
        <div className="space-y-6">
          {!editId && (
            <div className="rounded-3xl bg-white p-6 border border-[#1B4332]/10 shadow-sm space-y-3 max-w-4xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#A47148]">
                Step 1 · Select Business Category
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {BUSINESS_CATEGORY_OPTIONS.map((cat) => {
                  const active = selectedCategory === cat.value;
                  return (
                    <button
                      key={cat.value}
                      type="button"
                      onClick={() => handleSelectCategory(cat.value)}
                      className={cn(
                        "text-left rounded-2xl p-4 border transition-all cursor-pointer",
                        active
                          ? "bg-[#1B4332] text-white border-[#1B4332] shadow-sm"
                          : "bg-[#F8F5EC]/70 text-[#1B4332] border-[#1B4332]/15 hover:bg-[#D8F3DC]/40"
                      )}
                    >
                      <p className="font-sans text-sm font-bold">{cat.label}</p>
                      <p
                        className={cn(
                          "text-xs mt-1 leading-relaxed",
                          active ? "text-[#D8F3DC]/90" : "text-[#1F2937]/70"
                        )}
                      >
                        {cat.subtitle}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!editId && selectedCategory === "Artisan & Handicraft Business" ? (
            <ArtisanBusinessForm />
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              className="rounded-3xl bg-white p-6 sm:p-8 border border-[#1B4332]/10 shadow-sm space-y-5 max-w-3xl"
            >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.nameLabel}
              </label>
              <Input
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                placeholder={activeCategoryConfig.namePlaceholder}
                disabled={submitting}
              />
              {errors.farmName && (
                <p className="text-xs text-red-600 mt-1">{errors.farmName}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.areaLabel}
              </label>
              <Input
                type="number"
                step="0.01"
                value={landArea}
                onChange={(e) => setLandArea(e.target.value)}
                placeholder="12.5"
                disabled={submitting}
              />
              {errors.landArea && (
                <p className="text-xs text-red-600 mt-1">{errors.landArea}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Land Area Unit *
              </label>
              <select
                value={landAreaUnit}
                onChange={(e) =>
                  setLandAreaUnit(e.target.value as LandAreaUnit)
                }
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="Acre">Acre</option>
                <option value="Hectare">Hectare</option>
                <option value="Bigha">Bigha</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                State *
              </label>
              <Input
                value={state}
                onChange={(e) => setState(e.target.value)}
                placeholder="Karnataka"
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
                placeholder="Kodagu"
                disabled={submitting}
              />
              {errors.district && (
                <p className="text-xs text-red-600 mt-1">{errors.district}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Village *
              </label>
              <Input
                value={village}
                onChange={(e) => setVillage(e.target.value)}
                placeholder="Madikeri"
                disabled={submitting}
              />
              {errors.village && (
                <p className="text-xs text-red-600 mt-1">{errors.village}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Complete Farm Address *
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Survey number, road name, landmark..."
                className="w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] p-3.5 text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#52B788]"
                disabled={submitting}
              />
              {errors.address && (
                <p className="text-xs text-red-600 mt-1">{errors.address}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                Farming Type *
              </label>
              <select
                value={farmingType}
                onChange={(e) =>
                  setFarmingType(e.target.value as "Organic" | "Conventional")
                }
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                <option value="Organic">Organic</option>
                <option value="Conventional">Conventional</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.primaryTypeLabel}
              </label>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                {!activeCategoryConfig.primaryTypeOptions.includes(soilType) &&
                  soilType && <option value={soilType}>{soilType}</option>}
                {activeCategoryConfig.primaryTypeOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.systemLabel}
              </label>
              <select
                value={irrigationType}
                onChange={(e) => setIrrigationType(e.target.value)}
                disabled={submitting}
                className="h-11 w-full rounded-2xl border border-[#1B4332]/15 bg-[#F8F5EC] px-4 text-sm text-[#1F2937]"
              >
                {!activeCategoryConfig.systemOptions.includes(irrigationType) &&
                  irrigationType && (
                    <option value={irrigationType}>{irrigationType}</option>
                  )}
                {activeCategoryConfig.systemOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.waterSourcesLabel}
              </label>
              <Input
                value={waterSources}
                onChange={(e) => setWaterSources(e.target.value)}
                placeholder={activeCategoryConfig.waterSourcesPlaceholder}
                disabled={submitting}
              />
              {errors.waterSources && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.waterSources}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#A47148] mb-1.5">
                {activeCategoryConfig.produceLabel}
              </label>
              <Input
                value={cultivatedCrops}
                onChange={(e) => setCultivatedCrops(e.target.value)}
                placeholder={activeCategoryConfig.producePlaceholder}
                disabled={submitting}
              />
              {errors.cultivatedCrops && (
                <p className="text-xs text-red-600 mt-1">
                  {errors.cultivatedCrops}
                </p>
              )}
            </div>
          </div>

          <ImageUploadField
            label="Farm Images"
            multiple
            maxFiles={6}
            files={files}
            existingUrls={existingImages}
            onChange={setFiles}
            onRemoveExisting={
              editId
                ? (url) =>
                    setExistingImages((prev) =>
                      prev.filter((item) => item !== url)
                    )
                : undefined
            }
          />

          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Submitting...</span>
              </>
            ) : (
              <>
                <Sprout className="h-4 w-4" />
                <span>
                  {editId ? "Update Farm" : activeCategoryConfig.submitLabel}
                </span>
              </>
            )}
          </Button>
            </form>
          )}
        </div>
      )}
    </DashboardShell>
  );
}

export default function AddFarmPage() {
  return (
    <ProtectedRoute allowedRoles={["farmer"]}>
      <Suspense fallback={<div className="pt-28 text-center text-sm">Loading...</div>}>
        <AddFarmFormContent />
      </Suspense>
    </ProtectedRoute>
  );
}
