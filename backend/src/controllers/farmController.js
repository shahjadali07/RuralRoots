const mongoose = require("mongoose");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { CropListing } = require("../models/CropListing");
const { Product } = require("../models/Product");
const { FavouriteFarm } = require("../models/FavouriteFarm");
const { FarmReview } = require("../models/FarmReview");
const { FarmInquiry } = require("../models/FarmInquiry");
const { SearchEvent } = require("../models/SearchEvent");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  syncFarmApplication,
  removeApplicationForBusiness,
} = require("../services/applicationSyncService");

async function requireFarmerProfile(userId) {
  const profile = await FarmerProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(
      400,
      "Please complete your farmer profile before registering or managing farms."
    );
  }
  return profile;
}

function toAcres(landArea, unit) {
  if (unit === "Hectare") return landArea * 2.47105;
  if (unit === "Bigha") return landArea * 0.62;
  return landArea;
}

function matchesFarmSize(acres, farmSize) {
  if (!farmSize || farmSize === "all") return true;
  if (farmSize === "small") return acres < 5;
  if (farmSize === "medium") return acres >= 5 && acres <= 20;
  if (farmSize === "large") return acres > 20;
  return true;
}

function parseOptionalNumber(val, fieldName) {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative number.`);
  }
  return num;
}

async function queryPublicFarms(rawQuery) {
  const search = String(rawQuery.search ?? rawQuery.q ?? "").trim();
  const state = String(rawQuery.state ?? "").trim();
  const district = String(rawQuery.district ?? "").trim();
  const village = String(rawQuery.village ?? "").trim();
  const category = String(rawQuery.category ?? "").trim();
  const farmingType = String(rawQuery.farmingType ?? "all").trim();
  const farmSize = String(rawQuery.farmSize ?? "all").toLowerCase().trim();
  const availableOnly = String(rawQuery.availableOnly ?? "false") === "true";
  const verifiedOnly = String(rawQuery.verifiedOnly ?? "true") !== "false";
  const sort = String(rawQuery.sort ?? "recent").trim();

  const minPrice = parseOptionalNumber(rawQuery.minPrice, "minPrice");
  const maxPrice = parseOptionalNumber(rawQuery.maxPrice, "maxPrice");
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new ApiError(400, "minPrice cannot be greater than maxPrice.");
  }

  const page = Math.max(1, parseInt(rawQuery.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(rawQuery.limit, 10) || 9));

  const validFarmSizes = new Set(["all", "small", "medium", "large"]);
  if (!validFarmSizes.has(farmSize)) {
    throw new ApiError(400, "Invalid farmSize filter.");
  }

  const validSorts = new Set([
    "recent",
    "price_asc",
    "price_desc",
    "size_desc",
    "alpha",
  ]);
  if (!validSorts.has(sort)) {
    throw new ApiError(400, "Invalid sort option.");
  }

  // Build base MongoDB filter on Farm: only Approved farms are publicly discoverable
  const farmQuery = {
    verificationStatus: "Approved",
  };

  if (state && state !== "all") {
    farmQuery["location.state"] = new RegExp(`^${escapeRegex(state)}$`, "i");
  }
  if (district && district !== "all") {
    farmQuery["location.district"] = new RegExp(
      `^${escapeRegex(district)}$`,
      "i"
    );
  }
  if (village && village !== "all") {
    farmQuery["location.village"] = new RegExp(
      `^${escapeRegex(village)}$`,
      "i"
    );
  }
  if (farmingType && farmingType !== "all") {
    if (!["Organic", "Conventional"].includes(farmingType)) {
      throw new ApiError(400, "farmingType must be Organic or Conventional.");
    }
    farmQuery.farmingType = farmingType;
  }

  const [farms, approvedCrops] = await Promise.all([
    Farm.find(farmQuery)
      .populate("farmerId", "fullName state district village")
      .sort({ createdAt: -1 })
      .lean(),
    CropListing.find({ listingStatus: "Approved" })
      .select(
        "farmId cropName category quantity quantityUnit expectedPrice priceUnit quality availabilityDate images"
      )
      .lean(),
  ]);

  const cropsByFarmId = new Map();
  for (const crop of approvedCrops) {
    const key = crop.farmId.toString();
    if (!cropsByFarmId.has(key)) cropsByFarmId.set(key, []);
    cropsByFarmId.get(key).push(crop);
  }

  const now = new Date();
  const searchLower = search.toLowerCase();
  const categoryLower = category.toLowerCase();

  let enriched = farms.map((farm) => {
    const produce = cropsByFarmId.get(farm._id.toString()) || [];
    const prices = produce.map((p) => p.expectedPrice);
    const minProducePrice = prices.length ? Math.min(...prices) : null;
    const maxProducePrice = prices.length ? Math.max(...prices) : null;
    const availableProduce = produce.filter(
      (p) => p.quantity > 0 && new Date(p.availabilityDate) <= now
    );
    const normalizedAcres = Number(
      toAcres(farm.landArea, farm.landAreaUnit).toFixed(2)
    );

    return {
      ...farm,
      farmerName: farm.farmerId?.fullName || "Verified Farmer",
      availableProduce: produce,
      availableNowCount: availableProduce.length,
      minProducePrice,
      maxProducePrice,
      normalizedAcres,
    };
  });

  // Apply search, category, price, availability, and farmSize filters
  enriched = enriched.filter((farm) => {
    if (!matchesFarmSize(farm.normalizedAcres, farmSize)) {
      return false;
    }

    if (availableOnly && farm.availableNowCount === 0) {
      return false;
    }

    if (category && category !== "all") {
      const hasCat = farm.availableProduce.some(
        (c) => c.category.toLowerCase() === categoryLower
      );
      if (!hasCat) return false;
    }

    if (minPrice !== null || maxPrice !== null) {
      if (farm.availableProduce.length === 0) return false;
      const matchesPrice = farm.availableProduce.some((c) => {
        if (minPrice !== null && c.expectedPrice < minPrice) return false;
        if (maxPrice !== null && c.expectedPrice > maxPrice) return false;
        return true;
      });
      if (!matchesPrice) return false;
    }

    if (searchLower) {
      const haystacks = [
        farm.farmName,
        farm.farmerName,
        farm.location?.state,
        farm.location?.district,
        farm.location?.village,
        ...(farm.cultivatedCrops || []),
        ...farm.availableProduce.flatMap((c) => [c.cropName, c.category]),
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());

      if (!haystacks.some((text) => text.includes(searchLower))) {
        return false;
      }
    }

    return true;
  });

  // Sorting
  enriched.sort((a, b) => {
    switch (sort) {
      case "price_asc": {
        const pa = a.minProducePrice ?? Number.MAX_SAFE_INTEGER;
        const pb = b.minProducePrice ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      }
      case "price_desc": {
        const pa = a.maxProducePrice ?? -1;
        const pb = b.maxProducePrice ?? -1;
        return pb - pa;
      }
      case "size_desc":
        return b.normalizedAcres - a.normalizedAcres;
      case "alpha":
        return a.farmName.localeCompare(b.farmName);
      case "recent":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const total = enriched.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const items = enriched.slice(start, start + limit);

  return {
    farms: items,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const getPublicFarms = asyncHandler(async (req, res) => {
  const result = await queryPublicFarms(req.query);
  const { search = "", state = "", district = "", village = "", farmingType = "", category = "" } = req.query || {};
  const dest = [village, district, state]
    .find((v) => v && v !== "all") || String(search || "").trim();
  if (dest || String(search || "").trim()) {
    SearchEvent.create({
      query: String(search || "").trim().toLowerCase(),
      destination: String(dest).trim(),
      farmingType: farmingType !== "all" ? String(farmingType) : "",
      category: category !== "all" ? String(category) : "",
      resultsCount: result.pagination?.total || 0,
      source: "explore",
    }).catch(() => {});
  }
  res.status(200).json({
    success: true,
    ...result,
  });
});

const searchFarms = asyncHandler(async (req, res) => {
  const result = await queryPublicFarms(req.query);
  const { search = "", state = "", district = "", village = "" } = req.query || {};
  const dest = [village, district, state]
    .find((v) => v && v !== "all") || String(search || "").trim();
  if (dest) {
    SearchEvent.create({
      query: String(search || "").trim().toLowerCase(),
      destination: String(dest).trim(),
      resultsCount: result.pagination?.total || 0,
      source: "explore",
    }).catch(() => {});
  }
  res.status(200).json({
    success: true,
    ...result,
  });
});

const getFarmFilters = asyncHandler(async (_req, res) => {
  const [farms, crops] = await Promise.all([
    Farm.find({ verificationStatus: "Approved" })
      .select("location farmingType")
      .lean(),
    CropListing.find({ listingStatus: "Approved" })
      .select("expectedPrice category")
      .lean(),
  ]);

  const states = [...new Set(farms.map((f) => f.location?.state).filter(Boolean))].sort();
  const districts = [...new Set(farms.map((f) => f.location?.district).filter(Boolean))].sort();
  const villages = [...new Set(farms.map((f) => f.location?.village).filter(Boolean))].sort();

  const prices = crops.map((c) => c.expectedPrice);
  const priceRange = {
    min: prices.length ? Math.min(...prices) : 0,
    max: prices.length ? Math.max(...prices) : 0,
  };

  res.status(200).json({
    success: true,
    filters: {
      states,
      districts,
      villages,
      farmingTypes: ["Organic", "Conventional"],
      farmSizes: [
        { id: "small", label: "Small (< 5 Acres)" },
        { id: "medium", label: "Medium (5 – 20 Acres)" },
        { id: "large", label: "Large (> 20 Acres)" },
      ],
      priceRange,
    },
  });
});

const getFarmCategories = asyncHandler(async (_req, res) => {
  const categories = await CropListing.aggregate([
    { $match: { listingStatus: "Approved" } },
    { $group: { _id: "$category", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    categories: categories.map((c) => ({
      name: c._id,
      count: c.count,
    })),
  });
});

const createFarm = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const data = req.validatedBody;

  const uploadedImages = (req.files || []).map(
    (file) => `/uploads/${file.filename}`
  );

  const farm = await Farm.create({
    farmerId: profile._id,
    farmName: data.farmName,
    businessCategory: data.businessCategory || "Agricultural Farm",
    description: data.description || "",
    landArea: data.landArea,
    landAreaUnit: data.landAreaUnit,
    location: {
      state: data.state,
      district: data.district,
      village: data.village,
      address: data.address,
    },
    soilType: data.soilType,
    farmingType: data.farmingType || "Organic",
    irrigationType: data.irrigationType,
    waterSources: data.waterSources,
    cultivatedCrops: data.cultivatedCrops,
    farmImages: uploadedImages,
    farmingPractices: {
      organicPractices: data.organicPractices || "",
      fertilizerUsage: data.fertilizerUsage || "",
      harvestingMethods: data.harvestingMethods || "",
      certifications: data.certifications || "",
      sustainabilityPractices: data.sustainabilityPractices || "",
    },
    verificationStatus: "Pending",
  });

  await syncFarmApplication(farm, req.user);

  res.status(201).json({
    success: true,
    message: "Farm registered and submitted for admin verification.",
    farm: farm.toJSON(),
  });
});

const getMyFarms = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(200).json({
      success: true,
      farms: [],
      profileCompleted: false,
    });
  }

  const farms = await Farm.find({ farmerId: profile._id }).sort({
    createdAt: -1,
  });

  return res.status(200).json({
    success: true,
    farms: farms.map((f) => f.toJSON()),
    profileCompleted: profile.profileCompleted,
  });
});

async function findAuthorizedFarmOrThrow(farmId, user) {
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const farm = await Farm.findById(farmId)
    .populate({
      path: "farmerId",
      select: "fullName profileImage mobileNumber email state district village profileCompleted userId",
      populate: { path: "userId", select: "isVerified" },
    })
    .lean();

  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  if (farm.verificationStatus === "Approved") {
    return farm;
  }

  if (!user) {
    throw new ApiError(403, "This farm is not verified for public viewing.");
  }

  if (user.role === "admin") {
    return farm;
  }

  if (user.role === "farmer") {
    const profile = await FarmerProfile.findOne({ userId: user._id });
    if (profile && farm.farmerId._id.toString() === profile._id.toString()) {
      return farm;
    }
  }

  throw new ApiError(403, "You are not authorized to view this farm.");
}

const getFarmById = asyncHandler(async (req, res) => {
  const farmId = req.params.id;
  const farm = await findAuthorizedFarmOrThrow(farmId, req.user);

  const [approvedProduce, favouriteDoc] = await Promise.all([
    CropListing.find({
      farmId: farm._id,
      listingStatus: "Approved",
    })
      .select(
        "cropName category quantity quantityUnit expectedPrice priceUnit quality harvestDate availabilityDate description images listingStatus"
      )
      .sort({ createdAt: -1 })
      .lean(),
    req.user
      ? FavouriteFarm.findOne({ userId: req.user._id, farmId: farm._id }).lean()
      : Promise.resolve(null),
  ]);

  const farmer = farm.farmerId || {};
  const sanitizedFarmer = {
    _id: farmer._id,
    fullName: farmer.fullName || "Verified Farmer",
    profileImage: farmer.profileImage || "",
    state: farmer.state || farm.location?.state || "",
    district: farmer.district || farm.location?.district || "",
    village: farmer.village || farm.location?.village || "",
    isVerified: Boolean(farmer.userId?.isVerified && farmer.profileCompleted),
    // Contact details only exposed to authenticated users
    ...(req.user
      ? {
          mobileNumber: farmer.mobileNumber || "",
          email: farmer.email || "",
        }
      : {}),
  };

  const farmPayload = {
    ...farm,
    farmerId: sanitizedFarmer,
    farmerName: sanitizedFarmer.fullName,
    availableProduce: approvedProduce,
    isFavourited: Boolean(favouriteDoc),
  };

  return res.status(200).json({ success: true, farm: farmPayload });
});

const getFarmProducts = asyncHandler(async (req, res) => {
  const farm = await findAuthorizedFarmOrThrow(req.params.id, req.user);
  const [crops, produceProducts] = await Promise.all([
    CropListing.find({
      farmId: farm._id,
      listingStatus: "Approved",
    })
      .select(
        "cropName category quantity quantityUnit expectedPrice priceUnit quality harvestDate availabilityDate description images listingStatus createdAt"
      )
      .sort({ createdAt: -1 })
      .lean(),
    Product.find({ farmId: farm._id })
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    products: crops,
    produceProducts,
  });
});

const getFarmReviews = asyncHandler(async (req, res) => {
  const farm = await findAuthorizedFarmOrThrow(req.params.id, req.user);
  const reviews = await FarmReview.find({ farmId: farm._id })
    .sort({ createdAt: -1 })
    .lean();

  const totalReviews = reviews.length;
  const averageRating = totalReviews
    ? Number(
        (
          reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
        ).toFixed(1)
      )
    : 0;

  res.status(200).json({
    success: true,
    reviews,
    summary: { averageRating, totalReviews },
  });
});

const createFarmReview = asyncHandler(async (req, res) => {
  const farm = await findAuthorizedFarmOrThrow(req.params.id, req.user);
  const { rating, comment } = req.validatedBody;

  const review = await FarmReview.create({
    farmId: farm._id,
    userId: req.user._id,
    reviewerName: req.user.name,
    rating,
    comment,
  });

  res.status(201).json({
    success: true,
    message: "Review added successfully.",
    review: review.toJSON(),
  });
});

const addFavouriteFarm = asyncHandler(async (req, res) => {
  const farmId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const farm = await Farm.findById(farmId).lean();
  if (!farm || farm.verificationStatus !== "Approved") {
    throw new ApiError(404, "Approved farm not found.");
  }

  const existing = await FavouriteFarm.findOne({
    userId: req.user._id,
    farmId,
  });
  if (existing) {
    throw new ApiError(409, "Farm is already in your favourites.");
  }

  await FavouriteFarm.create({
    userId: req.user._id,
    farmId,
  });

  res.status(201).json({
    success: true,
    message: "Farm added to your favourites.",
    isFavourited: true,
  });
});

const removeFavouriteFarm = asyncHandler(async (req, res) => {
  const farmId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const deleted = await FavouriteFarm.findOneAndDelete({
    userId: req.user._id,
    farmId,
  });

  if (!deleted) {
    throw new ApiError(404, "Farm was not in your favourites.");
  }

  res.status(200).json({
    success: true,
    message: "Farm removed from your favourites.",
    isFavourited: false,
  });
});

const contactFarmer = asyncHandler(async (req, res) => {
  const farm = await findAuthorizedFarmOrThrow(req.params.id, req.user);
  if (farm.verificationStatus !== "Approved") {
    throw new ApiError(403, "You can only contact verified farms.");
  }

  const inquiry = await FarmInquiry.create({
    farmId: farm._id,
    farmerId: farm.farmerId._id,
    buyerUserId: req.user._id,
    buyerName: req.user.name,
    message: req.validatedBody.message,
  });

  res.status(201).json({
    success: true,
    message: "Your inquiry has been sent to the farmer.",
    inquiry: inquiry.toJSON(),
  });
});

const updateFarm = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const farm = await Farm.findById(req.params.id);

  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  if (farm.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only edit your own registered farms.");
  }

  const data = req.validatedBody;
  if (data.farmName !== undefined) farm.farmName = data.farmName;
  if (data.businessCategory !== undefined)
    farm.businessCategory = data.businessCategory;
  if (data.landArea !== undefined) farm.landArea = data.landArea;
  if (data.landAreaUnit !== undefined) farm.landAreaUnit = data.landAreaUnit;
  if (data.state !== undefined) farm.location.state = data.state;
  if (data.district !== undefined) farm.location.district = data.district;
  if (data.village !== undefined) farm.location.village = data.village;
  if (data.address !== undefined) farm.location.address = data.address;
  if (data.soilType !== undefined) farm.soilType = data.soilType;
  if (data.farmingType !== undefined) farm.farmingType = data.farmingType;
  if (data.irrigationType !== undefined)
    farm.irrigationType = data.irrigationType;
  if (data.waterSources !== undefined) farm.waterSources = data.waterSources;
  if (data.cultivatedCrops !== undefined)
    farm.cultivatedCrops = data.cultivatedCrops;

  if (data.retainedImages !== undefined) {
    const retainedSet = new Set(data.retainedImages);
    farm.farmImages = farm.farmImages.filter((url) => retainedSet.has(url));
  }

  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => `/uploads/${file.filename}`);
    farm.farmImages = [...farm.farmImages, ...newImages].slice(0, 6);
  }

  farm.verificationStatus = "Pending";
  farm.rejectionReason = "";

  await farm.save();
  await syncFarmApplication(farm, req.user);

  res.status(200).json({
    success: true,
    message: "Farm updated and queued for verification.",
    farm: farm.toJSON(),
  });
});

const deleteFarm = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const farm = await Farm.findById(req.params.id);

  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  if (farm.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only delete your own registered farms.");
  }

  await CropListing.deleteMany({ farmId: farm._id });
  await farm.deleteOne();
  await removeApplicationForBusiness("Farm", farm._id);

  res.status(200).json({
    success: true,
    message: "Farm and associated crop listings deleted successfully.",
  });
});

module.exports = {
  getPublicFarms,
  searchFarms,
  getFarmFilters,
  getFarmCategories,
  createFarm,
  getMyFarms,
  getFarmById,
  getFarmProducts,
  getFarmReviews,
  createFarmReview,
  addFavouriteFarm,
  removeFavouriteFarm,
  contactFarmer,
  updateFarm,
  deleteFarm,
};
