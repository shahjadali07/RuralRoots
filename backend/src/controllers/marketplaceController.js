const mongoose = require("mongoose");
const { Farm } = require("../models/Farm");
const { ArtisanBusiness } = require("../models/ArtisanBusiness");
const { CropListing } = require("../models/CropListing");
const { Stay } = require("../models/Stay");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

function normalizeFarmListing(farm, crops = []) {
  const businessType = farm.businessCategory || "Agricultural Farm";
  const prices = crops.map((c) => c.expectedPrice).filter((p) => p >= 0);
  const minPrice = prices.length ? Math.min(...prices) : null;
  const maxPrice = prices.length ? Math.max(...prices) : null;

  const experiencesByType = {
    "Agricultural Farm": ["Farm Stay", "Crop Harvesting", "Organic Farming Tour"],
    "Dairy Farm": ["Dairy Experience", "A2 Milking Demo", "Farm Stay"],
    "Poultry Farm": ["Free-Range Poultry Tour", "Farm-to-Table Experience"],
    Fishery: ["Fishing Experience", "Aquaculture Learning Tour"],
    "Sericulture Farm": ["Silk Production Experience", "Mulberry & Cocoon Tour"],
  };

  return {
    _id: farm._id.toString(),
    entityType: "Farm",
    businessType,
    businessName: farm.farmName,
    coverImage: farm.farmImages?.[0] || "",
    images: farm.farmImages || [],
    location: {
      state: farm.location?.state || "",
      district: farm.location?.district || "",
      villageOrCity: farm.location?.village || "",
    },
    shortDescription:
      farm.description ||
      `${businessType} in ${farm.location?.district || ""}, ${farm.location?.state || ""} cultivating ${(farm.cultivatedCrops || []).slice(0, 3).join(", ")}.`,
    priceRange:
      minPrice !== null ? { min: minPrice, max: maxPrice ?? minPrice } : null,
    experiences: experiencesByType[businessType] || ["Rural Farm Experience"],
    details: {
      landArea: farm.landArea,
      landAreaUnit: farm.landAreaUnit,
      soilType: farm.soilType,
      farmingType: farm.farmingType,
      irrigationType: farm.irrigationType,
      waterSources: farm.waterSources || [],
      cultivatedCrops: farm.cultivatedCrops || [],
      farmingPractices: farm.farmingPractices || {},
      availableProduce: crops,
    },
    createdAt: farm.createdAt,
  };
}

function normalizeArtisanListing(biz) {
  return {
    _id: biz._id.toString(),
    entityType: "ArtisanBusiness",
    businessType: biz.businessCategory || "Artisan & Handicraft Business",
    businessName: biz.businessName,
    coverImage:
      biz.productImages?.[0] ||
      biz.workshopImages?.[0] ||
      biz.processImages?.[0] ||
      biz.businessLogo ||
      "",
    images: [
      ...(biz.productImages || []),
      ...(biz.workshopImages || []),
      ...(biz.processImages || []),
    ],
    location: {
      state: biz.location?.state || "",
      district: biz.location?.district || "",
      villageOrCity: biz.location?.villageOrCity || "",
    },
    shortDescription: biz.businessDescription,
    priceRange: {
      min: biz.minPrice,
      max: biz.maxPrice,
    },
    experiences: [
      "Artisan Workshop Experience",
      ...(biz.traditionalHandloomAvailable ? ["Traditional Craft Demo"] : []),
      ...(biz.customOrdersAvailable ? ["Custom Order Consultation"] : []),
    ],
    details: {
      ownerName: biz.ownerName,
      establishmentYear: biz.establishmentYear,
      businessLogo: biz.businessLogo || "",
      productCategories: biz.productCategories || [],
      products: biz.products || [],
      materialsUsed: biz.materialsUsed || [],
      monthlyCapacity: biz.monthlyCapacity,
      productionUnit: biz.productionUnit || "Pieces",
      minPrice: biz.minPrice,
      maxPrice: biz.maxPrice,
      customOrdersAvailable: biz.customOrdersAvailable,
      workshopName: biz.workshopName || "",
      workshopSize: biz.workshopSize || "",
      numberOfArtisans: biz.numberOfArtisans,
      traditionalHandloomAvailable: biz.traditionalHandloomAvailable,
      traditionalToolsUsed: biz.traditionalToolsUsed || [],
      workshopDescription: biz.workshopDescription,
      manufacturingProcess: biz.manufacturingProcess,
      yearsOfExperience: biz.yearsOfExperience,
      workshopImages: biz.workshopImages || [],
      productImages: biz.productImages || [],
      processImages: biz.processImages || [],
    },
    createdAt: biz.createdAt,
  };
}

// GET /api/marketplace/listings
const getMarketplaceListings = asyncHandler(async (req, res) => {
  const {
    category = "all",
    artisanCategory = "all",
    state = "all",
    district = "all",
    search = "",
    minPrice = "",
    maxPrice = "",
    page = 1,
    limit = 12,
  } = req.query;

  const [approvedFarms, approvedArtisans, approvedCrops] = await Promise.all([
    Farm.find({ verificationStatus: "Approved" })
      .select("-reviewedBy -rejectionReason -modificationNote")
      .sort({ createdAt: -1 })
      .lean(),
    ArtisanBusiness.find({ verificationStatus: "Approved" })
      .select("-reviewedBy -rejectionReason -ownerId")
      .sort({ createdAt: -1 })
      .lean(),
    CropListing.find({ listingStatus: "Approved" })
      .select(
        "farmId cropName category quantity quantityUnit expectedPrice priceUnit quality availabilityDate images"
      )
      .lean(),
  ]);

  const cropsByFarm = new Map();
  for (const crop of approvedCrops) {
    const key = crop.farmId.toString();
    if (!cropsByFarm.has(key)) cropsByFarm.set(key, []);
    cropsByFarm.get(key).push(crop);
  }

  let listings = [
    ...approvedFarms.map((f) =>
      normalizeFarmListing(f, cropsByFarm.get(f._id.toString()) || [])
    ),
    ...approvedArtisans.map((b) => normalizeArtisanListing(b)),
  ];

  // Collect metadata from all approved listings
  const states = [
    ...new Set(listings.map((l) => l.location.state).filter(Boolean)),
  ].sort();
  const districts = [
    ...new Set(listings.map((l) => l.location.district).filter(Boolean)),
  ].sort();

  // Category filter
  if (category && category !== "all") {
    const catLower = String(category).trim().toLowerCase();
    if (
      catLower === "artisan & handicraft business" ||
      catLower === "handloom & artisan business"
    ) {
      listings = listings.filter((l) => l.entityType === "ArtisanBusiness");
    } else {
      listings = listings.filter(
        (l) => l.businessType.toLowerCase() === catLower
      );
    }
  }

  // Artisan craft sub-category filter
  if (artisanCategory && artisanCategory !== "all") {
    const subLower = String(artisanCategory).trim().toLowerCase();
    listings = listings.filter(
      (l) =>
        l.entityType === "ArtisanBusiness" &&
        Array.isArray(l.details.productCategories) &&
        l.details.productCategories.some((c) => c.toLowerCase() === subLower)
    );
  }

  // State & District filters
  if (state && state !== "all") {
    const sLower = String(state).trim().toLowerCase();
    listings = listings.filter(
      (l) => l.location.state.toLowerCase() === sLower
    );
  }
  if (district && district !== "all") {
    const dLower = String(district).trim().toLowerCase();
    listings = listings.filter(
      (l) => l.location.district.toLowerCase() === dLower
    );
  }

  // Price filter
  const minP = minPrice !== "" ? Number(minPrice) : null;
  const maxP = maxPrice !== "" ? Number(maxPrice) : null;
  if (minP !== null && !Number.isNaN(minP)) {
    listings = listings.filter(
      (l) => l.priceRange && l.priceRange.max >= minP
    );
  }
  if (maxP !== null && !Number.isNaN(maxP)) {
    listings = listings.filter(
      (l) => l.priceRange && l.priceRange.min <= maxP
    );
  }

  // Search filter
  const q = String(search).trim().toLowerCase();
  if (q) {
    listings = listings.filter((l) => {
      const textParts = [
        l.businessName,
        l.businessType,
        l.shortDescription,
        l.location.state,
        l.location.district,
        l.location.villageOrCity,
        ...(l.experiences || []),
        ...(l.details.cultivatedCrops || []),
        ...(l.details.productCategories || []),
        ...(l.details.materialsUsed || []),
        ...(Array.isArray(l.details.products)
          ? l.details.products.flatMap((p) => [p.name, p.description])
          : []),
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      return textParts.some((t) => t.includes(q));
    });
  }

  listings.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const total = listings.length;
  const totalPages = Math.max(1, Math.ceil(total / limitNum));
  const safePage = Math.min(pageNum, totalPages);
  const paged = listings.slice((safePage - 1) * limitNum, safePage * limitNum);

  res.status(200).json({
    success: true,
    listings: paged,
    filters: {
      states,
      districts,
    },
    pagination: {
      total,
      page: safePage,
      limit: limitNum,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  });
});

// GET /api/marketplace/listings/:id
const getMarketplaceListingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid listing identifier.");
  }

  const farm = await Farm.findById(id)
    .select("-reviewedBy -rejectionReason -modificationNote")
    .lean();

  if (farm) {
    if (farm.verificationStatus !== "Approved") {
      throw new ApiError(403, "This listing is not verified for public viewing.");
    }
    const [crops, stays] = await Promise.all([
      CropListing.find({ farmId: farm._id, listingStatus: "Approved" })
        .select(
          "cropName category quantity quantityUnit expectedPrice priceUnit quality availabilityDate images description"
        )
        .lean(),
      Stay.find({ farmId: farm._id, isAvailable: true })
        .sort({ pricePerNight: 1 })
        .lean(),
    ]);

    const normalized = normalizeFarmListing(farm, crops);
    normalized.details.availableStays = stays;
    return res.status(200).json({
      success: true,
      listing: normalized,
    });
  }

  const artisan = await ArtisanBusiness.findById(id)
    .select("-reviewedBy -rejectionReason -ownerId")
    .lean();

  if (artisan) {
    if (artisan.verificationStatus !== "Approved") {
      throw new ApiError(403, "This listing is not verified for public viewing.");
    }
    return res.status(200).json({
      success: true,
      listing: normalizeArtisanListing(artisan),
    });
  }

  throw new ApiError(404, "Marketplace listing not found.");
});

module.exports = {
  getMarketplaceListings,
  getMarketplaceListingById,
};
