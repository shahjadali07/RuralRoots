const crypto = require("crypto");
const mongoose = require("mongoose");
const { Availability } = require("../models/Availability");
const { Booking } = require("../models/Booking");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { notifyUser } = require("./notificationService");
const ApiError = require("../utils/ApiError");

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

function isValidYmd(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(String(str || "").trim());
}

async function getFarmAvailableDates(farmId, minGuests = 1) {
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm ID.");
  }

  const farm = await Farm.findById(farmId)
    .select("farmName location cultivatedCrops farmingType verificationStatus")
    .lean();
  if (!farm || farm.verificationStatus !== "Approved") {
    throw new ApiError(404, "Approved farm not found.");
  }

  const todayStr = new Date().toISOString().slice(0, 10);
  const guests = Math.max(1, Number(minGuests) || 1);

  const records = await Availability.find({
    farm: farm._id,
    isAvailable: true,
    date: { $gte: todayStr },
  })
    .sort({ date: 1 })
    .limit(30)
    .lean();

  const availableDates = records
    .map((rec) => {
      const openSlots = (rec.timeSlots || [])
        .filter(
          (s) =>
            s.isSlotAvailable &&
            (s.maxCapacity || 0) - (s.bookedVisitors || 0) >= guests
        )
        .map((s) => ({
          slotLabel: s.slotLabel,
          startTime: s.startTime || "",
          endTime: s.endTime || "",
          remainingSpots: (s.maxCapacity || 0) - (s.bookedVisitors || 0),
        }));

      return {
        availabilityId: rec._id,
        date: rec.date,
        pricePerVisitor: rec.pricePerVisitor,
        openSlots,
      };
    })
    .filter((d) => d.openSlots.length > 0);

  return {
    farm,
    availableDates,
  };
}

async function calculateBookingQuote({
  customerId,
  farmId,
  checkInDate,
  checkOutDate = "",
  timeSlot,
  adults = 2,
  children = 0,
  rooms = 1,
  selectedActivities = [],
}) {
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm ID.");
  }
  if (!isValidYmd(checkInDate)) {
    throw new ApiError(400, "Check-in date must be in YYYY-MM-DD format.");
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (checkInDate < todayStr) {
    throw new ApiError(400, "Check-in date cannot be in the past.");
  }
  if (checkOutDate) {
    if (!isValidYmd(checkOutDate)) {
      throw new ApiError(400, "Check-out date must be in YYYY-MM-DD format.");
    }
    if (checkOutDate < checkInDate) {
      throw new ApiError(
        400,
        "Check-out date cannot be earlier than check-in date."
      );
    }
  }

  const numAdults = Math.floor(Number(adults));
  const numChildren = Math.floor(Number(children));
  const numRooms = Math.floor(Number(rooms));

  if (!Number.isFinite(numAdults) || numAdults < 1 || numAdults > 50) {
    throw new ApiError(400, "Number of adults must be between 1 and 50.");
  }
  if (!Number.isFinite(numChildren) || numChildren < 0 || numChildren > 50) {
    throw new ApiError(400, "Number of children cannot be negative.");
  }
  if (!Number.isFinite(numRooms) || numRooms < 1 || numRooms > 25) {
    throw new ApiError(400, "Number of rooms must be at least 1.");
  }

  const totalGuests = numAdults + numChildren;

  const farm = await Farm.findById(farmId).lean();
  if (!farm || farm.verificationStatus !== "Approved") {
    throw new ApiError(404, "Approved farm not found for booking.");
  }

  const availability = await Availability.findOne({
    farm: farm._id,
    date: checkInDate,
  }).lean();

  if (!availability || !availability.isAvailable) {
    throw new ApiError(400, "Selected date is not available for booking.");
  }

  const chosenSlot =
    (availability.timeSlots || []).find((s) => s.slotLabel === timeSlot) ||
    (availability.timeSlots || []).find(
      (s) =>
        s.isSlotAvailable &&
        (s.maxCapacity || 0) - (s.bookedVisitors || 0) >= totalGuests
    );

  if (!chosenSlot || !chosenSlot.isSlotAvailable) {
    throw new ApiError(400, "Selected time slot is not available.");
  }

  const remaining =
    (chosenSlot.maxCapacity || 0) - (chosenSlot.bookedVisitors || 0);
  if (totalGuests > remaining) {
    throw new ApiError(
      400,
      remaining <= 0
        ? "This time slot is fully booked."
        : `Only ${remaining} spot(s) remaining in ${chosenSlot.slotLabel}.`
    );
  }

  if (customerId) {
    const overlapping = await Booking.findOne({
      customer: customerId,
      farm: farm._id,
      bookingDate: checkInDate,
      status: { $in: ["pending", "confirmed"] },
    }).lean();
    if (overlapping) {
      throw new ApiError(
        409,
        `You already have an active reservation (${overlapping.bookingCode}) at ${farm.farmName} on ${checkInDate}.`
      );
    }
  }

  // Deterministic pricing strictly from MongoDB availability.pricePerVisitor
  const pricePerVisitor = availability.pricePerVisitor;
  const baseActivityCharges = Number((pricePerVisitor * numAdults).toFixed(2));
  const additionalGuestCharges = Number(
    (pricePerVisitor * numChildren).toFixed(2)
  );
  const accommodationCharges = 0; // Day-visit availability calendar has no separate overnight room tariff
  const subtotal = baseActivityCharges + additionalGuestCharges + accommodationCharges;
  const taxesAndFees = Number((subtotal * 0.05).toFixed(2));
  const totalAmount = Number((subtotal + taxesAndFees).toFixed(2));

  return {
    farm: {
      _id: farm._id,
      farmName: farm.farmName,
      location: farm.location,
    },
    availabilityId: availability._id,
    checkInDate,
    checkOutDate: checkOutDate || checkInDate,
    timeSlot: chosenSlot.slotLabel,
    remainingSpots: remaining,
    adults: numAdults,
    children: numChildren,
    totalGuests,
    rooms: numRooms,
    selectedActivities: Array.isArray(selectedActivities)
      ? selectedActivities
      : [],
    pricing: {
      pricePerVisitor,
      accommodationCharges,
      activityCharges: baseActivityCharges,
      additionalGuestCharges,
      taxesAndFees,
      totalAmount,
      accommodationNote:
        "Farm visit pricing sourced directly from availability calendar (no separate overnight room tariff stored).",
    },
  };
}

async function confirmAiBooking({
  user,
  farmId,
  checkInDate,
  checkOutDate = "",
  timeSlot,
  adults = 2,
  children = 0,
  rooms = 1,
  selectedActivities = [],
  specialRequests = "",
  idempotencyKey = "",
}) {
  if (idempotencyKey) {
    const existing = await Booking.findOne({
      customer: user._id,
      idempotencyKey,
    })
      .populate("farm", "farmName location farmImages")
      .lean();
    if (existing) {
      return { booking: existing, duplicatePrevented: true };
    }
  }

  const quote = await calculateBookingQuote({
    customerId: user._id,
    farmId,
    checkInDate,
    checkOutDate,
    timeSlot,
    adults,
    children,
    rooms,
    selectedActivities,
  });

  // Atomically reserve slot capacity to prevent concurrent overbooking
  const reserved = await reserveSlotCapacity(
    quote.availabilityId,
    quote.timeSlot,
    quote.totalGuests
  );

  if (!reserved) {
    throw new ApiError(
      409,
      "Insufficient remaining slot capacity or date is no longer available."
    );
  }

  const farmDoc = await Farm.findById(farmId).select("farmerId farmName").lean();

  let booking;
  try {
    booking = await Booking.create({
      bookingCode: generateBookingCode(),
      customer: user._id,
      farmer: farmDoc.farmerId,
      farm: farmDoc._id,
      availability: quote.availabilityId,
      bookingDate: quote.checkInDate,
      checkOutDate: quote.checkOutDate,
      timeSlot: quote.timeSlot,
      visitors: quote.totalGuests,
      adults: quote.adults,
      children: quote.children,
      rooms: quote.rooms,
      selectedActivities: quote.selectedActivities,
      specialRequests: String(specialRequests || "").trim(),
      notes: String(specialRequests || "").trim(),
      pricePerVisitor: quote.pricing.pricePerVisitor,
      totalAmount: quote.pricing.totalAmount,
      status: "confirmed",
      ...(idempotencyKey ? { idempotencyKey } : {}),
    });
  } catch (err) {
    await releaseSlotCapacity(
      quote.availabilityId,
      quote.timeSlot,
      quote.totalGuests
    );
    if (err.code === 11000 && idempotencyKey) {
      const existing = await Booking.findOne({
        customer: user._id,
        idempotencyKey,
      })
        .populate("farm", "farmName location farmImages")
        .lean();
      if (existing) {
        return { booking: existing, duplicatePrevented: true };
      }
    }
    throw err;
  }

  const populated = await Booking.findById(booking._id)
    .populate("farm", "farmName location farmImages")
    .populate("farmer", "userId fullName village district state");

  // Notify tourist & farmer
  await notifyUser({
    recipientId: user._id,
    recipientRole: "tourist",
    title: `Booking ${booking.bookingCode} confirmed`,
    message: `Your visit to ${farmDoc.farmName} on ${quote.checkInDate} (${quote.timeSlot}) for ${quote.totalGuests} guest(s) is confirmed.`,
    type: "booking",
    relatedId: booking._id,
  });

  if (populated?.farmer?.userId) {
    await notifyUser({
      recipientId: populated.farmer.userId,
      recipientRole: "farmer",
      title: `New confirmed booking ${booking.bookingCode}`,
      message: `${user.name} booked ${quote.totalGuests} visitor(s) on ${quote.checkInDate} (${quote.timeSlot}).`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  return { booking: populated, quote, duplicatePrevented: false };
}

async function cancelUserBookingById({
  user,
  bookingIdOrCode,
  cancellationReason = "",
}) {
  const query = mongoose.Types.ObjectId.isValid(bookingIdOrCode)
    ? { _id: bookingIdOrCode }
    : { bookingCode: String(bookingIdOrCode || "").trim().toUpperCase() };

  const booking = await Booking.findOne(query);
  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }

  if (booking.customer.toString() !== user._id.toString()) {
    throw new ApiError(403, "You can only cancel your own bookings.");
  }

  if (!["pending", "confirmed"].includes(booking.status)) {
    throw new ApiError(
      400,
      `Cannot cancel a booking that is already "${booking.status}".`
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
  booking.cancellationReason = String(cancellationReason || "").trim();
  await booking.save();

  const farmerProf = await FarmerProfile.findById(booking.farmer)
    .select("userId")
    .lean();
  if (farmerProf?.userId) {
    await notifyUser({
      recipientId: farmerProf.userId,
      recipientRole: "farmer",
      title: `Booking ${booking.bookingCode} cancelled`,
      message: `${user.name} cancelled their booking for ${booking.bookingDate}.`,
      type: "booking",
      relatedId: booking._id,
    });
  }

  await notifyUser({
    recipientId: user._id,
    recipientRole: "tourist",
    title: `Booking ${booking.bookingCode} cancelled`,
    message: `Your reservation for ${booking.bookingDate} has been cancelled.`,
    type: "booking",
    relatedId: booking._id,
  });

  return booking;
}

module.exports = {
  generateBookingCode,
  reserveSlotCapacity,
  releaseSlotCapacity,
  getFarmAvailableDates,
  calculateBookingQuote,
  confirmAiBooking,
  cancelUserBookingById,
};
