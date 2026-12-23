const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { CropListing } = require("../models/CropListing");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

async function requireFarmerProfile(userId) {
  const profile = await FarmerProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(
      400,
      "Please complete your farmer profile before publishing crop listings."
    );
  }
  return profile;
}

const createCropListing = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const data = req.validatedBody;

  const farm = await Farm.findById(data.farmId);
  if (!farm) {
    throw new ApiError(404, "Selected farm does not exist.");
  }

  if (farm.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only publish crop listings from your own registered farms."
    );
  }

  const uploadedImages = (req.files || []).map(
    (file) => `/uploads/${file.filename}`
  );

  // Farmers cannot self-approve listings
  const safeStatus =
    data.listingStatus === "Draft" ? "Draft" : "Pending Approval";

  const crop = await CropListing.create({
    farmerId: profile._id,
    farmId: farm._id,
    cropName: data.cropName,
    category: data.category,
    quantity: data.quantity,
    quantityUnit: data.quantityUnit,
    expectedPrice: data.expectedPrice,
    priceUnit: data.priceUnit,
    quality: data.quality,
    harvestDate: data.harvestDate,
    availabilityDate: data.availabilityDate,
    description: data.description,
    images: uploadedImages,
    listingStatus: safeStatus,
  });

  res.status(201).json({
    success: true,
    message:
      safeStatus === "Draft"
        ? "Crop listing saved as draft."
        : "Crop listing submitted for admin approval.",
    crop: crop.toJSON(),
  });
});

const getMyCropListings = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(200).json({
      success: true,
      crops: [],
    });
  }

  const query = { farmerId: profile._id };
  if (req.query.status && req.query.status !== "all") {
    query.listingStatus = req.query.status;
  }

  const crops = await CropListing.find(query)
    .populate("farmId", "farmName location.state location.district location.village")
    .sort({ createdAt: -1 });

  return res.status(200).json({
    success: true,
    crops: crops.map((c) => c.toJSON()),
  });
});

const getApprovedMarketplaceCrops = asyncHandler(async (req, res) => {
  const query = { listingStatus: "Approved" };
  if (req.query.category && req.query.category !== "all") {
    query.category = req.query.category;
  }

  // Never expose sensitive farmer contact fields publicly
  const crops = await CropListing.find(query)
    .populate("farmId", "farmName location.state location.district")
    .populate("farmerId", "fullName state district")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    crops: crops.map((c) => c.toJSON()),
  });
});

const getCropById = asyncHandler(async (req, res) => {
  const crop = await CropListing.findById(req.params.id).populate(
    "farmId",
    "farmName location.state location.district"
  );

  if (!crop) {
    throw new ApiError(404, "Crop listing not found.");
  }

  // Only approved listings are visible to buyers/non-owners
  if (crop.listingStatus === "Approved") {
    return res.status(200).json({ success: true, crop: crop.toJSON() });
  }

  if (req.user.role === "admin") {
    return res.status(200).json({ success: true, crop: crop.toJSON() });
  }

  if (req.user.role === "farmer") {
    const profile = await requireFarmerProfile(req.user._id);
    if (crop.farmerId.toString() === profile._id.toString()) {
      return res.status(200).json({ success: true, crop: crop.toJSON() });
    }
  }

  throw new ApiError(
    403,
    "This crop listing is not approved for public viewing."
  );
});

const updateCropListing = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const crop = await CropListing.findById(req.params.id);

  if (!crop) {
    throw new ApiError(404, "Crop listing not found.");
  }

  if (crop.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only edit your own crop listings."
    );
  }

  const data = req.validatedBody;
  if (data.farmId) {
    const farm = await Farm.findById(data.farmId);
    if (!farm || farm.farmerId.toString() !== profile._id.toString()) {
      throw new ApiError(403, "Invalid farm selection.");
    }
    crop.farmId = farm._id;
  }

  if (data.cropName !== undefined) crop.cropName = data.cropName;
  if (data.category !== undefined) crop.category = data.category;
  if (data.quantity !== undefined) crop.quantity = data.quantity;
  if (data.quantityUnit !== undefined) crop.quantityUnit = data.quantityUnit;
  if (data.expectedPrice !== undefined)
    crop.expectedPrice = data.expectedPrice;
  if (data.priceUnit !== undefined) crop.priceUnit = data.priceUnit;
  if (data.quality !== undefined) crop.quality = data.quality;
  if (data.harvestDate !== undefined) crop.harvestDate = data.harvestDate;
  if (data.availabilityDate !== undefined)
    crop.availabilityDate = data.availabilityDate;
  if (data.description !== undefined) crop.description = data.description;

  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => `/uploads/${file.filename}`);
    crop.images = [...crop.images, ...newImages].slice(0, 6);
  }

  if (data.listingStatus === "Sold Out") {
    crop.listingStatus = "Sold Out";
  } else if (data.listingStatus === "Draft") {
    crop.listingStatus = "Draft";
  } else {
    crop.listingStatus = "Pending Approval";
    crop.rejectionReason = "";
  }

  await crop.save();

  res.status(200).json({
    success: true,
    message: "Crop listing updated successfully.",
    crop: crop.toJSON(),
  });
});

const deleteCropListing = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const crop = await CropListing.findById(req.params.id);

  if (!crop) {
    throw new ApiError(404, "Crop listing not found.");
  }

  if (crop.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only delete your own crop listings."
    );
  }

  await crop.deleteOne();

  res.status(200).json({
    success: true,
    message: "Crop listing deleted successfully.",
  });
});

module.exports = {
  createCropListing,
  getMyCropListings,
  getApprovedMarketplaceCrops,
  getCropById,
  updateCropListing,
  deleteCropListing,
};
