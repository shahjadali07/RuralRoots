const mongoose = require("mongoose");
const { Booking } = require("../models/Booking");
const { Order } = require("../models/Order");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { FavouriteFarm } = require("../models/FavouriteFarm");
const { FarmReview } = require("../models/FarmReview");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/dashboard/tourist
const getTouristDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const todayYmd = new Date().toISOString().slice(0, 10);

  const [bookings, favourites, reviews] = await Promise.all([
    Booking.find({ customer: userId })
      .populate("farm", "farmName location farmImages")
      .populate("farmer", "fullName village district state")
      .sort({ createdAt: -1 })
      .lean(),
    FavouriteFarm.find({ userId })
      .populate(
        "farmId",
        "farmName location farmingType farmImages verificationStatus landArea landAreaUnit"
      )
      .sort({ createdAt: -1 })
      .lean(),
    FarmReview.find({ userId })
      .populate("farmId", "farmName location farmImages")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const upcomingBookings = bookings.filter(
    (b) => ["pending", "confirmed"].includes(b.status) && b.bookingDate >= todayYmd
  );
  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const completedBookings = bookings.filter((b) => b.status === "completed");
  const cancelledBookings = bookings.filter((b) => b.status === "cancelled");

  const wishlist = favourites.map((f) => f.farmId).filter(Boolean);

  // Derive real notifications from booking updates & account state
  const notifications = [];
  if (!req.user.isVerified) {
    notifications.push({
      id: "verify-email",
      type: "warning",
      title: "Verify your email address",
      message: "Verify your email with OTP to receive instant booking alerts.",
      createdAt: req.user.createdAt,
    });
  }
  for (const b of bookings.slice(0, 8)) {
    const farmName = b.farm?.farmName || "Farm Visit";
    notifications.push({
      id: `booking-${b._id}`,
      type:
        b.status === "confirmed" || b.status === "completed"
          ? "success"
          : b.status === "rejected" || b.status === "cancelled"
            ? "warning"
            : "info",
      title: `Booking ${b.bookingCode} is ${b.status}`,
      message: `${farmName} on ${b.bookingDate} (${b.timeSlot}) — ${b.visitors} visitor(s).`,
      createdAt: b.updatedAt || b.createdAt,
    });
  }

  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    stats: {
      totalBookings: bookings.length,
      upcomingBookings: upcomingBookings.length,
      pendingBookings: pendingBookings.length,
      confirmedBookings: confirmedBookings.length,
      completedBookings: completedBookings.length,
      cancelledBookings: cancelledBookings.length,
      wishlistCount: wishlist.length,
      reviewsCount: reviews.length,
    },
    bookings,
    wishlist,
    reviews,
    notifications,
  });
});

// POST /api/dashboard/tourist/reviews
const createTouristReview = asyncHandler(async (req, res) => {
  const { farmId, rating, comment } = req.body || {};

  if (!farmId || !mongoose.Types.ObjectId.isValid(farmId)) {
    return res.status(400).json({
      success: false,
      message: "Valid farm ID is required.",
    });
  }

  const numRating = Number(rating);
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({
      success: false,
      message: "Rating must be between 1 and 5.",
    });
  }

  const trimmedComment = String(comment || "").trim();
  if (trimmedComment.length < 5) {
    return res.status(400).json({
      success: false,
      message: "Review comment must be at least 5 characters.",
    });
  }

  const farm = await Farm.findById(farmId);
  if (!farm || farm.verificationStatus !== "Approved") {
    return res.status(404).json({
      success: false,
      message: "Approved farm not found.",
    });
  }

  const review = await FarmReview.create({
    farmId: farm._id,
    userId: req.user._id,
    reviewerName: req.user.name,
    rating: numRating,
    comment: trimmedComment,
  });

  const populated = await FarmReview.findById(review._id)
    .populate("farmId", "farmName location farmImages")
    .lean();

  res.status(201).json({
    success: true,
    message: "Thank you! Your review has been published.",
    review: populated,
  });
});

// DELETE /api/dashboard/tourist/reviews/:reviewId
const deleteTouristReview = asyncHandler(async (req, res) => {
  const { reviewId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(reviewId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid review ID.",
    });
  }

  const review = await FarmReview.findById(reviewId);
  if (!review) {
    return res.status(404).json({
      success: false,
      message: "Review not found.",
    });
  }

  if (review.userId.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only delete your own reviews.",
    });
  }

  await FarmReview.deleteOne({ _id: review._id });

  res.status(200).json({
    success: true,
    message: "Review deleted successfully.",
  });
});

// GET /api/dashboard/farmer
const getFarmerDashboard = asyncHandler(async (req, res) => {
  const farmerProfile = await FarmerProfile.findOne({
    userId: req.user._id,
  }).lean();

  if (!farmerProfile) {
    return res.status(200).json({
      success: true,
      user: req.user.toJSON(),
      profile: null,
      stats: {
        totalFarms: 0,
        approvedFarms: 0,
        totalBookings: 0,
        pendingBookings: 0,
        confirmedBookings: 0,
        completedBookings: 0,
        totalVisitors: 0,
        bookingEarnings: 0,
        produceSales: 0,
        totalEarnings: 0,
        averageRating: 0,
        reviewsCount: 0,
      },
      farms: [],
      bookings: [],
      transactions: [],
      reviews: [],
      notifications: [
        {
          id: "complete-profile",
          type: "warning",
          title: "Complete your farmer profile",
          message:
            "Add your farm location details to register farms and accept bookings.",
          createdAt: req.user.createdAt,
        },
      ],
    });
  }

  const [farms, bookings, orders] = await Promise.all([
    Farm.find({ farmerId: farmerProfile._id }).sort({ createdAt: -1 }).lean(),
    Booking.find({ farmer: farmerProfile._id })
      .populate("customer", "name email phone")
      .populate("farm", "farmName location farmImages")
      .sort({ createdAt: -1 })
      .lean(),
    Order.find({ "farmerFulfillments.farmerId": farmerProfile._id })
      .populate("buyerId", "name email")
      .sort({ createdAt: -1 })
      .lean(),
  ]);

  const farmIds = farms.map((f) => f._id);
  const reviews = farmIds.length
    ? await FarmReview.find({ farmId: { $in: farmIds } })
        .populate("farmId", "farmName location")
        .sort({ createdAt: -1 })
        .lean()
    : [];

  const approvedFarms = farms.filter(
    (f) => f.verificationStatus === "Approved"
  ).length;
  const pendingBookings = bookings.filter((b) => b.status === "pending");
  const confirmedBookings = bookings.filter((b) => b.status === "confirmed");
  const completedBookings = bookings.filter((b) => b.status === "completed");

  const activeEarningBookings = bookings.filter((b) =>
    ["confirmed", "completed"].includes(b.status)
  );
  const totalVisitors = activeEarningBookings.reduce(
    (sum, b) => sum + (b.visitors || 0),
    0
  );
  const bookingEarnings = Number(
    activeEarningBookings
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0)
      .toFixed(2)
  );

  let produceSales = 0;
  const transactions = [];

  for (const b of activeEarningBookings) {
    transactions.push({
      id: `bk-${b._id}`,
      reference: b.bookingCode,
      type: "Farm Visit Booking",
      party: b.customer?.name || "Visitor",
      farmName: b.farm?.farmName || "Farm",
      amount: b.totalAmount,
      status: b.status,
      date: b.updatedAt || b.createdAt,
    });
  }

  for (const o of orders) {
    const ff = (o.farmerFulfillments || []).find(
      (f) => f.farmerId.toString() === farmerProfile._id.toString()
    );
    if (ff && ff.status !== "Cancelled") {
      produceSales += ff.subtotal || 0;
      transactions.push({
        id: `ord-${o._id}`,
        reference: o.orderId,
        type: "Produce Order",
        party: o.buyerId?.name || o.deliveryAddress?.buyerName || "Buyer",
        farmName: "Farm Produce",
        amount: ff.subtotal || 0,
        status: ff.status,
        date: ff.updatedAt || o.createdAt,
      });
    }
  }

  produceSales = Number(produceSales.toFixed(2));
  const totalEarnings = Number((bookingEarnings + produceSales).toFixed(2));

  transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

  const averageRating =
    reviews.length > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(2)
        )
      : 0;

  const notifications = [];
  for (const pb of pendingBookings.slice(0, 5)) {
    notifications.push({
      id: `pending-bk-${pb._id}`,
      type: "info",
      title: `New booking request ${pb.bookingCode}`,
      message: `${pb.customer?.name || "A guest"} requested ${pb.visitors} spot(s) at ${pb.farm?.farmName || "your farm"} on ${pb.bookingDate}.`,
      createdAt: pb.createdAt,
    });
  }
  for (const f of farms.slice(0, 5)) {
    if (f.verificationStatus === "Rejected") {
      notifications.push({
        id: `farm-rej-${f._id}`,
        type: "warning",
        title: `Farm "${f.farmName}" needs attention`,
        message: f.rejectionReason || "Farm verification was rejected.",
        createdAt: f.updatedAt || f.createdAt,
      });
    } else if (f.verificationStatus === "Approved") {
      notifications.push({
        id: `farm-app-${f._id}`,
        type: "success",
        title: `Farm "${f.farmName}" is Approved`,
        message: "Visible to travelers for farm visits and produce orders.",
        createdAt: f.updatedAt || f.createdAt,
      });
    }
  }

  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    profile: farmerProfile,
    stats: {
      totalFarms: farms.length,
      approvedFarms,
      totalBookings: bookings.length,
      pendingBookings: pendingBookings.length,
      confirmedBookings: confirmedBookings.length,
      completedBookings: completedBookings.length,
      totalVisitors,
      bookingEarnings,
      produceSales,
      totalEarnings,
      averageRating,
      reviewsCount: reviews.length,
    },
    farms,
    bookings,
    transactions,
    reviews,
    notifications,
  });
});

module.exports = {
  getTouristDashboard,
  createTouristReview,
  deleteTouristReview,
  getFarmerDashboard,
};
