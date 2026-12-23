const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Booking } = require("../models/Booking");
const { Order } = require("../models/Order");
const { FarmReview } = require("../models/FarmReview");
const { AdminActivityLog } = require("../models/AdminActivityLog");
const { PRIVATE_DOCS_DIR } = require("../middleware/uploadMiddleware");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { syncFarmApplication } = require("../services/applicationSyncService");

async function recordAdminLog({
  adminId,
  actionType,
  targetModel,
  targetId,
  description,
  metadata = {},
}) {
  await AdminActivityLog.create({
    adminId,
    actionType,
    targetModel,
    targetId,
    description,
    metadata,
  });
}

// GET /api/admin/dashboard/stats
const getDashboardStats = asyncHandler(async (_req, res) => {
  const [
    totalFarmers,
    totalTourists,
    totalFarms,
    pendingFarmerVerifications,
    pendingFarmApprovals,
    totalBookings,
    completedBookings,
    earningBookings,
    earningOrders,
    recentRegistrations,
    pendingVerificationRequests,
    recentFarms,
    recentBookings,
    monthlyUsersAgg,
    bookingStatsAgg,
  ] = await Promise.all([
    User.countDocuments({ role: "farmer" }),
    User.countDocuments({ role: "tourist" }),
    Farm.countDocuments({}),
    FarmerProfile.countDocuments({
      verificationStatus: { $in: ["Pending", "Under Review"] },
    }),
    Farm.countDocuments({
      verificationStatus: { $in: ["Pending", "Under Review"] },
    }),
    Booking.countDocuments({}),
    Booking.countDocuments({ status: "completed" }),
    Booking.find({ status: { $in: ["confirmed", "completed"] } })
      .select("totalAmount")
      .lean(),
    Order.find({ orderStatus: { $ne: "Cancelled" } })
      .select("totalAmount")
      .lean(),
    User.find({ role: { $in: ["farmer", "tourist"] } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select("name email role accountStatus isVerified createdAt")
      .lean(),
    FarmerProfile.find({
      verificationStatus: { $in: ["Pending", "Under Review"] },
    })
      .populate("userId", "name email phone accountStatus")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Farm.find({})
      .populate("farmerId", "fullName district state")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Booking.find({})
      .populate("customer", "name email")
      .populate("farm", "farmName")
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    User.aggregate([
      { $match: { role: { $in: ["farmer", "tourist"] } } },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            role: "$role",
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.month": 1 } },
    ]),
    Booking.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
  ]);

  const bookingRevenue = earningBookings.reduce(
    (s, b) => s + (b.totalAmount || 0),
    0
  );
  const orderRevenue = earningOrders.reduce(
    (s, o) => s + (o.totalAmount || 0),
    0
  );
  const totalRevenue = Number((bookingRevenue + orderRevenue).toFixed(2));

  // Build monthly registration chart
  const monthMap = new Map();
  for (const row of monthlyUsersAgg) {
    const m = row._id.month;
    if (!monthMap.has(m)) {
      monthMap.set(m, { month: m, farmers: 0, tourists: 0 });
    }
    const entry = monthMap.get(m);
    if (row._id.role === "farmer") entry.farmers = row.count;
    if (row._id.role === "tourist") entry.tourists = row.count;
  }

  const bookingStatusCounts = {
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
  };
  for (const item of bookingStatsAgg) {
    bookingStatusCounts[item._id] = item.count;
  }

  res.status(200).json({
    success: true,
    stats: {
      totalFarmers,
      totalTourists,
      totalFarms,
      pendingFarmerVerifications,
      pendingFarmApprovals,
      totalBookings,
      completedBookings,
      totalRevenue,
    },
    recentRegistrations,
    pendingVerificationRequests,
    recentFarms,
    recentBookings,
    charts: {
      monthlyRegistrations: Array.from(monthMap.values()),
      bookingStatistics: Object.entries(bookingStatusCounts).map(
        ([status, count]) => ({ status, count })
      ),
    },
  });
});

// GET /api/admin/farmers/verifications
const getFarmerVerifications = asyncHandler(async (req, res) => {
  const { status = "all", search = "", page = 1, limit = 20 } = req.query;
  const query = {};
  if (status && status !== "all") {
    query.verificationStatus = status;
  }
  if (String(search).trim()) {
    const regex = new RegExp(String(search).trim(), "i");
    query.$or = [
      { fullName: regex },
      { email: regex },
      { mobileNumber: regex },
      { district: regex },
      { state: regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [farmers, total] = await Promise.all([
    FarmerProfile.find(query)
      .populate("userId", "name email phone isVerified accountStatus createdAt")
      .populate("reviewedBy", "name email")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    FarmerProfile.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    farmers,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

// PATCH /api/admin/farmers/:id/verify
const verifyFarmer = asyncHandler(async (req, res) => {
  const farmer = await FarmerProfile.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Verified",
        rejectionReason: "",
        requestedDocumentsNote: "",
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  ).populate("userId", "name email phone accountStatus");

  if (!farmer) throw new ApiError(404, "Farmer profile not found.");

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARMER_VERIFIED",
    targetModel: "FarmerProfile",
    targetId: farmer._id,
    description: `Verified farmer "${farmer.fullName}".`,
  });

  res.status(200).json({
    success: true,
    message: `Farmer "${farmer.fullName}" verified successfully.`,
    farmer,
  });
});

// PATCH /api/admin/farmers/:id/reject
const rejectFarmerVerification = asyncHandler(async (req, res) => {
  const reason = String(req.body?.rejectionReason || "").trim();
  if (reason.length < 5) {
    throw new ApiError(
      400,
      "Rejection reason is required (minimum 5 characters)."
    );
  }

  const farmer = await FarmerProfile.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Rejected",
        rejectionReason: reason,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  ).populate("userId", "name email phone accountStatus");

  if (!farmer) throw new ApiError(404, "Farmer profile not found.");

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARMER_REJECTED",
    targetModel: "FarmerProfile",
    targetId: farmer._id,
    description: `Rejected farmer "${farmer.fullName}": ${reason}`,
  });

  res.status(200).json({
    success: true,
    message: "Farmer verification rejected with feedback.",
    farmer,
  });
});

// PATCH /api/admin/farmers/:id/request-docs
const requestFarmerDocuments = asyncHandler(async (req, res) => {
  const note = String(req.body?.note || "").trim();
  if (note.length < 5) {
    throw new ApiError(
      400,
      "Please specify which additional documents are required."
    );
  }

  const farmer = await FarmerProfile.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Under Review",
        requestedDocumentsNote: note,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!farmer) throw new ApiError(404, "Farmer profile not found.");

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARMER_DOCS_REQUESTED",
    targetModel: "FarmerProfile",
    targetId: farmer._id,
    description: `Requested additional documents from "${farmer.fullName}": ${note}`,
  });

  res.status(200).json({
    success: true,
    message: "Document request sent to farmer.",
    farmer,
  });
});

// PATCH /api/admin/farmers/:id/status (suspend / reactivate)
const updateFarmerAccountStatus = asyncHandler(async (req, res) => {
  const { action } = req.body || {};
  if (!["suspend", "reactivate"].includes(action)) {
    throw new ApiError(400, "Action must be 'suspend' or 'reactivate'.");
  }

  const farmer = await FarmerProfile.findById(req.params.id);
  if (!farmer) throw new ApiError(404, "Farmer profile not found.");

  if (action === "suspend") {
    farmer.verificationStatus = "Suspended";
    await farmer.save();
    await User.findByIdAndUpdate(farmer.userId, {
      $set: { accountStatus: "suspended" },
    });
    await recordAdminLog({
      adminId: req.user._id,
      actionType: "FARMER_SUSPENDED",
      targetModel: "FarmerProfile",
      targetId: farmer._id,
      description: `Suspended farmer account "${farmer.fullName}".`,
    });
  } else {
    farmer.verificationStatus = "Verified";
    await farmer.save();
    await User.findByIdAndUpdate(farmer.userId, {
      $set: { accountStatus: "active" },
    });
    await recordAdminLog({
      adminId: req.user._id,
      actionType: "FARMER_REACTIVATED",
      targetModel: "FarmerProfile",
      targetId: farmer._id,
      description: `Reactivated farmer account "${farmer.fullName}".`,
    });
  }

  res.status(200).json({
    success: true,
    message:
      action === "suspend"
        ? "Farmer account suspended."
        : "Farmer account reactivated.",
    farmer,
  });
});

// GET /api/admin/farmers/:id/documents/:docId (Private secure document preview)
const getFarmerIdentityDocument = asyncHandler(async (req, res) => {
  const farmer = await FarmerProfile.findById(req.params.id);
  if (!farmer) throw new ApiError(404, "Farmer profile not found.");

  const doc = farmer.identityDocuments.id(req.params.docId);
  if (!doc) throw new ApiError(404, "Document not found.");

  const filePath = path.join(PRIVATE_DOCS_DIR, path.basename(doc.filename));
  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, "Document file not found on server.");
  }

  if (doc.mimeType) res.type(doc.mimeType);
  res.sendFile(filePath);
});

// GET /api/admin/farms (All farms with filter/search/pagination)
const getAllFarmsAdmin = asyncHandler(async (req, res) => {
  const { status = "all", search = "", page = 1, limit = 20 } = req.query;
  const query = {};
  if (status && status !== "all") {
    query.verificationStatus = status;
  }
  if (String(search).trim()) {
    const regex = new RegExp(String(search).trim(), "i");
    query.$or = [
      { farmName: regex },
      { "location.state": regex },
      { "location.district": regex },
      { "location.village": regex },
    ];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [farms, total] = await Promise.all([
    Farm.find(query)
      .populate("farmerId", "fullName mobileNumber email district state")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Farm.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    farms,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

// PATCH /api/admin/farms/:id/request-modifications
const requestFarmModifications = asyncHandler(async (req, res) => {
  const note = String(req.body?.modificationNote || "").trim();
  if (note.length < 5) {
    throw new ApiError(400, "Please provide modification instructions.");
  }

  const farm = await Farm.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Under Review",
        modificationNote: note,
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );
  if (!farm) throw new ApiError(404, "Farm not found.");

  await syncFarmApplication(farm);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARM_MODIFICATIONS_REQUESTED",
    targetModel: "Farm",
    targetId: farm._id,
    description: `Requested modifications for farm "${farm.farmName}": ${note}`,
  });

  res.status(200).json({
    success: true,
    message: "Modification request sent to farmer.",
    farm,
  });
});

// PATCH /api/admin/farms/:id/deactivate
const deactivateFarm = asyncHandler(async (req, res) => {
  const farm = await Farm.findByIdAndUpdate(
    req.params.id,
    {
      $set: {
        verificationStatus: "Inactive",
        reviewedBy: req.user._id,
        reviewedAt: new Date(),
      },
    },
    { new: true }
  );
  if (!farm) throw new ApiError(404, "Farm not found.");

  await syncFarmApplication(farm);

  await recordAdminLog({
    adminId: req.user._id,
    actionType: "FARM_DEACTIVATED",
    targetModel: "Farm",
    targetId: farm._id,
    description: `Temporarily deactivated farm "${farm.farmName}".`,
  });

  res.status(200).json({
    success: true,
    message: "Farm listing deactivated.",
    farm,
  });
});

// GET /api/admin/tourists
const getTouristsAdmin = asyncHandler(async (req, res) => {
  const { status = "all", search = "", page = 1, limit = 20 } = req.query;
  const query = { role: "tourist" };
  if (status && status !== "all") {
    query.accountStatus = status;
  }
  if (String(search).trim()) {
    const regex = new RegExp(String(search).trim(), "i");
    query.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [tourists, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    User.countDocuments(query),
  ]);

  const touristIds = tourists.map((t) => t._id);
  const bookingCounts = touristIds.length
    ? await Booking.aggregate([
        { $match: { customer: { $in: touristIds } } },
        { $group: { _id: "$customer", count: { $sum: 1 } } },
      ])
    : [];
  const countMap = new Map(
    bookingCounts.map((c) => [c._id.toString(), c.count])
  );

  res.status(200).json({
    success: true,
    tourists: tourists.map((t) => ({
      _id: t._id,
      name: t.name,
      email: t.email,
      phone: t.phone,
      isVerified: t.isVerified,
      accountStatus: t.accountStatus,
      createdAt: t.createdAt,
      bookingsCount: countMap.get(t._id.toString()) || 0,
    })),
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

// GET /api/admin/tourists/:id
const getTouristDetailsAdmin = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new ApiError(400, "Invalid tourist ID.");
  }
  const tourist = await User.findOne({
    _id: req.params.id,
    role: "tourist",
  });
  if (!tourist) throw new ApiError(404, "Tourist not found.");

  const bookings = await Booking.find({ customer: tourist._id })
    .populate("farm", "farmName location")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    tourist: tourist.toJSON(),
    bookings,
  });
});

// GET /api/admin/bookings
const getBookingsAdmin = asyncHandler(async (req, res) => {
  const { status = "all", from, to, page = 1, limit = 20 } = req.query;
  const query = {};
  const todayYmd = new Date().toISOString().slice(0, 10);

  if (status === "upcoming") {
    query.status = { $in: ["pending", "confirmed"] };
    query.bookingDate = { $gte: todayYmd };
  } else if (status && status !== "all") {
    query.status = status;
  }

  if (from || to) {
    query.bookingDate = query.bookingDate || {};
    if (from) query.bookingDate.$gte = String(from);
    if (to) query.bookingDate.$lte = String(to);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate("customer", "name email phone")
      .populate("farmer", "fullName mobileNumber district state")
      .populate("farm", "farmName location")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    bookings,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

// GET /api/admin/analytics
const getAnalyticsAdmin = asyncHandler(async (_req, res) => {
  const [
    userGrowthAgg,
    farmGrowthAgg,
    bookingTrendAgg,
    popularFarmsAgg,
    activeFarmersAgg,
  ] = await Promise.all([
    User.aggregate([
      { $match: { role: { $in: ["farmer", "tourist"] } } },
      {
        $group: {
          _id: {
            month: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            role: "$role",
          },
          count: { $sum: 1 },
        },
      },
      { $sort: { "_id.month": 1 } },
    ]),
    Farm.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          bookings: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [
                { $in: ["$status", ["confirmed", "completed"]] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: { status: { $in: ["confirmed", "completed"] } } },
      {
        $group: {
          _id: "$farm",
          bookings: { $sum: 1 },
          visitors: { $sum: "$visitors" },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "farms",
          localField: "_id",
          foreignField: "_id",
          as: "farmDoc",
        },
      },
      { $unwind: { path: "$farmDoc", preserveNullAndEmptyArrays: true } },
    ]),
    Booking.aggregate([
      { $match: { status: { $in: ["confirmed", "completed"] } } },
      {
        $group: {
          _id: "$farmer",
          bookings: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 5 },
      {
        $lookup: {
          from: "farmerprofiles",
          localField: "_id",
          foreignField: "_id",
          as: "farmerDoc",
        },
      },
      { $unwind: { path: "$farmerDoc", preserveNullAndEmptyArrays: true } },
    ]),
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      userGrowth: userGrowthAgg,
      farmGrowth: farmGrowthAgg.map((f) => ({ month: f._id, count: f.count })),
      bookingTrends: bookingTrendAgg.map((b) => ({
        month: b._id,
        bookings: b.bookings,
        revenue: b.revenue,
      })),
      popularFarms: popularFarmsAgg.map((p) => ({
        farmId: p._id,
        farmName: p.farmDoc?.farmName || "Farm",
        bookings: p.bookings,
        visitors: p.visitors,
        revenue: p.revenue,
      })),
      activeFarmers: activeFarmersAgg.map((a) => ({
        farmerId: a._id,
        fullName: a.farmerDoc?.fullName || "Farmer",
        bookings: a.bookings,
        revenue: a.revenue,
      })),
    },
  });
});

// GET /api/admin/reviews
const getReviewsAdmin = asyncHandler(async (_req, res) => {
  const reviews = await FarmReview.find({})
    .populate("farmId", "farmName location")
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  res.status(200).json({ success: true, reviews });
});

// GET /api/admin/activity-logs
const getActivityLogsAdmin = asyncHandler(async (req, res) => {
  const { page = 1, limit = 30 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));

  const [logs, total] = await Promise.all([
    AdminActivityLog.find({})
      .populate("adminId", "name email")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    AdminActivityLog.countDocuments({}),
  ]);

  res.status(200).json({
    success: true,
    logs,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum) },
  });
});

module.exports = {
  recordAdminLog,
  getDashboardStats,
  getFarmerVerifications,
  verifyFarmer,
  rejectFarmerVerification,
  requestFarmerDocuments,
  updateFarmerAccountStatus,
  getFarmerIdentityDocument,
  getAllFarmsAdmin,
  requestFarmModifications,
  deactivateFarm,
  getTouristsAdmin,
  getTouristDetailsAdmin,
  getBookingsAdmin,
  getAnalyticsAdmin,
  getReviewsAdmin,
  getActivityLogsAdmin,
};
