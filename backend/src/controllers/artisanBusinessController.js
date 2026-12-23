const mongoose = require("mongoose");
const { ArtisanBusiness } = require("../models/ArtisanBusiness");
const { recordAdminLog } = require("./adminExtendedController");
const { Notification } = require("../models/Notification");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const {
  syncArtisanApplication,
  removeApplicationForBusiness,
} = require("../services/applicationSyncService");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const createArtisanBusiness = asyncHandler(async (req, res) => {
  const data = req.validatedBody;

  const existing = await ArtisanBusiness.findOne({
    ownerId: req.user._id,
    businessName: new RegExp(`^${escapeRegex(data.businessName)}$`, "i"),
  });
  if (existing) {
    throw new ApiError(
      400,
      "You have already registered an artisan business with this name."
    );
  }

  const logoFiles = req.files?.businessLogo || [];
  const workshopFiles = req.files?.workshopImages || [];
  const productFiles = req.files?.productImages || [];
  const processFiles = req.files?.processImages || [];
  const docFiles = req.files?.businessDocuments || [];

  const business = await ArtisanBusiness.create({
    ownerId: req.user._id,
    businessCategory: data.businessCategory || "Artisan & Handicraft Business",
    businessName: data.businessName,
    ownerName: data.ownerName,
    businessPhone: data.businessPhone || req.user.phone || "",
    businessDescription: data.businessDescription,
    establishmentYear: data.establishmentYear,
    location: {
      state: data.state,
      district: data.district,
      villageOrCity: data.villageOrCity,
      address: data.address,
      pincode: data.pincode,
    },
    productCategories: data.productCategories,
    products: data.products || [],
    materialsUsed: data.materialsUsed,
    monthlyCapacity: data.monthlyCapacity,
    productionUnit: data.productionUnit || "Pieces",
    minPrice: data.minPrice,
    maxPrice: data.maxPrice,
    customOrdersAvailable: data.customOrdersAvailable,
    workshopName: data.workshopName || "",
    workshopSize: data.workshopSize || "",
    numberOfArtisans: data.numberOfArtisans,
    traditionalHandloomAvailable: data.traditionalHandloomAvailable,
    traditionalToolsUsed: data.traditionalToolsUsed || [],
    workshopDescription: data.workshopDescription,
    manufacturingProcess: data.manufacturingProcess,
    yearsOfExperience: data.yearsOfExperience,
    businessLogo: logoFiles[0] ? `/uploads/${logoFiles[0].filename}` : "",
    workshopImages: workshopFiles.map((f) => `/uploads/${f.filename}`),
    productImages: productFiles.map((f) => `/uploads/${f.filename}`),
    processImages: processFiles.map((f) => `/uploads/${f.filename}`),
    businessDocuments: docFiles.map((f) => `/uploads/${f.filename}`),
    verificationStatus: "Pending",
  });

  await syncArtisanApplication(business, req.user);

  res.status(201).json({
    success: true,
    message:
      "Handloom & Artisan business registered and submitted for admin verification.",
    business: business.toJSON(),
  });
});

const getMyArtisanBusinesses = asyncHandler(async (req, res) => {
  const businesses = await ArtisanBusiness.find({ ownerId: req.user._id })
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    businesses,
  });
});

const getPublicArtisanBusinesses = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim();
  const category = String(req.query.category || "all").trim();
  const state = String(req.query.state || "all").trim();
  const customOrders = String(req.query.customOrders || "all").trim();
  const minPrice = req.query.minPrice ? Number(req.query.minPrice) : null;
  const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

  const query = {
    verificationStatus: "Approved",
  };

  if (category && category !== "all") {
    query.productCategories = category;
  }

  if (state && state !== "all") {
    query["location.state"] = new RegExp(`^${escapeRegex(state)}$`, "i");
  }

  if (customOrders === "true") {
    query.customOrdersAvailable = true;
  }

  if (minPrice !== null && !Number.isNaN(minPrice)) {
    query.maxPrice = { $gte: minPrice };
  }
  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    query.minPrice = { $lte: maxPrice };
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), "i");
    query.$or = [
      { businessName: regex },
      { ownerName: regex },
      { businessDescription: regex },
      { "location.state": regex },
      { "location.district": regex },
      { "location.villageOrCity": regex },
      { productCategories: regex },
      { materialsUsed: regex },
    ];
  }

  const [businesses, total, allApproved] = await Promise.all([
    ArtisanBusiness.find(query)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ArtisanBusiness.countDocuments(query),
    ArtisanBusiness.find({ verificationStatus: "Approved" })
      .select("location.state productCategories")
      .lean(),
  ]);

  const states = [
    ...new Set(allApproved.map((b) => b.location?.state).filter(Boolean)),
  ].sort();

  const totalPages = Math.max(1, Math.ceil(total / limit));

  res.status(200).json({
    success: true,
    businesses,
    filters: { states },
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
});

const getArtisanBusinessById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findById(id).populate(
    "ownerId",
    "name email phone"
  );

  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  if (business.verificationStatus === "Approved") {
    return res.status(200).json({
      success: true,
      business: business.toJSON(),
    });
  }

  if (!req.user) {
    throw new ApiError(
      403,
      "This artisan business is not verified for public viewing."
    );
  }

  if (
    req.user.role === "admin" ||
    business.ownerId._id.toString() === req.user._id.toString()
  ) {
    return res.status(200).json({
      success: true,
      business: business.toJSON(),
    });
  }

  throw new ApiError(403, "You are not authorized to view this business.");
});

const updateArtisanBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findById(id);
  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  if (business.ownerId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You can only edit your own registered artisan businesses."
    );
  }

  const data = req.validatedBody;
  if (data.businessName !== undefined) business.businessName = data.businessName;
  if (data.ownerName !== undefined) business.ownerName = data.ownerName;
  if (data.businessPhone !== undefined)
    business.businessPhone = data.businessPhone;
  if (data.businessDescription !== undefined)
    business.businessDescription = data.businessDescription;
  if (data.establishmentYear !== undefined)
    business.establishmentYear = data.establishmentYear;

  if (data.state !== undefined) business.location.state = data.state;
  if (data.district !== undefined) business.location.district = data.district;
  if (data.villageOrCity !== undefined)
    business.location.villageOrCity = data.villageOrCity;
  if (data.address !== undefined) business.location.address = data.address;
  if (data.pincode !== undefined) business.location.pincode = data.pincode;

  if (data.productCategories !== undefined)
    business.productCategories = data.productCategories;
  if (data.products !== undefined) business.products = data.products;
  if (data.materialsUsed !== undefined)
    business.materialsUsed = data.materialsUsed;
  if (data.monthlyCapacity !== undefined)
    business.monthlyCapacity = data.monthlyCapacity;
  if (data.productionUnit !== undefined)
    business.productionUnit = data.productionUnit;
  if (data.minPrice !== undefined) business.minPrice = data.minPrice;
  if (data.maxPrice !== undefined) business.maxPrice = data.maxPrice;
  if (data.customOrdersAvailable !== undefined)
    business.customOrdersAvailable = data.customOrdersAvailable;

  if (data.workshopName !== undefined) business.workshopName = data.workshopName;
  if (data.workshopSize !== undefined) business.workshopSize = data.workshopSize;
  if (data.numberOfArtisans !== undefined)
    business.numberOfArtisans = data.numberOfArtisans;
  if (data.traditionalHandloomAvailable !== undefined)
    business.traditionalHandloomAvailable = data.traditionalHandloomAvailable;
  if (data.traditionalToolsUsed !== undefined)
    business.traditionalToolsUsed = data.traditionalToolsUsed;
  if (data.workshopDescription !== undefined)
    business.workshopDescription = data.workshopDescription;
  if (data.manufacturingProcess !== undefined)
    business.manufacturingProcess = data.manufacturingProcess;
  if (data.yearsOfExperience !== undefined)
    business.yearsOfExperience = data.yearsOfExperience;

  if (business.maxPrice < business.minPrice) {
    throw new ApiError(
      400,
      "Maximum price must be greater than or equal to minimum price."
    );
  }

  if (data.removeBusinessLogo) {
    business.businessLogo = "";
  }
  const logoFiles = req.files?.businessLogo || [];
  if (logoFiles[0]) {
    business.businessLogo = `/uploads/${logoFiles[0].filename}`;
  }

  if (data.retainedWorkshopImages !== undefined) {
    const retainedSet = new Set(data.retainedWorkshopImages);
    business.workshopImages = business.workshopImages.filter((u) =>
      retainedSet.has(u)
    );
  }
  const workshopFiles = req.files?.workshopImages || [];
  if (workshopFiles.length > 0) {
    business.workshopImages = [
      ...business.workshopImages,
      ...workshopFiles.map((f) => `/uploads/${f.filename}`),
    ].slice(0, 6);
  }

  if (data.retainedProductImages !== undefined) {
    const retainedSet = new Set(data.retainedProductImages);
    business.productImages = business.productImages.filter((u) =>
      retainedSet.has(u)
    );
  }
  const productFiles = req.files?.productImages || [];
  if (productFiles.length > 0) {
    business.productImages = [
      ...business.productImages,
      ...productFiles.map((f) => `/uploads/${f.filename}`),
    ].slice(0, 6);
  }

  if (data.retainedProcessImages !== undefined) {
    const retainedSet = new Set(data.retainedProcessImages);
    business.processImages = business.processImages.filter((u) =>
      retainedSet.has(u)
    );
  }
  const processFiles = req.files?.processImages || [];
  if (processFiles.length > 0) {
    business.processImages = [
      ...business.processImages,
      ...processFiles.map((f) => `/uploads/${f.filename}`),
    ].slice(0, 6);
  }

  if (data.retainedBusinessDocuments !== undefined) {
    const retainedSet = new Set(data.retainedBusinessDocuments);
    business.businessDocuments = business.businessDocuments.filter((u) =>
      retainedSet.has(u)
    );
  }
  const docFiles = req.files?.businessDocuments || [];
  if (docFiles.length > 0) {
    business.businessDocuments = [
      ...business.businessDocuments,
      ...docFiles.map((f) => `/uploads/${f.filename}`),
    ].slice(0, 4);
  }

  business.verificationStatus = "Pending";
  business.rejectionReason = "";

  await business.save();
  await syncArtisanApplication(business, req.user);

  res.status(200).json({
    success: true,
    message: "Artisan business updated and queued for verification.",
    business: business.toJSON(),
  });
});

const deleteArtisanBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findById(id);
  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  if (business.ownerId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You can only delete your own registered artisan businesses."
    );
  }

  await business.deleteOne();
  await removeApplicationForBusiness("ArtisanBusiness", business._id);

  res.status(200).json({
    success: true,
    message: "Artisan business deleted successfully.",
  });
});

const contactArtisanBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findById(id);
  if (!business || business.verificationStatus !== "Approved") {
    throw new ApiError(404, "Approved artisan business not found.");
  }

  await Notification.create({
    recipientId: business.ownerId,
    recipientRole: "farmer",
    title: `New inquiry for ${business.businessName}`,
    message: `${req.user.name} sent an inquiry: "${req.validatedBody.message}"`,
    type: "inquiry",
    relatedId: business._id.toString(),
  });

  res.status(201).json({
    success: true,
    message: "Your inquiry has been sent to the artisan business.",
  });
});

// Admin endpoints
function normalizeAdminStatus(status) {
  const s = String(status || "").trim().toLowerCase();
  if (s === "pending") return "Pending";
  if (s === "approved") return "Approved";
  if (s === "rejected") return "Rejected";
  return null;
}

const getPendingArtisanBusinessesAdmin = asyncHandler(async (_req, res) => {
  const businesses = await ArtisanBusiness.find({
    verificationStatus: "Pending",
  })
    .populate("ownerId", "name email phone")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    businesses,
  });
});

const getArtisanBusinessByIdAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findById(id)
    .populate("ownerId", "name email phone")
    .populate("reviewedBy", "name email");

  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  res.status(200).json({
    success: true,
    business: business.toJSON(),
  });
});

const getAllArtisanBusinessesAdmin = asyncHandler(async (req, res) => {
  const { status = "all", search = "", page = 1, limit = 20 } = req.query;
  const query = {};
  if (status && status !== "all") {
    const normalized = normalizeAdminStatus(status);
    query.verificationStatus = normalized || status;
  }
  if (String(search).trim()) {
    const regex = new RegExp(escapeRegex(String(search).trim()), "i");
    query.$or = [
      { businessName: regex },
      { ownerName: regex },
      { "location.state": regex },
      { "location.district": regex },
      { "location.villageOrCity": regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [businesses, total] = await Promise.all([
    ArtisanBusiness.find(query)
      .populate("ownerId", "name email phone")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    ArtisanBusiness.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    businesses,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

const approveArtisanBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const business = await ArtisanBusiness.findByIdAndUpdate(
    id,
    {
      $set: {
        verificationStatus: "Approved",
        rejectionReason: "",
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  await syncArtisanApplication(business);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "ARTISAN_BUSINESS_APPROVED",
    targetModel: "ArtisanBusiness",
    targetId: business._id,
    description: `Approved artisan business "${business.businessName}".`,
  });

  res.status(200).json({
    success: true,
    message: "Artisan business verified and approved.",
    business: business.toJSON(),
  });
});

const rejectArtisanBusiness = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid business identifier.");
  }

  const { rejectionReason } = req.validatedBody;
  const business = await ArtisanBusiness.findByIdAndUpdate(
    id,
    {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!business) {
    throw new ApiError(404, "Artisan business not found.");
  }

  await syncArtisanApplication(business);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "ARTISAN_BUSINESS_REJECTED",
    targetModel: "ArtisanBusiness",
    targetId: business._id,
    description: `Rejected artisan business "${business.businessName}": ${rejectionReason}`,
  });

  res.status(200).json({
    success: true,
    message: "Artisan business rejected with feedback.",
    business: business.toJSON(),
  });
});

module.exports = {
  createArtisanBusiness,
  getMyArtisanBusinesses,
  getPublicArtisanBusinesses,
  getArtisanBusinessById,
  updateArtisanBusiness,
  deleteArtisanBusiness,
  contactArtisanBusiness,
  getPendingArtisanBusinessesAdmin,
  getArtisanBusinessByIdAdmin,
  getAllArtisanBusinessesAdmin,
  approveArtisanBusiness,
  rejectArtisanBusiness,
};
