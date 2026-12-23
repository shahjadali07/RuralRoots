const { User } = require("../models/User");
const { BuyerProfile } = require("../models/BuyerProfile");
const { BuyerActivity } = require("../models/BuyerActivity");
const { FavouriteFarm } = require("../models/FavouriteFarm");
const { FarmInquiry } = require("../models/FarmInquiry");
const { Product } = require("../models/Product");
const { Order } = require("../models/Order");
const asyncHandler = require("../utils/asyncHandler");

async function getOrCreateBuyerProfile(userId) {
  let profile = await BuyerProfile.findOne({ userId });
  if (!profile) {
    profile = await BuyerProfile.create({ userId });
  }
  return profile;
}

const getBuyerProfile = asyncHandler(async (req, res) => {
  const buyerProfile = await getOrCreateBuyerProfile(req.user._id);

  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    buyerProfile: buyerProfile.toJSON(),
  });
});

const updateBuyerProfile = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const userUpdates = {};
  if (data.name !== undefined) userUpdates.name = data.name;
  if (data.phone !== undefined) userUpdates.phone = data.phone;
  if (req.file) userUpdates.profileImage = `/uploads/${req.file.filename}`;

  const updatedUser =
    Object.keys(userUpdates).length > 0
      ? await User.findByIdAndUpdate(
          req.user._id,
          { $set: userUpdates },
          { new: true, runValidators: true }
        )
      : req.user;

  const profile = await getOrCreateBuyerProfile(req.user._id);
  if (data.buyerType !== undefined) profile.buyerType = data.buyerType;
  profile.businessName = data.businessName ?? profile.businessName;
  profile.businessRegistrationNumber =
    data.businessRegistrationNumber ?? profile.businessRegistrationNumber;
  profile.gstNumber = data.gstNumber ?? profile.gstNumber;
  profile.address = {
    state: data.state,
    district: data.district,
    cityOrVillage: data.cityOrVillage,
    completeAddress: data.completeAddress,
    pincode: data.pincode,
  };

  await profile.save();

  res.status(200).json({
    success: true,
    message: "Buyer profile updated successfully.",
    user: updatedUser.toJSON(),
    buyerProfile: profile.toJSON(),
  });
});

const getBuyerDashboard = asyncHandler(async (req, res) => {
  const [buyerProfile, activity, favFarmsCount, inquiries, recentOrders] = await Promise.all([
    getOrCreateBuyerProfile(req.user._id),
    BuyerActivity.findOne({ userId: req.user._id })
      .populate({
        path: "recentlyViewedProducts.productId",
        select: "productName category price unit images availabilityStatus organicStatus",
      })
      .populate({
        path: "recentlyViewedFarms.farmId",
        select: "farmName location farmingType farmImages verificationStatus",
      })
      .lean(),
    FavouriteFarm.countDocuments({ userId: req.user._id }),
    FarmInquiry.find({ buyerUserId: req.user._id })
      .populate("farmId", "farmName location")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Order.find({ buyerId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
  ]);

  // Build product recommendations from buyer preferences
  const recQuery = { availabilityStatus: { $ne: "Out of Stock" } };
  if (
    buyerProfile.preferredCategories &&
    buyerProfile.preferredCategories.length > 0
  ) {
    recQuery.category = { $in: buyerProfile.preferredCategories };
  }
  const prefType = buyerProfile.purchasingPreferences?.preferredFarmingType;
  if (prefType && prefType !== "All") {
    recQuery.organicStatus = prefType;
  }
  const minP = buyerProfile.purchasingPreferences?.minPrice;
  const maxP = buyerProfile.purchasingPreferences?.maxPrice;
  if (minP !== null && minP !== undefined || maxP !== null && maxP !== undefined) {
    recQuery.price = {};
    if (minP !== null && minP !== undefined) recQuery.price.$gte = minP;
    if (maxP !== null && maxP !== undefined) recQuery.price.$lte = maxP;
  }

  let recommendedProducts = await Product.find(recQuery)
    .populate("farmId", "farmName location")
    .sort({ createdAt: -1 })
    .limit(6)
    .lean();

  if (recommendedProducts.length === 0) {
    recommendedProducts = await Product.find({
      availabilityStatus: { $ne: "Out of Stock" },
    })
      .populate("farmId", "farmName location")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean();
  }

  const recentProducts = (activity?.recentlyViewedProducts || [])
    .map((entry) => entry.productId)
    .filter(Boolean);
  const recentFarms = (activity?.recentlyViewedFarms || [])
    .map((entry) => entry.farmId)
    .filter(Boolean);

  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    buyerProfile: buyerProfile.toJSON(),
    stats: {
      profileCompletion: buyerProfile.profileCompletion,
      favouriteFarmsCount: favFarmsCount,
      favouriteProductsCount: activity?.favouriteProducts?.length || 0,
      inquiriesCount: inquiries.length,
    },
    recentlyViewedProducts: recentProducts,
    recentlyViewedFarms: recentFarms,
    recommendedProducts,
    purchasing: {
      activeOrders: recentOrders.filter(
        (o) => !["Delivered", "Cancelled"].includes(o.orderStatus)
      ),
      pendingRequests: inquiries,
      completedTransactions: recentOrders.filter(
        (o) => o.orderStatus === "Delivered"
      ),
    },
  });
});

const getBuyerActivity = asyncHandler(async (req, res) => {
  const [activity, favFarms] = await Promise.all([
    BuyerActivity.findOne({ userId: req.user._id })
      .populate({
        path: "recentlyViewedProducts.productId",
        select: "productName category price unit images availabilityStatus",
      })
      .populate({
        path: "recentlyViewedFarms.farmId",
        select: "farmName location farmingType farmImages",
      })
      .populate({
        path: "favouriteProducts",
        select: "productName category price unit images availabilityStatus",
      })
      .lean(),
    FavouriteFarm.find({ userId: req.user._id })
      .populate("farmId", "farmName location farmingType farmImages verificationStatus")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    activity: {
      recentlyViewedProducts: (activity?.recentlyViewedProducts || [])
        .map((e) => e.productId)
        .filter(Boolean),
      recentlyViewedFarms: (activity?.recentlyViewedFarms || [])
        .map((e) => e.farmId)
        .filter(Boolean),
      favouriteFarms: favFarms.map((f) => f.farmId).filter(Boolean),
      favouriteProducts: activity?.favouriteProducts || [],
      savedSearches: activity?.savedSearches || [],
    },
  });
});

const getBuyerFavourites = asyncHandler(async (req, res) => {
  const [favFarms, activity] = await Promise.all([
    FavouriteFarm.find({ userId: req.user._id })
      .populate("farmId", "farmName location farmingType farmImages verificationStatus")
      .sort({ createdAt: -1 })
      .lean(),
    BuyerActivity.findOne({ userId: req.user._id })
      .populate({
        path: "favouriteProducts",
        select: "productName category price unit images availabilityStatus",
      })
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    favouriteFarms: favFarms.map((f) => f.farmId).filter(Boolean),
    favouriteProducts: activity?.favouriteProducts || [],
  });
});

const updateBuyerPreferences = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const profile = await getOrCreateBuyerProfile(req.user._id);

  profile.preferredCategories = data.preferredCategories;
  profile.preferredLocations = data.preferredLocations;
  profile.purchasingPreferences = {
    preferredFarmingType: data.preferredFarmingType,
    minPrice: data.minPrice ?? null,
    maxPrice: data.maxPrice ?? null,
    bulkRequirements: data.bulkRequirements || "",
  };

  await profile.save();

  res.status(200).json({
    success: true,
    message: "Buyer preferences updated successfully.",
    buyerProfile: profile.toJSON(),
  });
});

module.exports = {
  getBuyerProfile,
  updateBuyerProfile,
  getBuyerDashboard,
  getBuyerActivity,
  getBuyerFavourites,
  updateBuyerPreferences,
};
