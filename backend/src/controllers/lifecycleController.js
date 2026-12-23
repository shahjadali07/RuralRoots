const asyncHandler = require("../utils/asyncHandler");
const {
  getCancellationQuote,
  requestTouristCancellation,
  requestFarmerCancellation,
  listCancellationRequests,
  decideCancellationRequest,
  quoteBookingModification,
  requestBookingModification,
  decideBookingModification,
  getUserCancellationHistory,
} = require("../services/lifecycleService");

const getCancellationQuoteHandler = asyncHandler(async (req, res) => {
  const quote = await getCancellationQuote({
    user: req.user,
    bookingId: req.params.id,
  });
  res.status(200).json({ success: true, quote });
});

const requestTouristCancellationHandler = asyncHandler(async (req, res) => {
  const { reason, comments = "" } = req.body || {};
  const result = await requestTouristCancellation({
    user: req.user,
    bookingId: req.params.id,
    reason,
    comments,
  });
  res.status(200).json({
    success: true,
    message: "Cancellation request submitted for admin review.",
    booking: result.booking,
    policy: result.policy,
  });
});

const requestFarmerCancellationHandler = asyncHandler(async (req, res) => {
  const { reason, comments = "" } = req.body || {};
  const result = await requestFarmerCancellation({
    user: req.user,
    bookingId: req.params.id,
    reason,
    comments,
  });
  res.status(200).json({
    success: true,
    message: "Farmer cancellation request submitted for admin review.",
    booking: result.booking,
    policy: result.policy,
  });
});

const quoteBookingModificationHandler = asyncHandler(async (req, res) => {
  const {
    requestedCheckInDate,
    requestedCheckOutDate = "",
    requestedVisitors,
  } = req.body || {};
  const quote = await quoteBookingModification({
    user: req.user,
    bookingId: req.params.id,
    requestedCheckInDate,
    requestedCheckOutDate,
    requestedVisitors,
  });
  res.status(200).json({ success: true, quote });
});

const requestBookingModificationHandler = asyncHandler(async (req, res) => {
  const {
    requestedCheckInDate,
    requestedCheckOutDate = "",
    requestedVisitors,
    reason = "",
    confirm,
  } = req.body || {};
  const result = await requestBookingModification({
    user: req.user,
    bookingId: req.params.id,
    requestedCheckInDate,
    requestedCheckOutDate,
    requestedVisitors,
    reason,
    confirm,
  });
  res.status(200).json({
    success: true,
    message: "Booking modification request submitted for host/admin approval.",
    booking: result.booking,
    quote: result.quote,
  });
});

const decideBookingModificationHandler = asyncHandler(async (req, res) => {
  const { decision, decisionReason = "" } = req.body || {};
  const booking = await decideBookingModification({
    actorUser: req.user,
    bookingId: req.params.id,
    decision,
    decisionReason,
  });
  res.status(200).json({
    success: true,
    message: `Booking modification ${String(decision).toLowerCase()}ed.`,
    booking,
  });
});

const getCancellationHistoryHandler = asyncHandler(async (req, res) => {
  const history = await getUserCancellationHistory(req.user);
  res.status(200).json({ success: true, history });
});

const listAdminCancellationsHandler = asyncHandler(async (req, res) => {
  const { status = "all", from = "", to = "" } = req.query;
  const requests = await listCancellationRequests({ status, from, to });
  res.status(200).json({ success: true, requests });
});

const decideAdminCancellationHandler = asyncHandler(async (req, res) => {
  const { decision, adminDecisionReason = "" } = req.body || {};
  const result = await decideCancellationRequest({
    adminUser: req.user,
    bookingId: req.params.id,
    decision,
    adminDecisionReason,
  });
  res.status(200).json({
    success: true,
    message: `Cancellation request ${String(decision).toLowerCase()} processed.`,
    booking: result.booking,
    payment: result.payment,
    refundInfo: result.refundInfo,
  });
});

module.exports = {
  getCancellationQuoteHandler,
  requestTouristCancellationHandler,
  requestFarmerCancellationHandler,
  quoteBookingModificationHandler,
  requestBookingModificationHandler,
  decideBookingModificationHandler,
  getCancellationHistoryHandler,
  listAdminCancellationsHandler,
  decideAdminCancellationHandler,
};
