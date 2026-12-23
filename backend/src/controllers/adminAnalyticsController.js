const asyncHandler = require("../utils/asyncHandler");
const {
  getOverviewAnalytics,
  getBookingAnalytics,
  getRevenueAnalytics,
  getUserAnalytics,
  getFarmerAnalytics,
  getDestinationAnalytics,
  getTopFarmsAnalytics,
  getRecentActivities,
} = require("../services/adminAnalyticsService");

const getOverviewHandler = asyncHandler(async (req, res) => {
  const overview = await getOverviewAnalytics(req.query);
  res.status(200).json({ success: true, overview });
});

const getBookingsHandler = asyncHandler(async (req, res) => {
  const bookings = await getBookingAnalytics(req.query);
  res.status(200).json({ success: true, bookings });
});

const getRevenueHandler = asyncHandler(async (req, res) => {
  const revenue = await getRevenueAnalytics(req.query);
  res.status(200).json({ success: true, revenue });
});

const getUsersHandler = asyncHandler(async (req, res) => {
  const users = await getUserAnalytics(req.query);
  res.status(200).json({ success: true, users });
});

const getFarmersHandler = asyncHandler(async (req, res) => {
  const farmers = await getFarmerAnalytics(req.query);
  res.status(200).json({ success: true, farmers });
});

const getDestinationsHandler = asyncHandler(async (req, res) => {
  const destinations = await getDestinationAnalytics(req.query);
  res.status(200).json({ success: true, destinations });
});

const getTopFarmsHandler = asyncHandler(async (req, res) => {
  const topFarms = await getTopFarmsAnalytics(req.query);
  res.status(200).json({ success: true, topFarms });
});

const getActivitiesHandler = asyncHandler(async (req, res) => {
  const activities = await getRecentActivities(req.query);
  res.status(200).json({ success: true, activities });
});

module.exports = {
  getOverviewHandler,
  getBookingsHandler,
  getRevenueHandler,
  getUsersHandler,
  getFarmersHandler,
  getDestinationsHandler,
  getTopFarmsHandler,
  getActivitiesHandler,
};
