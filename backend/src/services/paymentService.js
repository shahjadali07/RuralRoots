const crypto = require("crypto");
const mongoose = require("mongoose");
const { Payment, PAYMENT_METHODS } = require("../models/Payment");
const { Booking } = require("../models/Booking");
const { FarmerProfile } = require("../models/FarmerProfile");
const {
  reserveSlotCapacity,
  releaseSlotCapacity,
} = require("./bookingService");
const { notifyUser } = require("./notificationService");
const { generatePaymentReceiptPdf } = require("../utils/pdfReceipt");
const ApiError = require("../utils/ApiError");

function generatePaymentRef(prefix = "PAY") {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

async function createPaymentAttempt({ user, bookingId, paymentMethod, amount }) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }
  const method = String(paymentMethod || "").toUpperCase();
  if (!PAYMENT_METHODS.includes(method)) {
    throw new ApiError(
      400,
      `Payment method must be one of: ${PAYMENT_METHODS.join(", ")}.`
    );
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }
  if (booking.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only initiate payment for your own booking.");
  }
  if (["cancelled", "rejected", "completed"].includes(booking.status)) {
    throw new ApiError(
      400,
      `Cannot pay for a booking with status "${booking.status}".`
    );
  }
  if (booking.paymentStatus === "paid") {
    throw new ApiError(409, "This booking has already been paid.");
  }

  const existingSuccess = await Payment.findOne({
    bookingId: booking._id,
    status: "SUCCESS",
  }).lean();
  if (existingSuccess) {
    throw new ApiError(409, "A successful payment already exists for this booking.");
  }

  // Always calculate/verify amount from the MongoDB booking record
  const authoritativeAmount = Number(booking.totalAmount);
  if (
    amount !== undefined &&
    amount !== null &&
    Number(amount) !== authoritativeAmount
  ) {
    throw new ApiError(
      400,
      "Submitted payment amount does not match the authoritative booking total."
    );
  }

  const payment = await Payment.create({
    userId: user._id,
    bookingId: booking._id,
    farmerId: booking.farmer,
    farmId: booking.farm,
    paymentReference: generatePaymentRef("PAY"),
    amount: authoritativeAmount,
    currency: "INR",
    paymentMethod: method,
    status: "PENDING",
    transactionType: "DEMO_PAYMENT",
    isDemo: true,
  });

  return payment;
}

async function processSimulatedPayment({
  user,
  paymentId,
  outcome,
  failureReason = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }
  const normalizedOutcome = String(outcome || "").toUpperCase();
  if (!["SUCCESS", "FAILED", "CANCELLED"].includes(normalizedOutcome)) {
    throw new ApiError(
      400,
      "Simulated outcome must be SUCCESS, FAILED, or CANCELLED."
    );
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment record not found.");
  }
  if (payment.userId.toString() !== user._id.toString()) {
    throw new ApiError(403, "You are not authorized to process this payment.");
  }
  if (payment.status !== "PENDING") {
    throw new ApiError(
      409,
      `Payment has already been processed with status "${payment.status}".`
    );
  }

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) {
    throw new ApiError(404, "Associated booking not found.");
  }

  if (normalizedOutcome === "SUCCESS") {
    const existingSuccess = await Payment.findOne({
      bookingId: booking._id,
      status: "SUCCESS",
      _id: { $ne: payment._id },
    }).lean();
    if (existingSuccess) {
      throw new ApiError(409, "Booking already has a completed payment.");
    }

    // Reserve slot capacity atomically if booking is still pending
    if (booking.status === "pending") {
      const reserved = await reserveSlotCapacity(
        booking.availability,
        booking.timeSlot,
        booking.visitors
      );
      if (!reserved) {
        payment.status = "FAILED";
        payment.failureReason =
          "Insufficient remaining slot capacity for this booking.";
        await payment.save();
        throw new ApiError(
          409,
          "Insufficient remaining slot capacity or date is no longer available."
        );
      }
      booking.status = "confirmed";
    } else if (booking.status !== "confirmed") {
      throw new ApiError(
        400,
        `Cannot confirm booking in "${booking.status}" status.`
      );
    }

    booking.paymentStatus = "paid";
    await booking.save();

    payment.status = "SUCCESS";
    payment.paidAt = new Date();
    payment.receiptNumber = generatePaymentRef("RCPT");
    await payment.save();

    const populatedBooking = await Booking.findById(booking._id)
      .populate("farm", "farmName location")
      .populate("farmer", "userId fullName")
      .lean();

    await notifyUser({
      recipientId: user._id,
      recipientRole: "tourist",
      title: `Demo Payment Confirmed (${booking.bookingCode})`,
      message: `Simulated payment ${payment.paymentReference} (₹${payment.amount}) succeeded and your booking is confirmed.`,
      type: "booking",
      relatedId: booking._id,
    });

    if (populatedBooking?.farmer?.userId) {
      await notifyUser({
        recipientId: populatedBooking.farmer.userId,
        recipientRole: "farmer",
        title: `Confirmed Booking & Demo Payment (${booking.bookingCode})`,
        message: `${user.name} completed simulated payment (${payment.paymentReference}) for ${booking.bookingDate}.`,
        type: "booking",
        relatedId: booking._id,
      });
    }
  } else if (normalizedOutcome === "FAILED") {
    payment.status = "FAILED";
    payment.failureReason =
      String(failureReason || "").trim() ||
      "Simulated payment failure (Demo Mode)";
    await payment.save();

    booking.paymentStatus = "failed";
    await booking.save();
  } else {
    payment.status = "CANCELLED";
    payment.failureReason = "Payment cancelled by tourist (Demo Mode)";
    await payment.save();
  }

  const populatedPayment = await Payment.findById(payment._id)
    .populate("bookingId", "bookingCode bookingDate timeSlot visitors status paymentStatus totalAmount")
    .populate("farmId", "farmName location farmImages")
    .lean();

  return { payment: populatedPayment, booking };
}

async function refundSimulatedPayment({ user, paymentId, reason = "" }) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) {
    throw new ApiError(404, "Payment record not found.");
  }
  if (payment.userId.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only request a refund for your own payment.");
  }
  if (payment.status === "REFUNDED") {
    throw new ApiError(409, "This payment has already been refunded.");
  }
  if (payment.status !== "SUCCESS") {
    throw new ApiError(
      400,
      `Only SUCCESS payments are eligible for refund (current status: ${payment.status}).`
    );
  }

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) {
    throw new ApiError(404, "Associated booking not found.");
  }
  if (!["pending", "confirmed"].includes(booking.status)) {
    throw new ApiError(
      400,
      `Booking in "${booking.status}" status is not eligible for cancellation refund.`
    );
  }

  if (booking.status === "confirmed") {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
  }

  booking.status = "cancelled";
  booking.paymentStatus = "refunded";
  booking.cancellationReason =
    String(reason || "").trim() || "Simulated refund requested (Demo Mode)";
  await booking.save();

  payment.status = "REFUNDED";
  payment.transactionType = "DEMO_REFUND";
  payment.refundedAt = new Date();
  payment.refundReference = generatePaymentRef("RFND");
  await payment.save();

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Demo Refund Issued (${booking.bookingCode})`,
      message: `Simulated payment ${payment.paymentReference} was refunded and booking ${booking.bookingCode} was cancelled.`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  await notifyUser({
    recipientId: user._id,
    recipientRole: "tourist",
    title: `Demo Refund Processed (${payment.refundReference})`,
    message: `Simulated refund of ₹${payment.amount} for booking ${booking.bookingCode} has been processed.`,
    type: "booking",
    relatedId: booking._id,
  });

  return { payment, booking };
}

async function getMyPayments(userId) {
  return Payment.find({ userId })
    .populate("bookingId", "bookingCode bookingDate timeSlot visitors status paymentStatus")
    .populate("farmId", "farmName location farmImages")
    .sort({ createdAt: -1 })
    .lean();
}

async function getPaymentDetails({ user, paymentId }) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }

  const payment = await Payment.findById(paymentId)
    .populate("userId", "name email")
    .populate("bookingId", "bookingCode bookingDate checkOutDate timeSlot visitors adults children status paymentStatus totalAmount pricePerVisitor")
    .populate("farmId", "farmName location farmImages")
    .lean();

  if (!payment) {
    throw new ApiError(404, "Payment record not found.");
  }

  const isOwner = payment.userId?._id?.toString() === user._id.toString();
  let isFarmerOwner = false;
  if (user.role === "farmer") {
    const fp = await FarmerProfile.findOne({ userId: user._id })
      .select("_id")
      .lean();
    isFarmerOwner = Boolean(fp && fp._id.toString() === payment.farmerId.toString());
  }

  if (!isOwner && !isFarmerOwner && user.role !== "admin") {
    throw new ApiError(403, "You are not authorized to view this payment.");
  }

  return payment;
}

async function buildPaymentReceipt({ user, paymentId }) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }

  const payment = await Payment.findById(paymentId)
    .populate("userId", "name email")
    .populate("bookingId", "bookingCode bookingDate checkOutDate timeSlot visitors")
    .populate("farmId", "farmName location")
    .lean();

  if (!payment) {
    throw new ApiError(404, "Payment record not found.");
  }
  if (payment.userId?._id?.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only download receipts for your own payments.");
  }
  if (payment.status !== "SUCCESS") {
    throw new ApiError(
      400,
      "PDF receipts are only generated for successful payments."
    );
  }

  const booking = payment.bookingId || {};
  const farm = payment.farmId || {};
  const bookingDates =
    booking.checkOutDate && booking.checkOutDate !== booking.bookingDate
      ? `${booking.bookingDate} to ${booking.checkOutDate}`
      : `${booking.bookingDate || "N/A"} (${booking.timeSlot || "Day Visit"})`;

  const pdfBuffer = generatePaymentReceiptPdf({
    receiptNumber: payment.receiptNumber || payment.paymentReference,
    touristName: payment.userId?.name || user.name,
    farmName: farm.farmName || "Verified RuralRoots Farm",
    bookingReference: booking.bookingCode || "N/A",
    bookingDates,
    amount: payment.amount,
    currency: payment.currency || "INR",
    paymentMethod: payment.paymentMethod,
    paymentReference: payment.paymentReference,
    paymentDate: new Date(payment.paidAt || payment.updatedAt).toISOString().slice(0, 10),
  });

  return {
    filename: `RuralRoots-Receipt-${payment.paymentReference}.pdf`,
    buffer: pdfBuffer,
  };
}

async function getFarmerEarningsOverview(farmerUserId) {
  const fp = await FarmerProfile.findOne({ userId: farmerUserId })
    .select("_id fullName")
    .lean();
  if (!fp) {
    return {
      isDemo: true,
      disclaimer:
        "Simulated demo earnings only — no real financial transactions have occurred.",
      totalConfirmedValue: 0,
      paidBookingsCount: 0,
      refundedAmount: 0,
      refundedCount: 0,
      records: [],
    };
  }

  const records = await Payment.find({
    farmerId: fp._id,
    status: { $in: ["SUCCESS", "REFUNDED"] },
  })
    .populate("bookingId", "bookingCode bookingDate timeSlot visitors status")
    .populate("farmId", "farmName")
    .populate("userId", "name")
    .sort({ createdAt: -1 })
    .lean();

  let totalConfirmedValue = 0;
  let paidBookingsCount = 0;
  let refundedAmount = 0;
  let refundedCount = 0;

  for (const r of records) {
    if (r.status === "SUCCESS") {
      totalConfirmedValue += r.amount || 0;
      paidBookingsCount += 1;
    } else if (r.status === "REFUNDED") {
      refundedAmount += r.amount || 0;
      refundedCount += 1;
    }
  }

  return {
    isDemo: true,
    disclaimer:
      "Simulated demo earnings only — no real money has been charged or transferred.",
    totalConfirmedValue,
    paidBookingsCount,
    refundedAmount,
    refundedCount,
    records,
  };
}

async function requestSimulatedRefund({ user, paymentId, reason = "" }) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }
  const payment = await Payment.findById(paymentId);
  if (!payment) throw new ApiError(404, "Payment record not found.");
  if (payment.userId.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only request a refund for your own payment.");
  }
  if (payment.status === "REFUNDED") {
    throw new ApiError(409, "This payment has already been refunded.");
  }
  if (payment.status !== "SUCCESS") {
    throw new ApiError(
      400,
      `Only SUCCESS payments can request a refund (current status: ${payment.status}).`
    );
  }
  if (payment.refundRequestStatus === "REQUESTED") {
    throw new ApiError(409, "A refund request is already pending admin review.");
  }

  payment.refundRequestStatus = "REQUESTED";
  payment.refundRequestReason =
    String(reason || "").trim() || "Tourist requested simulated refund";
  await payment.save();

  return payment;
}

async function decideSimulatedRefund({
  adminUser,
  paymentId,
  decision,
  decisionReason = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(paymentId)) {
    throw new ApiError(400, "Invalid payment ID.");
  }
  const normalized = String(decision || "").toUpperCase();
  if (!["APPROVE", "REJECT"].includes(normalized)) {
    throw new ApiError(400, "Decision must be APPROVE or REJECT.");
  }

  const payment = await Payment.findById(paymentId);
  if (!payment) throw new ApiError(404, "Payment record not found.");

  if (payment.status === "REFUNDED") {
    throw new ApiError(409, "This payment has already been refunded.");
  }
  if (payment.status !== "SUCCESS") {
    throw new ApiError(400, "Only SUCCESS payments can be refunded.");
  }

  if (normalized === "REJECT") {
    payment.refundRequestStatus = "REJECTED";
    payment.refundDecisionReason =
      String(decisionReason || "").trim() || "Refund request declined by admin";
    await payment.save();

    await notifyUser({
      recipientId: payment.userId,
      recipientRole: "tourist",
      title: `Refund Request Rejected (${payment.paymentReference})`,
      message: payment.refundDecisionReason,
      type: "booking",
      relatedId: payment.bookingId,
    });
    return { payment, booking: null };
  }

  // APPROVE -> reuse deterministic refund + slot capacity release
  const booking = await Booking.findById(payment.bookingId);
  if (booking && booking.status === "confirmed") {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
  }
  if (booking && ["pending", "confirmed"].includes(booking.status)) {
    booking.status = "cancelled";
    booking.paymentStatus = "refunded";
    booking.cancellationReason =
      String(decisionReason || "").trim() ||
      payment.refundRequestReason ||
      "Approved simulated refund";
    await booking.save();
  }

  payment.status = "REFUNDED";
  payment.transactionType = "DEMO_REFUND";
  payment.refundStatus = "FULL_SIMULATED";
  payment.refundAmount = payment.amount;
  payment.refundPercentage = 100;
  payment.refundRequestStatus = "APPROVED";
  payment.refundDecisionReason =
    String(decisionReason || "").trim() || `Approved by ${adminUser.name}`;
  payment.refundedAt = new Date();
  payment.refundReference = generatePaymentRef("RFND");
  await payment.save();

  await notifyUser({
    recipientId: payment.userId,
    recipientRole: "tourist",
    title: `Simulated Refund Approved (${payment.refundReference})`,
    message: `Simulated refund of ₹${payment.amount} for ${payment.paymentReference} has been approved (Demo Mode).`,
    type: "booking",
    relatedId: payment.bookingId,
  });

  return { payment, booking };
}

async function getAdminAllPayments({ status = "ALL" } = {}) {
  const filter = {};
  const upper = String(status || "ALL").toUpperCase();
  if (upper !== "ALL") {
    filter.status = upper;
  }

  const [summaryAgg, payments] = await Promise.all([
    Payment.aggregate([
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          successfulCount: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCESS"] }, 1, 0] },
          },
          failedCount: {
            $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
          },
          refundedCount: {
            $sum: { $cond: [{ $eq: ["$status", "REFUNDED"] }, 1, 0] },
          },
          pendingCount: {
            $sum: { $cond: [{ $eq: ["$status", "PENDING"] }, 1, 0] },
          },
          totalSimulatedAmount: {
            $sum: {
              $cond: [
                { $in: ["$status", ["SUCCESS", "REFUNDED"]] },
                "$amount",
                0,
              ],
            },
          },
        },
      },
    ]),
    Payment.find(filter)
      .populate("userId", "name email")
      .populate("bookingId", "bookingCode bookingDate timeSlot visitors status")
      .populate("farmId", "farmName location")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean(),
  ]);

  const summary = summaryAgg[0] || {
    totalTransactions: 0,
    successfulCount: 0,
    failedCount: 0,
    refundedCount: 0,
    pendingCount: 0,
    totalSimulatedAmount: 0,
  };

  return {
    isDemo: true,
    summary,
    payments,
  };
}

module.exports = {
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
};
