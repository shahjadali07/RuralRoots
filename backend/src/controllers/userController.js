const { User } = require("../models/User");
const { Booking } = require("../models/Booking");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { FavouriteFarm } = require("../models/FavouriteFarm");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, "User profile not found.");
  }

  res.status(200).json({
    success: true,
    user: user.toJSON(),
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updates = req.validatedBody;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!user) {
    throw new ApiError(404, "User profile not found.");
  }

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    user: user.toJSON(),
  });
});

const getRoleDashboardData = asyncHandler(async (req, res) => {
  const { role } = req.user;
  const todayYmd = new Date().toISOString().slice(0, 10);

  if (role === "tourist") {
    const [bookings, savedFarms] = await Promise.all([
      Booking.find({ customer: req.user._id }).select("status bookingDate").lean(),
      FavouriteFarm.countDocuments({ userId: req.user._id }),
    ]);

    return res.status(200).json({
      success: true,
      user: req.user.toJSON(),
      dashboard: {
        portal: "Tourist Dashboard",
        permissions: [
          "Explore rural farmstays & experiences",
          "Book stays & workshops",
          "Manage personal profile",
        ],
        summary: {
          upcomingBookings: bookings.filter(
            (b) =>
              ["pending", "confirmed"].includes(b.status) &&
              b.bookingDate >= todayYmd
          ).length,
          completedTrips: bookings.filter((b) => b.status === "completed")
            .length,
          savedFarms,
        },
      },
    });
  }

  if (role === "farmer") {
    const farmerProfile = await FarmerProfile.findOne({
      userId: req.user._id,
    }).lean();
    const [activeListings, bookings] = farmerProfile
      ? await Promise.all([
          Farm.countDocuments({ farmerId: farmerProfile._id }),
          Booking.find({ farmer: farmerProfile._id })
            .select("status totalAmount")
            .lean(),
        ])
      : [0, []];

    const pendingRequests = bookings.filter(
      (b) => b.status === "pending"
    ).length;
    const monthlyEarningsInr = bookings
      .filter((b) => ["confirmed", "completed"].includes(b.status))
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    return res.status(200).json({
      success: true,
      user: req.user.toJSON(),
      dashboard: {
        portal: "Farmer / Host Dashboard",
        permissions: [
          "Create & manage village tourism experiences",
          "Manage farmstay accommodation & activities",
          "Review incoming booking requests",
        ],
        summary: {
          activeListings,
          pendingRequests,
          monthlyEarningsInr,
        },
      },
    });
  }

  const serviceProviderConfig = {
    portal: "Service Provider Dashboard",
    permissions: [
      "Manage rural transport, local guides & gear rentals",
      "Accept & fulfill service bookings",
      "Update service availability & pricing",
    ],
    summary: {
      activeServices: 0,
      upcomingAssignments: 0,
      monthlyRevenueInr: 0,
    },
  };

  res.status(200).json({
    success: true,
    user: req.user.toJSON(),
    dashboard: serviceProviderConfig,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getRoleDashboardData,
};

