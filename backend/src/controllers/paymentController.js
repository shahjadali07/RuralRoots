const asyncHandler = require("../utils/asyncHandler");
const {
  createPaymentAttempt,
  processSimulatedPayment,
  refundSimulatedPayment,
  requestSimulatedRefund,
  decideSimulatedRefund,
  getAdminAllPayments,
  getMyPayments,
  getPaymentDetails,
  buildPaymentReceipt,
  getFarmerEarningsOverview,
} = require("../services/paymentService");

// POST /api/payments/create (Tourist)
const createPaymentHandler = asyncHandler(async (req, res) => {
  const { bookingId, paymentMethod, amount } = req.body || {};
  const payment = await createPaymentAttempt({
    user: req.user,
    bookingId,
    paymentMethod,
    amount,
  });

  res.status(201).json({
    success: true,
    isDemo: true,
    message: "Simulated payment attempt created (Demo Mode).",
    payment,
  });
});

// POST /api/payments/:paymentId/process (Tourist)
const processPaymentHandler = asyncHandler(async (req, res) => {
  const { paymentId } = req.params;
  const { outcome, failureReason = "" } = req.body || {};
  const result = await processSimulatedPayment({
    user: req.user,
    paymentId,
    outcome,
    failureReason,
  });

  res.status(200).json({
    success: true,
    isDemo: true,
    message:
      result.payment.status === "SUCCESS"
        ? "Simulated payment succeeded and booking confirmed (Demo Mode)."
        : result.payment.status === "FAILED"
        ? "Simulated payment failed (Demo Mode)."
        : "Simulated payment cancelled (Demo Mode).",
    payment: result.payment,
    booking: result.booking,
  });
});

// GET /api/payments/my-payments (Tourist)
const getMyPaymentsHandler = asyncHandler(async (req, res) => {
  const payments = await getMyPayments(req.user._id);
  res.status(200).json({
    success: true,
    isDemo: true,
    payments,
  });
});

// GET /api/payments/farmer-earnings (Farmer)
const getFarmerEarningsHandler = asyncHandler(async (req, res) => {
  const earnings = await getFarmerEarningsOverview(req.user._id);
  res.status(200).json({
    success: true,
    earnings,
  });
});

// GET /api/payments/:paymentId
const getPaymentByIdHandler = asyncHandler(async (req, res) => {
  const payment = await getPaymentDetails({
    user: req.user,
    paymentId: req.params.paymentId,
  });
  res.status(200).json({
    success: true,
    isDemo: true,
    payment,
  });
});

// POST /api/payments/:paymentId/refund (Tourist)
const refundPaymentHandler = asyncHandler(async (req, res) => {
  const result = await refundSimulatedPayment({
    user: req.user,
    paymentId: req.params.paymentId,
    reason: req.body?.reason || "",
  });

  res.status(200).json({
    success: true,
    isDemo: true,
    message: "Simulated refund processed and booking cancelled (Demo Mode).",
    payment: result.payment,
    booking: result.booking,
  });
});

// GET /api/payments/:paymentId/receipt (Tourist)
const downloadReceiptHandler = asyncHandler(async (req, res) => {
  const { filename, buffer } = await buildPaymentReceipt({
    user: req.user,
    paymentId: req.params.paymentId,
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  res.status(200).send(buffer);
});

// POST /api/payments/:paymentId/request-refund (Tourist)
const requestRefundHandler = asyncHandler(async (req, res) => {
  const payment = await requestSimulatedRefund({
    user: req.user,
    paymentId: req.params.paymentId,
    reason: req.body?.reason || "",
  });
  res.status(200).json({
    success: true,
    isDemo: true,
    message: "Refund request submitted for admin review (Demo Mode).",
    payment,
  });
});

// PATCH /api/payments/:paymentId/refund-decision (Admin)
const decideRefundHandler = asyncHandler(async (req, res) => {
  const { decision, decisionReason = "" } = req.body || {};
  const result = await decideSimulatedRefund({
    adminUser: req.user,
    paymentId: req.params.paymentId,
    decision,
    decisionReason,
  });
  res.status(200).json({
    success: true,
    isDemo: true,
    message: `Refund request ${String(decision).toLowerCase()}ed (Demo Mode).`,
    payment: result.payment,
    booking: result.booking,
  });
});

// GET /api/payments/admin/all (Admin)
const getAdminAllPaymentsHandler = asyncHandler(async (req, res) => {
  const data = await getAdminAllPayments({ status: req.query?.status || "ALL" });
  res.status(200).json({
    success: true,
    ...data,
  });
});

module.exports = {
  createPaymentHandler,
  processPaymentHandler,
  getMyPaymentsHandler,
  getFarmerEarningsHandler,
  getPaymentByIdHandler,
  refundPaymentHandler,
  requestRefundHandler,
  decideRefundHandler,
  getAdminAllPaymentsHandler,
  downloadReceiptHandler,
};
