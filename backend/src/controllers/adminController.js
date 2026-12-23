const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { CropListing } = require("../models/CropListing");
const { recordAdminLog } = require("./adminExtendedController");
const { syncFarmApplication } = require("../services/applicationSyncService");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const getAllUsers = asyncHandler(async (req, res) => {
  const { role, status, search } = req.query;
  const query = {};

  if (role && role !== "all") {
    query.role = role;
  }

  if (status && status !== "all") {
    query.accountStatus = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim(), "i");
    query.$or = [{ name: regex }, { email: regex }, { location: regex }];
  }

  const [users, roleCounts, statusCounts] = await Promise.all([
    User.find(query).sort({ createdAt: -1 }),
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    User.aggregate([{ $group: { _id: "$accountStatus", count: { $sum: 1 } } }]),
  ]);

  const byRole = { admin: 0, tourist: 0, farmer: 0, service_provider: 0 };
  for (const item of roleCounts) {
    byRole[item._id] = item.count;
  }

  const byStatus = { active: 0, inactive: 0, suspended: 0 };
  for (const item of statusCounts) {
    byStatus[item._id] = item.count;
  }

  res.status(200).json({
    success: true,
    users: users.map((u) => u.toJSON()),
    stats: {
      totalUsers: Object.values(byRole).reduce((a, b) => a + b, 0),
      byRole,
      byStatus,
    },
  });
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { accountStatus } = req.validatedBody;

  if (req.user._id.toString() === id && accountStatus !== "active") {
    throw new ApiError(
      400,
      "Admins cannot deactivate or suspend their own active account."
    );
  }

  const user = await User.findByIdAndUpdate(
    id,
    { $set: { accountStatus } },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "USER_STATUS_UPDATED",
    targetModel: "User",
    targetId: user._id,
    description: `Updated user "${user.name}" (${user.email}) status to ${accountStatus}.`,
  });

  res.status(200).json({
    success: true,
    message: `User account status updated to ${accountStatus}.`,
    user: user.toJSON(),
  });
});

const getRegisteredFarmers = asyncHandler(async (_req, res) => {
  const farmers = await FarmerProfile.find()
    .populate("userId", "name email phone isVerified accountStatus")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    farmers: farmers.map((f) => f.toJSON()),
  });
});

const getPendingFarms = asyncHandler(async (req, res) => {
  const status = req.query.status || "Pending";
  const query = status === "all" ? {} : { verificationStatus: status };

  const farms = await Farm.find(query)
    .populate("farmerId", "fullName mobileNumber email state district village")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    farms: farms.map((f) => f.toJSON()),
  });
});

const approveFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Approved",
        rejectionReason: "",
        modificationNote: "",
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true, runValidators: true }
  ).populate("farmerId", "fullName mobileNumber");

  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  await syncFarmApplication(farm);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARM_APPROVED",
    targetModel: "Farm",
    targetId: farm._id,
    description: `Approved farm listing "${farm.farmName}".`,
  });

  res.status(200).json({
    success: true,
    message: "Farm verified and approved.",
    farm: farm.toJSON(),
  });
});

const rejectFarm = asyncHandler(async (req, res) => {
  const { rejectionReason } = req.validatedBody;
  const farm = await Farm.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true, runValidators: true }
  ).populate("farmerId", "fullName mobileNumber");

  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  await syncFarmApplication(farm);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARM_REJECTED",
    targetModel: "Farm",
    targetId: farm._id,
    description: `Rejected farm listing "${farm.farmName}": ${rejectionReason}`,
  });

  res.status(200).json({
    success: true,
    message: "Farm rejected with feedback.",
    farm: farm.toJSON(),
  });
});

const getPendingCrops = asyncHandler(async (req, res) => {
  const status = req.query.status || "Pending Approval";
  const query = status === "all" ? {} : { listingStatus: status };

  const crops = await CropListing.find(query)
    .populate("farmerId", "fullName mobileNumber state district")
    .populate("farmId", "farmName location verificationStatus")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    crops: crops.map((c) => c.toJSON()),
  });
});

const approveCrop = asyncHandler(async (req, res) => {
  const crop = await CropListing.findByIdAndUpdate(
    req.params.id,
    { $set: { listingStatus: "Approved", rejectionReason: "" } },
    { new: true, runValidators: true }
  )
    .populate("farmerId", "fullName")
    .populate("farmId", "farmName");

  if (!crop) {
    throw new ApiError(404, "Crop listing not found.");
  }

  res.status(200).json({
    success: true,
    message: "Crop listing approved for marketplace.",
    crop: crop.toJSON(),
  });
});

const rejectCrop = asyncHandler(async (req, res) => {
  const { rejectionReason } = req.validatedBody;
  const crop = await CropListing.findByIdAndUpdate(
    req.params.id,
    { $set: { listingStatus: "Rejected", rejectionReason } },
    { new: true, runValidators: true }
  )
    .populate("farmerId", "fullName")
    .populate("farmId", "farmName");

  if (!crop) {
    throw new ApiError(404, "Crop listing not found.");
  }

  res.status(200).json({
    success: true,
    message: "Crop listing rejected with feedback.",
    crop: crop.toJSON(),
  });
});

module.exports = {
  getAllUsers,
  updateUserStatus,
  getRegisteredFarmers,
  getPendingFarms,
  approveFarm,
  rejectFarm,
  getPendingCrops,
  approveCrop,
  rejectCrop,
};

