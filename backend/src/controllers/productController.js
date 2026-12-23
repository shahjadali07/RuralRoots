const mongoose = require("mongoose");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Product } = require("../models/Product");
const { FarmInquiry } = require("../models/FarmInquiry");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

async function requireFarmerProfile(userId) {
  const profile = await FarmerProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(
      400,
      "Please complete your farmer profile before managing products."
    );
  }
  return profile;
}

function parseOptionalNumber(val, fieldName) {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) {
    throw new ApiError(400, `${fieldName} must be a non-negative number.`);
  }
  return num;
}

const createProduct = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const data = req.validatedBody;

  if (!mongoose.Types.ObjectId.isValid(data.farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const farm = await Farm.findById(data.farmId);
  if (!farm) {
    throw new ApiError(404, "Associated farm not found.");
  }

  if (farm.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only add products to your own registered farms."
    );
  }

  const images = (req.files || []).map((file) => `/uploads/${file.filename}`);

  const product = await Product.create({
    farmerId: profile._id,
    farmId: farm._id,
    productName: data.productName,
    description: data.description,
    category: data.category,
    images,
    quantity: data.quantity,
    unit: data.unit,
    minimumOrderQuantity: data.minimumOrderQuantity,
    expectedFutureQuantity: data.expectedFutureQuantity,
    price: data.price,
    minNegotiablePrice: data.minNegotiablePrice,
    bulkPricing: data.bulkPricing,
    qualityGrade: data.qualityGrade,
    qualityDescription: data.qualityDescription,
    organicStatus: data.organicStatus,
    certifications: data.certifications,
    harvestDate: data.harvestDate,
    availabilityDate: data.availabilityDate,
    freshnessInfo: data.freshnessInfo,
  });

  res.status(201).json({
    success: true,
    message: "Product created successfully.",
    product: product.toJSON(),
  });
});

const getProducts = asyncHandler(async (req, res) => {
  const search = String(req.query.search ?? "").trim();
  const category = String(req.query.category ?? "").trim();
  const location = String(req.query.location ?? "").trim();
  const organicStatus = String(req.query.organicStatus ?? "all").trim();
  const qualityGrade = String(req.query.qualityGrade ?? "all").trim();
  const availabilityStatus = String(
    req.query.availabilityStatus ?? "all"
  ).trim();
  const sort = String(req.query.sort ?? "recent").trim();

  const minPrice = parseOptionalNumber(req.query.minPrice, "minPrice");
  const maxPrice = parseOptionalNumber(req.query.maxPrice, "maxPrice");
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new ApiError(400, "minPrice cannot be greater than maxPrice.");
  }

  const minQuantity = parseOptionalNumber(req.query.minQuantity, "minQuantity");

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const query = {};
  if (category && category !== "all") {
    query.category = category;
  }
  if (organicStatus && organicStatus !== "all") {
    query.organicStatus = organicStatus;
  }
  if (qualityGrade && qualityGrade !== "all") {
    query.qualityGrade = qualityGrade;
  }
  if (availabilityStatus && availabilityStatus !== "all") {
    query.availabilityStatus = availabilityStatus;
  }
  if (minPrice !== null || maxPrice !== null) {
    query.price = {};
    if (minPrice !== null) query.price.$gte = minPrice;
    if (maxPrice !== null) query.price.$lte = maxPrice;
  }
  if (minQuantity !== null) {
    query.quantity = { $gte: minQuantity };
  }

  const sortMap = {
    recent: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    quantity_desc: { quantity: -1 },
  };
  const mongoSort = sortMap[sort] || sortMap.recent;

  const allMatching = await Product.find(query)
    .populate("farmId", "farmName location farmingType verificationStatus")
    .populate("farmerId", "fullName state district village profileImage")
    .sort(mongoSort)
    .lean();

  const searchLower = search.toLowerCase();
  const locationLower = location.toLowerCase();

  const filtered = allMatching.filter((item) => {
    if (locationLower) {
      const locValues = [
        item.farmId?.location?.state,
        item.farmId?.location?.district,
        item.farmId?.location?.village,
        item.farmerId?.state,
        item.farmerId?.district,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      if (!locValues.some((v) => v.includes(locationLower))) {
        return false;
      }
    }

    if (searchLower) {
      const haystacks = [
        item.productName,
        item.description,
        item.category,
        item.farmId?.farmName,
        item.farmerId?.fullName,
        item.farmId?.location?.state,
        item.farmId?.location?.district,
      ]
        .filter(Boolean)
        .map((v) => String(v).toLowerCase());
      if (!haystacks.some((v) => v.includes(searchLower))) {
        return false;
      }
    }

    return true;
  });

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const products = filtered.slice(start, start + limit);

  res.status(200).json({
    success: true,
    products,
    pagination: {
      total,
      page: safePage,
      limit,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPrevPage: safePage > 1,
    },
  });
});

const getMyProducts = asyncHandler(async (req, res) => {
  const profile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return res.status(200).json({
      success: true,
      products: [],
      performance: {
        totalProducts: 0,
        availableCount: 0,
        limitedOrOutCount: 0,
        totalViews: 0,
        totalInquiries: 0,
      },
    });
  }

  const products = await Product.find({ farmerId: profile._id })
    .populate("farmId", "farmName location")
    .sort({ createdAt: -1 })
    .lean();

  const performance = {
    totalProducts: products.length,
    availableCount: products.filter((p) => p.availabilityStatus === "Available")
      .length,
    limitedOrOutCount: products.filter(
      (p) =>
        p.availabilityStatus === "Limited Stock" ||
        p.availabilityStatus === "Out of Stock"
    ).length,
    totalViews: products.reduce((s, p) => s + (p.viewsCount || 0), 0),
    totalInquiries: products.reduce((s, p) => s + (p.inquiriesCount || 0), 0),
  };

  return res.status(200).json({
    success: true,
    products,
    performance,
  });
});

const getProductById = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product identifier.");
  }

  const product = await Product.findByIdAndUpdate(
    productId,
    { $inc: { viewsCount: 1 } },
    { new: true }
  )
    .populate("farmId", "farmName location farmingType verificationStatus")
    .populate({
      path: "farmerId",
      select: "fullName profileImage state district village mobileNumber email profileCompleted userId",
      populate: { path: "userId", select: "isVerified" },
    })
    .lean();

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  const farmer = product.farmerId || {};
  const sanitizedFarmer = {
    _id: farmer._id,
    fullName: farmer.fullName || "Verified Farmer",
    profileImage: farmer.profileImage || "",
    state: farmer.state || "",
    district: farmer.district || "",
    village: farmer.village || "",
    isVerified: Boolean(farmer.userId?.isVerified && farmer.profileCompleted),
    ...(req.user
      ? {
          mobileNumber: farmer.mobileNumber || "",
          email: farmer.email || "",
        }
      : {}),
  };

  res.status(200).json({
    success: true,
    product: {
      ...product,
      farmerId: sanitizedFarmer,
    },
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product identifier.");
  }

  const profile = await requireFarmerProfile(req.user._id);
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  if (product.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only edit your own products.");
  }

  const data = req.validatedBody;
  if (data.farmId) {
    const farm = await Farm.findById(data.farmId);
    if (!farm || farm.farmerId.toString() !== profile._id.toString()) {
      throw new ApiError(403, "Invalid farm selection.");
    }
    product.farmId = farm._id;
  }

  const updatableFields = [
    "productName",
    "description",
    "category",
    "quantity",
    "unit",
    "minimumOrderQuantity",
    "expectedFutureQuantity",
    "price",
    "minNegotiablePrice",
    "bulkPricing",
    "qualityGrade",
    "qualityDescription",
    "organicStatus",
    "certifications",
    "harvestDate",
    "availabilityDate",
    "freshnessInfo",
  ];

  for (const field of updatableFields) {
    if (data[field] !== undefined) {
      product[field] = data[field];
    }
  }

  if (req.files && req.files.length > 0) {
    const newImages = req.files.map((file) => `/uploads/${file.filename}`);
    product.images = [...product.images, ...newImages].slice(0, 6);
  }

  await product.save();

  res.status(200).json({
    success: true,
    message: "Product updated successfully.",
    product: product.toJSON(),
  });
});

const updateProductAvailability = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product identifier.");
  }

  const profile = await requireFarmerProfile(req.user._id);
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  if (product.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only update availability for your own products."
    );
  }

  const { quantity, availabilityStatus } = req.validatedBody;
  if (quantity !== undefined) {
    product.quantity = quantity;
  }
  if (availabilityStatus !== undefined) {
    product.availabilityStatus = availabilityStatus;
    product._manualAvailabilityOverride = true;
  }

  await product.save();

  res.status(200).json({
    success: true,
    message: "Product availability updated.",
    product: product.toJSON(),
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product identifier.");
  }

  const profile = await requireFarmerProfile(req.user._id);
  const product = await Product.findById(productId);

  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  if (product.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only delete your own products.");
  }

  await product.deleteOne();

  res.status(200).json({
    success: true,
    message: "Product deleted successfully.",
  });
});

const inquireProduct = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, "Invalid product identifier.");
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, "Product not found.");
  }

  await FarmInquiry.create({
    farmId: product.farmId,
    farmerId: product.farmerId,
    buyerUserId: req.user._id,
    buyerName: req.user.name,
    message: `[Product Request: ${product.productName}] ${req.validatedBody.message}`,
  });

  product.inquiriesCount = (product.inquiriesCount || 0) + 1;
  await product.save();

  res.status(201).json({
    success: true,
    message: "Product request sent to the farmer.",
  });
});

module.exports = {
  createProduct,
  getProducts,
  getMyProducts,
  getProductById,
  updateProduct,
  updateProductAvailability,
  deleteProduct,
  inquireProduct,
};
