const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Booking } = require("../models/Booking");
const { Payment } = require("../models/Payment");
const { FarmReview } = require("../models/FarmReview");
const { SearchEvent } = require("../models/SearchEvent");
const ApiError = require("../utils/ApiError");

function parseDateRange({ range = "30d", from = "", to = "" } = {}) {
  const now = new Date();
  let endDate = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999)
  );
  let startDate;

  if (from || to) {
    if (from && !/^\d{4}-\d{2}-\d{2}$/.test(from)) {
      throw new ApiError(400, "Invalid 'from' date format. Use YYYY-MM-DD.");
    }
    if (to && !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      throw new ApiError(400, "Invalid 'to' date format. Use YYYY-MM-DD.");
    }
    startDate = from
      ? new Date(`${from}T00:00:00.000Z`)
      : new Date(endDate.getTime() - 30 * 86400000);
    if (to) {
      endDate = new Date(`${to}T23:59:59.999Z`);
    }
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      throw new ApiError(400, "Invalid date range.");
    }
    if (startDate > endDate) {
      throw new ApiError(400, "'from' date cannot be after 'to' date.");
    }
  } else {
    const daysMap = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };
    const days = daysMap[range];
    if (!days && range !== "all") {
      throw new ApiError(
        400,
        "Invalid range parameter. Use 7d, 30d, 90d, 12m, or custom from/to."
      );
    }
    startDate =
      range === "all"
        ? new Date("2020-01-01T00:00:00.000Z")
        : new Date(endDate.getTime() - (days - 1) * 86400000);
    startDate.setUTCHours(0, 0, 0, 0);
  }

  const durationMs = Math.max(86400000, endDate.getTime() - startDate.getTime());
  const prevEnd = new Date(startDate.getTime() - 1);
  const prevStart = new Date(prevEnd.getTime() - durationMs);

  return { startDate, endDate, prevStart, prevEnd };
}

async function getOverviewAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const dateMatch = { createdAt: { $gte: startDate, $lte: endDate } };

  const [userRoles, farmStatuses, bookingStats] = await Promise.all([
    User.aggregate([
      { $group: { _id: "$role", count: { $sum: 1 } } },
    ]),
    Farm.aggregate([
      { $group: { _id: "$verificationStatus", count: { $sum: 1 } } },
    ]),
    Booking.aggregate([
      { $match: dateMatch },
      { $group: { _id: "$lifecycleStatus", count: { $sum: 1 } } },
    ]),
  ]);

  const roleMap = new Map(userRoles.map((r) => [r._id, r.count]));
  const totalTourists = roleMap.get("tourist") || 0;
  const totalFarmers = roleMap.get("farmer") || 0;
  const totalUsers = userRoles.reduce((s, r) => s + r.count, 0);

  const farmMap = new Map(farmStatuses.map((f) => [f._id, f.count]));
  const verifiedFarms = farmMap.get("Approved") || 0;
  const pendingFarms =
    (farmMap.get("Pending") || 0) + (farmMap.get("Under Review") || 0);
  const totalFarms = farmStatuses.reduce((s, f) => s + f.count, 0);

  const bkMap = new Map(bookingStats.map((b) => [b._id, b.count]));
  const confirmedBookings =
    (bkMap.get("CONFIRMED") || 0) + (bkMap.get("COMPLETED") || 0);
  const cancelledBookings = bkMap.get("CANCELLED") || 0;
  const pendingBookings =
    (bkMap.get("PENDING_PAYMENT") || 0) +
    (bkMap.get("CANCELLATION_REQUESTED") || 0) +
    (bkMap.get("UNDER_REVIEW") || 0);
  const totalBookings = bookingStats.reduce((s, b) => s + b.count, 0);

  return {
    totalUsers,
    totalTourists,
    totalFarmers,
    totalFarms,
    verifiedFarms,
    pendingFarms,
    totalBookings,
    confirmedBookings,
    cancelledBookings,
    pendingBookings,
  };
}

async function getBookingAnalytics(params) {
  const { startDate, endDate, prevStart, prevEnd } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [daily, weekly, monthly, statusDist, currentCount, prevCount] =
    await Promise.all([
      Booking.aggregate([
        { $match: matchRange },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            total: { $sum: 1 },
            confirmed: {
              $sum: {
                $cond: [
                  { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                  1,
                  0,
                ],
              },
            },
            cancelled: {
              $sum: {
                $cond: [{ $eq: ["$lifecycleStatus", "CANCELLED"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Booking.aggregate([
        { $match: matchRange },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-W%V", date: "$createdAt" },
            },
            total: { $sum: 1 },
            confirmed: {
              $sum: {
                $cond: [
                  { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                  1,
                  0,
                ],
              },
            },
            cancelled: {
              $sum: {
                $cond: [{ $eq: ["$lifecycleStatus", "CANCELLED"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Booking.aggregate([
        { $match: matchRange },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m", date: "$createdAt" },
            },
            total: { $sum: 1 },
            confirmed: {
              $sum: {
                $cond: [
                  { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                  1,
                  0,
                ],
              },
            },
            cancelled: {
              $sum: {
                $cond: [{ $eq: ["$lifecycleStatus", "CANCELLED"] }, 1, 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Booking.aggregate([
        { $match: matchRange },
        { $group: { _id: "$lifecycleStatus", value: { $sum: 1 } } },
      ]),
      Booking.countDocuments(matchRange),
      Booking.countDocuments({
        createdAt: { $gte: prevStart, $lte: prevEnd },
      }),
    ]);

  const growthPercentage =
    prevCount === 0
      ? currentCount > 0
        ? 100
        : 0
      : Number((((currentCount - prevCount) / prevCount) * 100).toFixed(1));

  return {
    dailyTrends: daily.map((d) => ({ period: d._id, ...d })),
    weeklyTrends: weekly.map((w) => ({ period: w._id, ...w })),
    monthlyTrends: monthly.map((m) => ({ period: m._id, ...m })),
    statusDistribution: statusDist.map((s) => ({
      name: s._id || "PENDING_PAYMENT",
      value: s.value,
    })),
    growthPercentage,
    totalInRange: currentCount,
  };
}

async function getRevenueAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [summaryAgg, monthlyAgg] = await Promise.all([
    Payment.aggregate([
      { $match: matchRange },
      {
        $group: {
          _id: null,
          totalSimulatedPaid: {
            $sum: {
              $cond: [
                { $in: ["$status", ["SUCCESS", "REFUNDED"]] },
                "$amount",
                0,
              ],
            },
          },
          totalRefundedAmount: {
            $sum: {
              $cond: [
                { $eq: ["$status", "REFUNDED"] },
                {
                  $cond: [
                    { $gt: ["$refundAmount", 0] },
                    "$refundAmount",
                    "$amount",
                  ],
                },
                0,
              ],
            },
          },
          successfulCount: {
            $sum: {
              $cond: [{ $in: ["$status", ["SUCCESS", "REFUNDED"]] }, 1, 0],
            },
          },
          failedCount: {
            $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
          },
          refundedCount: {
            $sum: { $cond: [{ $eq: ["$status", "REFUNDED"] }, 1, 0] },
          },
        },
      },
    ]),
    Payment.aggregate([
      {
        $match: {
          ...matchRange,
          status: { $in: ["SUCCESS", "REFUNDED"] },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          grossRevenue: { $sum: "$amount" },
          refunded: {
            $sum: {
              $cond: [
                { $eq: ["$status", "REFUNDED"] },
                {
                  $cond: [
                    { $gt: ["$refundAmount", 0] },
                    "$refundAmount",
                    "$amount",
                  ],
                },
                0,
              ],
            },
          },
          transactions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  const s = summaryAgg[0] || {
    totalSimulatedPaid: 0,
    totalRefundedAmount: 0,
    successfulCount: 0,
    failedCount: 0,
    refundedCount: 0,
  };

  const netSimulatedRevenue = Number(
    Math.max(0, s.totalSimulatedPaid - s.totalRefundedAmount).toFixed(2)
  );
  const averageBookingValue =
    s.successfulCount > 0
      ? Number((s.totalSimulatedPaid / s.successfulCount).toFixed(2))
      : 0;

  return {
    isDemo: true,
    label: "SIMULATED REVENUE",
    disclaimer:
      "All revenue and refund figures are SIMULATED from the internal Mock Payment System.",
    totalSimulatedPaid: Number(s.totalSimulatedPaid.toFixed(2)),
    totalRefundedAmount: Number(s.totalRefundedAmount.toFixed(2)),
    netSimulatedRevenue,
    averageBookingValue,
    successfulCount: s.successfulCount,
    failedCount: s.failedCount,
    refundedCount: s.refundedCount,
    monthlyTrends: monthlyAgg.map((m) => ({
      month: m._id,
      grossRevenue: Number(m.grossRevenue.toFixed(2)),
      refunded: Number(m.refunded.toFixed(2)),
      netRevenue: Number(Math.max(0, m.grossRevenue - m.refunded).toFixed(2)),
      transactions: m.transactions,
    })),
  };
}

async function getUserAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [
    totalTourists,
    newTouristRegistrations,
    regGrowthAgg,
    touristBookingActivity,
  ] = await Promise.all([
    User.countDocuments({ role: "tourist" }),
    User.countDocuments({ role: "tourist", ...matchRange }),
    User.aggregate([
      { $match: { role: { $in: ["tourist", "farmer"] }, ...matchRange } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          tourists: {
            $sum: { $cond: [{ $eq: ["$role", "tourist"] }, 1, 0] },
          },
          farmers: {
            $sum: { $cond: [{ $eq: ["$role", "farmer"] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Booking.aggregate([
      { $match: matchRange },
      { $group: { _id: "$customer", bookingsCount: { $sum: 1 } } },
    ]),
  ]);

  const activeTourists = touristBookingActivity.length;
  const repeatTourists = touristBookingActivity.filter(
    (t) => t.bookingsCount >= 2
  ).length;

  return {
    totalTourists,
    newRegistrations: newTouristRegistrations,
    activeTourists,
    repeatTourists,
    registrationGrowth: regGrowthAgg.map((r) => ({
      date: r._id,
      tourists: r.tourists,
      farmers: r.farmers,
    })),
  };
}

async function getFarmerAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [
    totalFarmers,
    verifiedFarmers,
    pendingFarmerVerification,
    totalActiveFarms,
    topFarmersAgg,
    avgRatingAgg,
  ] = await Promise.all([
    User.countDocuments({ role: "farmer" }),
    FarmerProfile.countDocuments({ verificationStatus: "Verified" }),
    FarmerProfile.countDocuments({
      verificationStatus: { $in: ["Pending", "Under Review"] },
    }),
    Farm.countDocuments({ verificationStatus: "Approved" }),
    Booking.aggregate([
      { $match: matchRange },
      {
        $group: {
          _id: "$farmer",
          totalBookings: { $sum: 1 },
          confirmedBookings: {
            $sum: {
              $cond: [
                { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                1,
                0,
              ],
            },
          },
          simulatedValue: {
            $sum: {
              $cond: [
                { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                "$totalAmount",
                0,
              ],
            },
          },
        },
      },
      { $sort: { totalBookings: -1, simulatedValue: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: "farmerprofiles",
          localField: "_id",
          foreignField: "_id",
          as: "profile",
        },
      },
      { $unwind: { path: "$profile", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          farmerId: "$_id",
          fullName: { $ifNull: ["$profile.fullName", "Verified Host"] },
          district: { $ifNull: ["$profile.district", ""] },
          state: { $ifNull: ["$profile.state", ""] },
          totalBookings: 1,
          confirmedBookings: 1,
          simulatedValue: 1,
        },
      },
    ]),
    FarmReview.aggregate([
      {
        $group: {
          _id: null,
          avgRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
  ]);

  return {
    totalFarmers,
    verifiedFarmers,
    pendingFarmerVerification,
    totalActiveFarms,
    averagePlatformRating: avgRatingAgg[0]
      ? Number(avgRatingAgg[0].avgRating.toFixed(2))
      : 0,
    totalReviews: avgRatingAgg[0]?.totalReviews || 0,
    topFarmers: topFarmersAgg,
  };
}

async function getDestinationAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [bookedDest, searchedDest, activitiesAgg] = await Promise.all([
    Booking.aggregate([
      { $match: matchRange },
      {
        $lookup: {
          from: "farms",
          localField: "farm",
          foreignField: "_id",
          as: "farmDoc",
        },
      },
      { $unwind: "$farmDoc" },
      {
        $group: {
          _id: {
            district: "$farmDoc.location.district",
            state: "$farmDoc.location.state",
          },
          bookings: { $sum: 1 },
          simulatedRevenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { bookings: -1 } },
      { $limit: 8 },
    ]),
    SearchEvent.aggregate([
      { $match: { ...matchRange, destination: { $ne: "" } } },
      {
        $group: {
          _id: "$destination",
          searches: { $sum: 1 },
        },
      },
      { $sort: { searches: -1 } },
      { $limit: 8 },
    ]),
    Farm.aggregate([
      { $match: { verificationStatus: "Approved" } },
      { $unwind: "$cultivatedCrops" },
      { $group: { _id: "$cultivatedCrops", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
  ]);

  return {
    mostBookedDestinations: bookedDest.map((d) => ({
      destination: d._id.district || d._id.state || "Unknown",
      state: d._id.state || "",
      bookings: d.bookings,
      simulatedRevenue: d.simulatedRevenue,
    })),
    mostSearchedDestinations: searchedDest.map((s) => ({
      destination: s._id,
      searches: s.searches,
    })),
    popularActivities: activitiesAgg.map((a) => ({
      activity: a._id,
      farmsCount: a.count,
    })),
  };
}

async function getTopFarmsAnalytics(params) {
  const { startDate, endDate } = parseDateRange(params);
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };

  const [topBooked, highestRated] = await Promise.all([
    Booking.aggregate([
      { $match: matchRange },
      {
        $group: {
          _id: "$farm",
          bookings: { $sum: 1 },
          confirmedBookings: {
            $sum: {
              $cond: [
                { $in: ["$lifecycleStatus", ["CONFIRMED", "COMPLETED"]] },
                1,
                0,
              ],
            },
          },
          simulatedRevenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { bookings: -1, simulatedRevenue: -1 } },
      { $limit: 8 },
      {
        $lookup: {
          from: "farms",
          localField: "_id",
          foreignField: "_id",
          as: "farm",
        },
      },
      { $unwind: "$farm" },
      {
        $lookup: {
          from: "farmreviews",
          localField: "_id",
          foreignField: "farmId",
          as: "reviews",
        },
      },
      {
        $project: {
          farmId: "$_id",
          farmName: "$farm.farmName",
          district: "$farm.location.district",
          state: "$farm.location.state",
          bookings: 1,
          confirmedBookings: 1,
          simulatedRevenue: 1,
          averageRating: {
            $cond: [
              { $gt: [{ $size: "$reviews" }, 0] },
              { $round: [{ $avg: "$reviews.rating" }, 2] },
              0,
            ],
          },
        },
      },
    ]),
    FarmReview.aggregate([
      {
        $group: {
          _id: "$farmId",
          averageRating: { $avg: "$rating" },
          reviewCount: { $sum: 1 },
        },
      },
      { $sort: { averageRating: -1, reviewCount: -1 } },
      { $limit: 6 },
      {
        $lookup: {
          from: "farms",
          localField: "_id",
          foreignField: "_id",
          as: "farm",
        },
      },
      { $unwind: "$farm" },
      {
        $project: {
          farmId: "$_id",
          farmName: "$farm.farmName",
          district: "$farm.location.district",
          averageRating: { $round: ["$averageRating", 2] },
          reviewCount: 1,
        },
      },
    ]),
  ]);

  return {
    topFarms: topBooked,
    highestRatedFarms: highestRated,
  };
}

async function getRecentActivities({ from = "", to = "", range = "30d", limit = 20 } = {}) {
  const { startDate, endDate } = parseDateRange({ range, from, to });
  const matchRange = { createdAt: { $gte: startDate, $lte: endDate } };
  const cap = Math.min(50, Math.max(5, Number(limit) || 20));

  const [users, farms, bookings, payments] = await Promise.all([
    User.find({ role: { $in: ["tourist", "farmer"] }, ...matchRange })
      .select("name role createdAt")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Farm.find(matchRange)
      .select("farmName verificationStatus createdAt updatedAt")
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Booking.find(matchRange)
      .populate("farm", "farmName")
      .select("bookingCode lifecycleStatus cancellationRequest createdAt updatedAt")
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
    Payment.find({
      ...matchRange,
      status: { $in: ["SUCCESS", "REFUNDED"] },
    })
      .select("paymentReference amount status createdAt updatedAt")
      .sort({ updatedAt: -1 })
      .limit(10)
      .lean(),
  ]);

  const feed = [];

  for (const u of users) {
    feed.push({
      id: `user-${u._id}`,
      category: "registration",
      title: `New ${u.role} registered`,
      description: `${u.name} joined RuralRoots`,
      timestamp: u.createdAt,
    });
  }
  for (const f of farms) {
    feed.push({
      id: `farm-${f._id}`,
      category: "farm",
      title: `Farm ${f.verificationStatus}`,
      description: f.farmName,
      timestamp: f.updatedAt || f.createdAt,
    });
  }
  for (const b of bookings) {
    const isCancel =
      b.cancellationRequest?.status && b.cancellationRequest.status !== "NONE";
    feed.push({
      id: `bk-${b._id}`,
      category: isCancel ? "cancellation" : "booking",
      title: isCancel
        ? `Cancellation ${b.cancellationRequest.status} (${b.bookingCode})`
        : `Booking ${b.lifecycleStatus} (${b.bookingCode})`,
      description: b.farm?.farmName || "Verified Farm",
      timestamp: b.updatedAt || b.createdAt,
    });
  }
  for (const p of payments) {
    feed.push({
      id: `pay-${p._id}`,
      category: p.status === "REFUNDED" ? "refund" : "payment",
      title:
        p.status === "REFUNDED"
          ? `Simulated Refund (${p.paymentReference})`
          : `Simulated Payment (${p.paymentReference})`,
      description: `₹${p.amount} (Demo Mode)`,
      timestamp: p.updatedAt || p.createdAt,
    });
  }

  feed.sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return feed.slice(0, cap);
}

module.exports = {
  parseDateRange,
  getOverviewAnalytics,
  getBookingAnalytics,
  getRevenueAnalytics,
  getUserAnalytics,
  getFarmerAnalytics,
  getDestinationAnalytics,
  getTopFarmsAnalytics,
  getRecentActivities,
};
