const crypto = require("crypto");
const mongoose = require("mongoose");
const { Availability } = require("../models/Availability");
const { Booking } = require("../models/Booking");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { notifyUser } = require("../services/notificationService");
const asyncHandler = require("../utils/asyncHandler");

function generateBookingCode() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `BK-${y}${m}${d}-${rand}`;
}

async function reserveSlotCapacity(availabilityId, timeSlot, visitors) {
  return Availability.findOneAndUpdate(
    {
      _id: availabilityId,
      isAvailable: true,
      $expr: {
        $gt: [
          {
            $size: {
              $filter: {
                input: "$timeSlots",
                as: "slot",
                cond: {
                  $and: [
                    { $eq: ["$$slot.slotLabel", timeSlot] },
                    { $eq: ["$$slot.isSlotAvailable", true] },
                    {
                      $gte: [
                        {
                          $subtract: [
                            "$$slot.maxCapacity",
                            "$$slot.bookedVisitors",
                          ],
                        },
                        visitors,
                      ],
                    },
                  ],
                },
              },
            },
          },
          0,
        ],
      },
    },
    {
      $inc: {
        bookedVisitors: visitors,
        "timeSlots.$[targetSlot].bookedVisitors": visitors,
      },
    },
    {
      new: true,
      arrayFilters: [{ "targetSlot.slotLabel": timeSlot }],
    }
  );
}

async function releaseSlotCapacity(availabilityId, timeSlot, visitors) {
  return Availability.findOneAndUpdate(
    { _id: availabilityId },
    {
      $inc: {
        bookedVisitors: -visitors,
        "timeSlots.$[targetSlot].bookedVisitors": -visitors,
      },
    },
    {
      new: true,
      arrayFilters: [{ "targetSlot.slotLabel": timeSlot }],
    }
  );
}

// POST /api/bookings (Customer / Tourist)
const createBooking = asyncHandler(async (req, res) => {
  const { farmId, bookingDate, timeSlot, visitors, notes } = req.validatedBody;

  const farm = await Farm.findById(farmId);
  if (!farm || farm.verificationStatus !== "Approved") {
    return res.status(404).json({
      success: false,
      message: "Approved farm not found for booking.",
    });
  }

  const availability = await Availability.findOne({
    farm: farm._id,
    date: bookingDate,
  });

  if (!availability || !availability.isAvailable) {
    return res.status(400).json({
      success: false,
      message: "Selected date is not available for booking.",
    });
  }

  const slot = availability.timeSlots.find((s) => s.slotLabel === timeSlot);
  if (!slot || !slot.isSlotAvailable) {
    return res.status(400).json({
      success: false,
      message: "Selected time slot is not available.",
    });
  }

  const remaining = slot.maxCapacity - slot.bookedVisitors;
  if (visitors > remaining) {
    return res.status(400).json({
      success: false,
      message:
        remaining <= 0
          ? "This time slot is fully booked."
          : `Only ${remaining} spot(s) remaining in this time slot.`,
    });
  }

  // Strictly compute price on backend
  const pricePerVisitor = availability.pricePerVisitor;
  const totalAmount = Number((pricePerVisitor * visitors).toFixed(2));

  const booking = await Booking.create({
    bookingCode: generateBookingCode(),
    customer: req.user._id,
    farmer: farm.farmerId,
    farm: farm._id,
    availability: availability._id,
    bookingDate,
    timeSlot,
    visitors,
    pricePerVisitor,
    totalAmount,
    status: "pending",
    notes: notes || "",
  });

  const populated = await Booking.findById(booking._id)
    .populate("farm", "farmName location farmImages")
    .populate("farmer", "userId fullName village district state");

  if (populated?.farmer?.userId) {
    await notifyUser({
      recipientId: populated.farmer.userId,
      recipientRole: "farmer",
      title: `New booking request ${booking.bookingCode}`,
      message: `${req.user.name} requested ${visitors} visitor(s) on ${bookingDate} (${timeSlot}).`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  res.status(201).json({
    success: true,
    message: "Booking request submitted and awaiting farmer confirmation.",
    booking: populated,
  });
});

// GET /api/bookings/my-bookings (Customer / Tourist)
const getMyBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const query = { customer: req.user._id };
  if (status && status !== "all") {
    query.status = String(status);
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [bookings, total] = await Promise.all([
    Booking.find(query)
      .populate("farm", "farmName location farmImages")
      .populate("farmer", "fullName village district state")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(query),
  ]);

  res.status(200).json({
    success: true,
    bookings,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

// GET /api/bookings/farmer (Farmer)
const getFarmerBookings = asyncHandler(async (req, res) => {
  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  if (!farmerProfile) {
    return res.status(200).json({
      success: true,
      bookings: [],
      stats: {
        pending: 0,
        confirmed: 0,
        rejected: 0,
        cancelled: 0,
        completed: 0,
      },
    });
  }

  const { status } = req.query;
  const query = { farmer: farmerProfile._id };
  if (status && status !== "all") {
    query.status = String(status);
  }

  const [bookings, allFarmerBookings] = await Promise.all([
    Booking.find(query)
      .populate("customer", "name email phone")
      .populate("farm", "farmName location farmImages")
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({ farmer: farmerProfile._id }).select("status").lean(),
  ]);

  const stats = {
    pending: 0,
    confirmed: 0,
    rejected: 0,
    cancelled: 0,
    completed: 0,
  };
  for (const b of allFarmerBookings) {
    if (stats[b.status] !== undefined) stats[b.status] += 1;
  }

  res.status(200).json({
    success: true,
    bookings,
    stats,
  });
});

// GET /api/bookings/:id (Customer owner, Farmer owner, or Admin)
const getBookingById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const booking = await Booking.findById(id)
    .populate("customer", "name email phone")
    .populate("farm", "farmName location farmImages")
    .populate("farmer", "fullName mobileNumber village district state")
    .lean();

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found.",
    });
  }

  let authorized =
    req.user.role === "admin" ||
    booking.customer?._id?.toString() === req.user._id.toString();

  if (!authorized && req.user.role === "farmer") {
    const farmerProfile = await FarmerProfile.findOne({
      userId: req.user._id,
    }).lean();
    if (
      farmerProfile &&
      booking.farmer?._id?.toString() === farmerProfile._id.toString()
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view this booking.",
    });
  }

  res.status(200).json({
    success: true,
    booking,
  });
});

// PATCH /api/bookings/:id/status (Farmer)
const updateBookingStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  const booking = await Booking.findById(id);

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found.",
    });
  }

  if (
    !farmerProfile ||
    booking.farmer.toString() !== farmerProfile._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to update this booking.",
    });
  }

  const { status, rejectionReason } = req.validatedBody;
  const FARMER_TRANSITIONS = {
    pending: ["confirmed", "rejected"],
    confirmed: ["completed", "cancelled"],
    rejected: [],
    cancelled: [],
    completed: [],
  };

  const allowed = FARMER_TRANSITIONS[booking.status] || [];
  if (!allowed.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot transition booking from "${booking.status}" to "${status}".`,
    });
  }

  if (status === "confirmed") {
    const reserved = await reserveSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
    if (!reserved) {
      return res.status(409).json({
        success: false,
        message:
          "Insufficient remaining slot capacity or date is no longer available.",
      });
    }
  } else if (status === "cancelled" && booking.status === "confirmed") {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
  }

  booking.status = status;
  if (status === "rejected" && rejectionReason) {
    booking.rejectionReason = rejectionReason;
  }
  await booking.save();

  await notifyUser({
    recipientId: booking.customer,
    recipientRole: "tourist",
    title: `Booking ${booking.bookingCode} ${status}`,
    message: `Your farm visit on ${booking.bookingDate} (${booking.timeSlot}) is now ${status}.`,
    type: "booking",
    relatedId: booking._id,
  });

  res.status(200).json({
    success: true,
    message: `Booking ${status} successfully.`,
    booking,
  });
});

// PATCH /api/bookings/:id/cancel (Customer / Tourist)
const cancelCustomerBooking = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID.",
    });
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    return res.status(404).json({
      success: false,
      message: "Booking not found.",
    });
  }

  if (booking.customer.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only cancel your own bookings.",
    });
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel a booking that is already "${booking.status}".`,
    });
  }

  if (booking.status === "confirmed") {
    await releaseSlotCapacity(
      booking.availability,
      booking.timeSlot,
      booking.visitors
    );
  }

  booking.status = "cancelled";
  booking.cancellationReason = req.validatedBody?.cancellationReason || "";
  await booking.save();

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Booking ${booking.bookingCode} cancelled`,
      message: `${req.user.name} cancelled their booking for ${booking.bookingDate}.`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully.",
    booking,
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getFarmerBookings,
  getBookingById,
  updateBookingStatus,
  cancelCustomerBooking,
};
