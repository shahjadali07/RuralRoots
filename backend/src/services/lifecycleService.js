const crypto = require("crypto");
const mongoose = require("mongoose");
const { Booking } = require("../models/Booking");
const { Payment } = require("../models/Payment");
const { Availability } = require("../models/Availability");
const { FarmerProfile } = require("../models/FarmerProfile");
const { User } = require("../models/User");
const { AdminActivityLog } = require("../models/AdminActivityLog");
const {
  reserveSlotCapacity,
  releaseSlotCapacity,
} = require("./bookingService");
const { notifyUser } = require("./notificationService");
const { evaluateCancellationRefund } = require("../config/cancellationPolicy");
const ApiError = require("../utils/ApiError");

const VALID_LIFECYCLE_TRANSITIONS = {
  PENDING_PAYMENT: [
    "CONFIRMED",
    "CANCELLED",
    "EXPIRED",
    "CANCELLATION_REQUESTED",
  ],
  CONFIRMED: [
    "COMPLETED",
    "CANCELLATION_REQUESTED",
    "UNDER_REVIEW",
    "CANCELLED",
  ],
  CANCELLATION_REQUESTED: ["UNDER_REVIEW", "CANCELLED", "CONFIRMED"],
  UNDER_REVIEW: ["CANCELLED", "CONFIRMED"],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
};

function assertValidTransition(fromStatus, toStatus) {
  const allowed = VALID_LIFECYCLE_TRANSITIONS[fromStatus] || [];
  if (!allowed.includes(toStatus)) {
    throw new ApiError(
      400,
      `Invalid booking lifecycle transition from "${fromStatus}" to "${toStatus}".`
    );
  }
}

function generateRefundRef() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RFND-${y}${m}${d}-${rand}`;
}

async function notifyAllAdmins({ title, message, relatedId }) {
  const admins = await User.find({ role: "admin", accountStatus: "active" })
    .select("_id")
    .lean();
  await Promise.all(
    admins.map((a) =>
      notifyUser({
        recipientId: a._id,
        recipientRole: "admin",
        title,
        message,
        type: "booking",
        relatedId,
      })
    )
  );
}

async function findPaidPaymentForBooking(bookingId) {
  return Payment.findOne({
    bookingId,
    status: "SUCCESS",
  });
}

async function getCancellationQuote({ user, bookingId }) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }

  const booking = await Booking.findById(bookingId).lean();
  if (!booking) throw new ApiError(404, "Booking not found.");

  let initiatorRole = "tourist";
  if (user.role === "tourist") {
    if (booking.customer.toString() !== user._id.toString()) {
      throw new ApiError(403, "You can only view cancellation quotes for your own bookings.");
    }
  } else if (user.role === "farmer") {
    const fp = await FarmerProfile.findOne({ userId: user._id })
      .select("_id")
      .lean();
    if (!fp || booking.farmer.toString() !== fp._id.toString()) {
      throw new ApiError(403, "You can only view quotes for bookings on your own farms.");
    }
    initiatorRole = "farmer";
  }

  const paidPayment = await findPaidPaymentForBooking(booking._id);
  const policy = evaluateCancellationRefund({
    bookingDate: booking.bookingDate,
    paidAmount: paidPayment ? paidPayment.amount : 0,
    initiatorRole,
  });

  return {
    bookingId: booking._id,
    bookingCode: booking.bookingCode,
    lifecycleStatus: booking.lifecycleStatus,
    hasPaidPayment: Boolean(paidPayment),
    policy,
  };
}

async function requestTouristCancellation({
  user,
  bookingId,
  reason,
  comments = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }
  const trimmedReason = String(reason || "").trim();
  if (trimmedReason.length < 3) {
    throw new ApiError(400, "Please select or provide a cancellation reason.");
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only request cancellation for your own booking.");
  }

  if (
    ["CANCELLATION_REQUESTED", "UNDER_REVIEW"].includes(booking.lifecycleStatus) ||
    ["PENDING", "UNDER_REVIEW"].includes(booking.cancellationRequest?.status)
  ) {
    throw new ApiError(
      409,
      "A cancellation request is already pending for this booking."
    );
  }

  assertValidTransition(booking.lifecycleStatus, "CANCELLATION_REQUESTED");

  const paidPayment = await findPaidPaymentForBooking(booking._id);
  const policy = evaluateCancellationRefund({
    bookingDate: booking.bookingDate,
    paidAmount: paidPayment ? paidPayment.amount : 0,
    initiatorRole: "tourist",
  });

  const prevLifecycle = booking.lifecycleStatus;
  booking.status = "CANCELLATION_REQUESTED";
  booking.cancellationRequest = {
    requestedByRole: "tourist",
    requestedByUserId: user._id,
    reason: trimmedReason,
    comments: String(comments || "").trim(),
    requestedAt: new Date(),
    status: "PENDING",
    estimatedRefundPercentage: policy.refundPercentage,
    estimatedRefundAmount: policy.refundAmount,
    adminId: null,
    adminDecisionReason: "",
    decidedAt: null,
  };
  booking.auditTrail.push({
    action: "CANCELLATION_REQUESTED",
    actorId: user._id,
    actorRole: "tourist",
    fromStatus: prevLifecycle,
    toStatus: "CANCELLATION_REQUESTED",
    note: trimmedReason,
  });
  await booking.save();

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Cancellation requested (${booking.bookingCode})`,
      message: `${user.name} requested cancellation for ${booking.bookingDate}. Reason: ${trimmedReason}.`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  await notifyAllAdmins({
    title: `Cancellation Request (${booking.bookingCode})`,
    message: `Tourist ${user.name} requested cancellation (Est. ${policy.refundPercentage}% simulated refund).`,
    relatedId: booking._id,
  });

  return { booking, policy };
}

async function requestFarmerCancellation({
  user,
  bookingId,
  reason,
  comments = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }
  const trimmedReason = String(reason || "").trim();
  if (trimmedReason.length < 3) {
    throw new ApiError(
      400,
      "A mandatory reason (at least 3 characters) is required for farmer cancellation."
    );
  }

  const fp = await FarmerProfile.findOne({ userId: user._id })
    .select("_id")
    .lean();
  if (!fp) {
    throw new ApiError(404, "Farmer profile not found.");
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.farmer.toString() !== fp._id.toString()) {
    throw new ApiError(
      403,
      "You can only request cancellation for bookings on your own farms."
    );
  }

  if (
    ["CANCELLATION_REQUESTED", "UNDER_REVIEW"].includes(booking.lifecycleStatus)
  ) {
    throw new ApiError(
      409,
      "A cancellation request is already pending for this booking."
    );
  }

  assertValidTransition(booking.lifecycleStatus, "CANCELLATION_REQUESTED");

  const paidPayment = await findPaidPaymentForBooking(booking._id);
  const policy = evaluateCancellationRefund({
    bookingDate: booking.bookingDate,
    paidAmount: paidPayment ? paidPayment.amount : 0,
    initiatorRole: "farmer",
  });

  const prevLifecycle = booking.lifecycleStatus;
  booking.status = "CANCELLATION_REQUESTED";
  booking.cancellationRequest = {
    requestedByRole: "farmer",
    requestedByUserId: user._id,
    reason: trimmedReason,
    comments: String(comments || "").trim(),
    requestedAt: new Date(),
    status: "PENDING",
    estimatedRefundPercentage: policy.refundPercentage,
    estimatedRefundAmount: policy.refundAmount,
    adminId: null,
    adminDecisionReason: "",
    decidedAt: null,
  };
  booking.auditTrail.push({
    action: "FARMER_CANCELLATION_REQUESTED",
    actorId: user._id,
    actorRole: "farmer",
    fromStatus: prevLifecycle,
    toStatus: "CANCELLATION_REQUESTED",
    note: trimmedReason,
  });
  await booking.save();

  await notifyUser({
    recipientId: booking.customer,
    recipientRole: "tourist",
    title: `Host requested cancellation (${booking.bookingCode})`,
    message: `The farm host requested to cancel booking ${booking.bookingCode}. Admin review is pending.`,
    type: "booking",
    relatedId: booking._id,
  });

  await notifyAllAdmins({
    title: `Farmer Cancellation Request (${booking.bookingCode})`,
    message: `Farmer ${user.name} requested cancellation. Reason: ${trimmedReason}.`,
    relatedId: booking._id,
  });

  return { booking, policy };
}

async function listCancellationRequests({ status = "all", from = "", to = "" }) {
  const filter = {
    "cancellationRequest.status": { $ne: "NONE" },
  };
  if (status && status !== "all") {
    filter["cancellationRequest.status"] = status.toUpperCase();
  }
  if (from || to) {
    filter.bookingDate = {};
    if (from) filter.bookingDate.$gte = from;
    if (to) filter.bookingDate.$lte = to;
  }

  const bookings = await Booking.find(filter)
    .populate("customer", "name email phone")
    .populate("farmer", "fullName userId")
    .populate("farm", "farmName location")
    .sort({ "cancellationRequest.requestedAt": -1, createdAt: -1 })
    .lean();

  const bookingIds = bookings.map((b) => b._id);
  const payments = bookingIds.length
    ? await Payment.find({ bookingId: { $in: bookingIds } })
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const paymentByBooking = new Map();
  for (const p of payments) {
    const k = p.bookingId.toString();
    if (!paymentByBooking.has(k) || p.status === "SUCCESS" || p.status === "REFUNDED") {
      paymentByBooking.set(k, p);
    }
  }

  return bookings.map((b) => {
    const pay = paymentByBooking.get(b._id.toString()) || null;
    const policy = evaluateCancellationRefund({
      bookingDate: b.bookingDate,
      paidAmount: pay && pay.status === "SUCCESS" ? pay.amount : 0,
      initiatorRole: b.cancellationRequest?.requestedByRole || "tourist",
    });
    return {
      ...b,
      payment: pay,
      refundCalculation: policy,
    };
  });
}

async function decideCancellationRequest({
  adminUser,
  bookingId,
  decision,
  adminDecisionReason = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }
  const normalizedDecision = String(decision || "").toUpperCase();
  if (!["UNDER_REVIEW", "APPROVE", "REJECT"].includes(normalizedDecision)) {
    throw new ApiError(
      400,
      "Decision must be UNDER_REVIEW, APPROVE, or REJECT."
    );
  }

  const reasonText = String(adminDecisionReason || "").trim();
  if (
    ["APPROVE", "REJECT"].includes(normalizedDecision) &&
    reasonText.length < 3
  ) {
    throw new ApiError(
      400,
      "Admin decision reason (at least 3 characters) is required."
    );
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, "Booking not found.");

  if (
    !["CANCELLATION_REQUESTED", "UNDER_REVIEW"].includes(
      booking.lifecycleStatus
    )
  ) {
    throw new ApiError(
      400,
      `Booking in "${booking.lifecycleStatus}" status does not have an active cancellation request.`
    );
  }

  const prevLifecycle = booking.lifecycleStatus;

  if (normalizedDecision === "UNDER_REVIEW") {
    assertValidTransition(prevLifecycle, "UNDER_REVIEW");
    booking.status = "UNDER_REVIEW";
    booking.cancellationRequest.status = "UNDER_REVIEW";
    booking.cancellationRequest.adminId = adminUser._id;
    booking.auditTrail.push({
      action: "CANCELLATION_UNDER_REVIEW",
      actorId: adminUser._id,
      actorRole: "admin",
      fromStatus: prevLifecycle,
      toStatus: "UNDER_REVIEW",
      note: reasonText || "Marked under review by admin",
    });
    await booking.save();
    return { booking, payment: null };
  }

  if (normalizedDecision === "REJECT") {
    assertValidTransition(prevLifecycle, "CONFIRMED");
    booking.status = "confirmed";
    booking.cancellationRequest.status = "REJECTED";
    booking.cancellationRequest.adminId = adminUser._id;
    booking.cancellationRequest.adminDecisionReason = reasonText;
    booking.cancellationRequest.decidedAt = new Date();
    booking.auditTrail.push({
      action: "CANCELLATION_REJECTED",
      actorId: adminUser._id,
      actorRole: "admin",
      fromStatus: prevLifecycle,
      toStatus: "CONFIRMED",
      note: reasonText,
    });
    await booking.save();

    await AdminActivityLog.create({
      adminId: adminUser._id,
      actionType: "booking_cancellation_rejected",
      targetType: "booking",
      targetId: booking._id,
      description: `Rejected cancellation for ${booking.bookingCode}: ${reasonText}`,
    }).catch(() => {});

    await notifyUser({
      recipientId: booking.customer,
      recipientRole: "tourist",
      title: `Cancellation rejected (${booking.bookingCode})`,
      message: `Admin rejected your cancellation request. Reason: ${reasonText}`,
      type: "booking",
      relatedId: booking._id,
    });

    const farmerProf = await FarmerProfile.findById(booking.farmer)
      .select("userId")
      .lean();
    if (farmerProf?.userId) {
      await notifyUser({
        recipientId: farmerProf.userId,
        recipientRole: "farmer",
        title: `Cancellation rejected (${booking.bookingCode})`,
        message: `Admin rejected cancellation for ${booking.bookingCode}. Booking remains confirmed.`,
        type: "booking",
        relatedId: booking._id,
      });
    }

    return { booking, payment: null };
  }

  // APPROVE cancellation + deterministic simulated refund
  assertValidTransition(prevLifecycle, "CANCELLED");

  // Release slot capacity if booking had reserved spots (paid or previously confirmed)
  const hadPaid = await findPaidPaymentForBooking(booking._id);
  const previouslyRefunded = await Payment.findOne({
    bookingId: booking._id,
    status: "REFUNDED",
  }).lean();
  if (previouslyRefunded) {
    throw new ApiError(409, "A simulated refund has already been processed for this booking.");
  }

  if (hadPaid || booking.auditTrail.some((a) => a.fromStatus === "CONFIRMED")) {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
  }

  let updatedPayment = null;
  let refundInfo = { refundPercentage: 0, refundAmount: 0, tierLabel: "Unpaid booking" };

  if (hadPaid) {
    refundInfo = evaluateCancellationRefund({
      bookingDate: booking.bookingDate,
      paidAmount: hadPaid.amount,
      initiatorRole: booking.cancellationRequest?.requestedByRole || "tourist",
    });

    if (refundInfo.refundAmount > 0) {
      hadPaid.status = "REFUNDED";
      hadPaid.transactionType = "DEMO_REFUND";
      hadPaid.refundedAt = new Date();
      hadPaid.refundReference = generateRefundRef();
      hadPaid.refundAmount = refundInfo.refundAmount;
      hadPaid.refundPercentage = refundInfo.refundPercentage;
      hadPaid.refundStatus =
        refundInfo.refundPercentage === 100
          ? "FULL_SIMULATED"
          : "PARTIAL_SIMULATED";
      await hadPaid.save();

      booking.paymentStatus =
        refundInfo.refundPercentage === 100 ? "refunded" : "partially_refunded";
    } else {
      hadPaid.refundAmount = 0;
      hadPaid.refundPercentage = 0;
      hadPaid.refundStatus = "ZERO_POLICY";
      await hadPaid.save();
    }
    updatedPayment = hadPaid;
  }

  booking.status = "cancelled";
  booking.cancellationReason =
    booking.cancellationRequest?.reason || reasonText;
  booking.cancellationRequest.status = "APPROVED";
  booking.cancellationRequest.adminId = adminUser._id;
  booking.cancellationRequest.adminDecisionReason = reasonText;
  booking.cancellationRequest.estimatedRefundPercentage =
    refundInfo.refundPercentage;
  booking.cancellationRequest.estimatedRefundAmount = refundInfo.refundAmount;
  booking.cancellationRequest.decidedAt = new Date();
  booking.auditTrail.push({
    action: "CANCELLATION_APPROVED",
    actorId: adminUser._id,
    actorRole: "admin",
    fromStatus: prevLifecycle,
    toStatus: "CANCELLED",
    note: `${reasonText} (Simulated refund: ₹${refundInfo.refundAmount} / ${refundInfo.refundPercentage}%)`,
  });
  await booking.save();

  await AdminActivityLog.create({
    adminId: adminUser._id,
    actionType: "booking_cancellation_approved",
    targetType: "booking",
    targetId: booking._id,
    description: `Approved cancellation for ${booking.bookingCode} — Simulated refund ₹${refundInfo.refundAmount} (${refundInfo.refundPercentage}%).`,
  }).catch(() => {});

  await notifyUser({
    recipientId: booking.customer,
    recipientRole: "tourist",
    title: `Cancellation approved (${booking.bookingCode})`,
    message:
      refundInfo.refundAmount > 0
        ? `Your cancellation is approved. Simulated refund of ₹${refundInfo.refundAmount} (${refundInfo.refundPercentage}%) completed.`
        : `Your cancellation is approved. Per the demo policy (${refundInfo.tierLabel}), no refund applies.`,
    type: "booking",
    relatedId: booking._id,
  });

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Booking cancelled (${booking.bookingCode})`,
      message: `Admin approved cancellation for ${booking.bookingCode} (${booking.bookingDate}).`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  return { booking, payment: updatedPayment, refundInfo };
}

async function quoteBookingModification({
  user,
  bookingId,
  requestedCheckInDate,
  requestedCheckOutDate = "",
  requestedVisitors,
}) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }

  const booking = await Booking.findById(bookingId).lean();
  if (!booking) throw new ApiError(404, "Booking not found.");
  if (booking.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only modify your own bookings.");
  }

  if (!["PENDING_PAYMENT", "CONFIRMED"].includes(booking.lifecycleStatus)) {
    throw new ApiError(
      400,
      `Bookings in "${booking.lifecycleStatus}" status cannot be modified.`
    );
  }

  const nextDate = String(requestedCheckInDate || booking.bookingDate).trim();
  const nextCheckOut = String(requestedCheckOutDate || nextDate).trim();
  const nextVisitors = Math.floor(
    Number(requestedVisitors ?? booking.visitors)
  );

  if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
    throw new ApiError(400, "Requested check-in date must be YYYY-MM-DD.");
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (nextDate < todayStr) {
    throw new ApiError(400, "Requested check-in date cannot be in the past.");
  }
  if (!Number.isFinite(nextVisitors) || nextVisitors < 1 || nextVisitors > 50) {
    throw new ApiError(400, "Requested guests must be between 1 and 50.");
  }

  // Prevent overlapping reservation on the new date
  if (nextDate !== booking.bookingDate) {
    const overlap = await Booking.findOne({
      _id: { $ne: booking._id },
      customer: user._id,
      farm: booking.farm,
      bookingDate: nextDate,
      status: { $in: ["pending", "confirmed", "PENDING_PAYMENT", "CONFIRMED"] },
    }).lean();
    if (overlap) {
      throw new ApiError(
        409,
        `You already have an overlapping booking (${overlap.bookingCode}) on ${nextDate}.`
      );
    }
  }

  const availability = await Availability.findOne({
    farm: booking.farm,
    date: nextDate,
    isAvailable: true,
  }).lean();

  if (!availability) {
    throw new ApiError(400, `Farm is not available on ${nextDate}.`);
  }

  const slot =
    (availability.timeSlots || []).find(
      (s) => s.slotLabel === booking.timeSlot
    ) || (availability.timeSlots || []).find((s) => s.isSlotAvailable);

  if (!slot || !slot.isSlotAvailable) {
    throw new ApiError(400, "No available time slot on the requested date.");
  }

  const effectiveBooked =
    nextDate === booking.bookingDate && booking.lifecycleStatus === "CONFIRMED"
      ? Math.max(0, (slot.bookedVisitors || 0) - booking.visitors)
      : slot.bookedVisitors || 0;
  const remaining = (slot.maxCapacity || 0) - effectiveBooked;
  if (nextVisitors > remaining) {
    throw new ApiError(
      400,
      `Only ${remaining} spot(s) available on ${nextDate} (${slot.slotLabel}).`
    );
  }

  const newTotalAmount = Number(
    (availability.pricePerVisitor * nextVisitors).toFixed(2)
  );
  const priceDifference = Number(
    (newTotalAmount - booking.totalAmount).toFixed(2)
  );

  return {
    bookingId: booking._id,
    bookingCode: booking.bookingCode,
    requestedCheckInDate: nextDate,
    requestedCheckOutDate: nextCheckOut,
    requestedVisitors: nextVisitors,
    timeSlot: slot.slotLabel,
    pricePerVisitor: availability.pricePerVisitor,
    oldTotalAmount: booking.totalAmount,
    newTotalAmount,
    priceDifference,
  };
}

async function requestBookingModification({
  user,
  bookingId,
  requestedCheckInDate,
  requestedCheckOutDate = "",
  requestedVisitors,
  reason = "",
  confirm,
}) {
  if (confirm !== true) {
    throw new ApiError(
      400,
      "Explicit tourist confirmation (confirm: true) is required to submit a modification request."
    );
  }

  const quote = await quoteBookingModification({
    user,
    bookingId,
    requestedCheckInDate,
    requestedCheckOutDate,
    requestedVisitors,
  });

  const booking = await Booking.findById(bookingId);
  if (booking.modificationRequest?.status === "PENDING") {
    throw new ApiError(
      409,
      "A booking modification request is already pending approval."
    );
  }

  booking.modificationRequest = {
    status: "PENDING",
    requestedCheckInDate: quote.requestedCheckInDate,
    requestedCheckOutDate: quote.requestedCheckOutDate,
    requestedVisitors: quote.requestedVisitors,
    priceDifference: quote.priceDifference,
    newTotalAmount: quote.newTotalAmount,
    reason: String(reason || "").trim(),
    requestedAt: new Date(),
    decidedBy: null,
    decisionReason: "",
    decidedAt: null,
  };
  booking.auditTrail.push({
    action: "MODIFICATION_REQUESTED",
    actorId: user._id,
    actorRole: "tourist",
    fromStatus: booking.lifecycleStatus,
    toStatus: booking.lifecycleStatus,
    note: `Requested ${quote.requestedCheckInDate}, ${quote.requestedVisitors} guests (diff ₹${quote.priceDifference})`,
  });
  await booking.save();

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Modification requested (${booking.bookingCode})`,
      message: `${user.name} requested to change booking ${booking.bookingCode} to ${quote.requestedCheckInDate} for ${quote.requestedVisitors} guest(s).`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  return { booking, quote };
}

async function decideBookingModification({
  actorUser,
  bookingId,
  decision,
  decisionReason = "",
}) {
  if (!mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(400, "Invalid booking ID.");
  }
  const normalized = String(decision || "").toUpperCase();
  if (!["APPROVE", "REJECT"].includes(normalized)) {
    throw new ApiError(400, "Decision must be APPROVE or REJECT.");
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) throw new ApiError(404, "Booking not found.");

  if (actorUser.role === "farmer") {
    const fp = await FarmerProfile.findOne({ userId: actorUser._id })
      .select("_id")
      .lean();
    if (!fp || booking.farmer.toString() !== fp._id.toString()) {
      throw new ApiError(
        403,
        "You can only decide modification requests for your own farms."
      );
    }
  }

  if (booking.modificationRequest?.status !== "PENDING") {
    throw new ApiError(400, "No pending modification request on this booking.");
  }

  if (normalized === "REJECT") {
    booking.modificationRequest.status = "REJECTED";
    booking.modificationRequest.decidedBy = actorUser._id;
    booking.modificationRequest.decisionReason = String(
      decisionReason || "Declined by host"
    ).trim();
    booking.modificationRequest.decidedAt = new Date();
    booking.auditTrail.push({
      action: "MODIFICATION_REJECTED",
      actorId: actorUser._id,
      actorRole: actorUser.role,
      fromStatus: booking.lifecycleStatus,
      toStatus: booking.lifecycleStatus,
      note: booking.modificationRequest.decisionReason,
    });
    await booking.save();

    await notifyUser({
      recipientId: booking.customer,
      recipientRole: "tourist",
      title: `Booking modification rejected (${booking.bookingCode})`,
      message: `Your modification request for ${booking.bookingCode} was rejected: ${booking.modificationRequest.decisionReason}`,
      type: "booking",
      relatedId: booking._id,
    });

    return booking;
  }

  // APPROVE: swap availability safely if confirmed
  const newDate = booking.modificationRequest.requestedCheckInDate;
  const newVisitors = booking.modificationRequest.requestedVisitors;
  const newAvail = await Availability.findOne({
    farm: booking.farm,
    date: newDate,
    isAvailable: true,
  });
  if (!newAvail) {
    throw new ApiError(400, `Farm is no longer available on ${newDate}.`);
  }
  const targetSlot =
    (newAvail.timeSlots || []).find((s) => s.slotLabel === booking.timeSlot) ||
    (newAvail.timeSlots || []).find((s) => s.isSlotAvailable);
  if (!targetSlot) {
    throw new ApiError(400, "No open time slot available on the new date.");
  }

  if (booking.lifecycleStatus === "CONFIRMED") {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
    const reserved = await reserveSlotCapacity(
      newAvail._id,
      targetSlot.slotLabel,
      newVisitors
    );
    if (!reserved) {
      await reserveSlotCapacity(
        booking.availability,
        booking.timeSlot,
        booking.visitors
      );
      throw new ApiError(
        409,
        "Insufficient remaining slot capacity for the modified date/guests."
      );
    }
  }

  booking.availability = newAvail._id;
  booking.bookingDate = newDate;
  booking.checkOutDate = booking.modificationRequest.requestedCheckOutDate || newDate;
  booking.timeSlot = targetSlot.slotLabel;
  booking.visitors = newVisitors;
  booking.pricePerVisitor = newAvail.pricePerVisitor;
  booking.totalAmount = booking.modificationRequest.newTotalAmount;
  booking.modificationRequest.status = "APPROVED";
  booking.modificationRequest.decidedBy = actorUser._id;
  booking.modificationRequest.decisionReason = String(
    decisionReason || "Approved"
  ).trim();
  booking.modificationRequest.decidedAt = new Date();
  booking.auditTrail.push({
    action: "MODIFICATION_APPROVED",
    actorId: actorUser._id,
    actorRole: actorUser.role,
    fromStatus: booking.lifecycleStatus,
    toStatus: booking.lifecycleStatus,
    note: `Updated to ${newDate} (${newVisitors} guests)`,
  });
  await booking.save();

  await notifyUser({
    recipientId: booking.customer,
    recipientRole: "tourist",
    title: `Booking modification approved (${booking.bookingCode})`,
    message: `Your booking ${booking.bookingCode} is updated to ${newDate} for ${newVisitors} guest(s).`,
    type: "booking",
    relatedId: booking._id,
  });

  return booking;
}

async function getUserCancellationHistory(user) {
  const query = {
    $or: [
      { "cancellationRequest.status": { $ne: "NONE" } },
      { lifecycleStatus: "CANCELLED" },
      { status: "cancelled" },
    ],
  };

  if (user.role === "tourist") {
    query.customer = user._id;
  } else if (user.role === "farmer") {
    const fp = await FarmerProfile.findOne({ userId: user._id })
      .select("_id")
      .lean();
    if (!fp) return [];
    query.farmer = fp._id;
  }

  const bookings = await Booking.find(query)
    .populate("farm", "farmName location")
    .populate("customer", "name email")
    .sort({ updatedAt: -1 })
    .lean();

  const ids = bookings.map((b) => b._id);
  const payments = ids.length
    ? await Payment.find({ bookingId: { $in: ids } })
        .sort({ createdAt: -1 })
        .lean()
    : [];
  const payMap = new Map();
  for (const p of payments) {
    const k = p.bookingId.toString();
    if (!payMap.has(k) || p.status === "REFUNDED" || p.status === "SUCCESS") {
      payMap.set(k, p);
    }
  }

  return bookings.map((b) => ({
    ...b,
    payment: payMap.get(b._id.toString()) || null,
  }));
}

module.exports = {
  VALID_LIFECYCLE_TRANSITIONS,
  assertValidTransition,
  getCancellationQuote,
  requestTouristCancellation,
  requestFarmerCancellation,
  listCancellationRequests,
  decideCancellationRequest,
  quoteBookingModification,
  requestBookingModification,
  decideBookingModification,
  getUserCancellationHistory,
};
