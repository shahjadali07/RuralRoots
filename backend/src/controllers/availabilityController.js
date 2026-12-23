const mongoose = require("mongoose");
const { Availability } = require("../models/Availability");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const asyncHandler = require("../utils/asyncHandler");

function addDaysToYmd(ymd, offsetDays) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

// POST /api/availability (Farmer)
const createOrUpsertAvailability = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });

  if (!farmerProfile) {
    return res.status(404).json({
      success: false,
      message: "Please complete your farmer profile first.",
    });
  }

  const farm = await Farm.findById(data.farmId);
  if (!farm) {
    return res.status(404).json({
      success: false,
      message: "Farm not found.",
    });
  }

  if (farm.farmerId.toString() !== farmerProfile._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only manage availability for your own farms.",
    });
  }

  const maximumCapacity = data.timeSlots.reduce(
    (sum, s) => sum + s.maxCapacity,
    0
  );

  const datesToSave = [data.date];
  if (data.isRecurring && data.recurringDays > 0) {
    // Repeat weekly for `recurringDays` occurrences (or daily if <= 7)
    for (let i = 1; i <= data.recurringDays; i += 1) {
      datesToSave.push(addDaysToYmd(data.date, i * 7));
    }
  }

  const savedRecords = [];
  for (const targetDate of datesToSave) {
    const existing = await Availability.findOne({
      farm: farm._id,
      date: targetDate,
    });

    if (existing) {
      // Preserve bookedVisitors on matching slotLabels
      const existingSlotMap = new Map(
        existing.timeSlots.map((s) => [s.slotLabel, s.bookedVisitors])
      );
      const mergedSlots = data.timeSlots.map((s) => ({
        ...s,
        bookedVisitors: existingSlotMap.get(s.slotLabel) || 0,
      }));
      const totalBooked = mergedSlots.reduce(
        (sum, s) => sum + s.bookedVisitors,
        0
      );

      if (mergedSlots.some((s) => s.maxCapacity < s.bookedVisitors)) {
        return res.status(400).json({
          success: false,
          message: `Cannot reduce slot capacity below already booked visitors on ${targetDate}.`,
        });
      }

      existing.timeSlots = mergedSlots;
      existing.maximumCapacity = maximumCapacity;
      existing.bookedVisitors = totalBooked;
      existing.pricePerVisitor = data.pricePerVisitor;
      existing.isAvailable = data.isAvailable;
      existing.blockReason = data.isAvailable ? "" : data.blockReason || "";
      existing.isRecurring = data.isRecurring;
      await existing.save();
      savedRecords.push(existing);
    } else {
      const created = await Availability.create({
        farm: farm._id,
        farmer: farmerProfile._id,
        date: targetDate,
        timeSlots: data.timeSlots.map((s) => ({ ...s, bookedVisitors: 0 })),
        maximumCapacity,
        bookedVisitors: 0,
        pricePerVisitor: data.pricePerVisitor,
        isAvailable: data.isAvailable,
        blockReason: data.isAvailable ? "" : data.blockReason || "",
        isRecurring: data.isRecurring,
      });
      savedRecords.push(created);
    }
  }

  res.status(201).json({
    success: true,
    message:
      savedRecords.length > 1
        ? `Availability configured for ${savedRecords.length} dates.`
        : "Availability saved successfully.",
    availability: savedRecords[0],
    records: savedRecords,
  });
});

// GET /api/availability/:farmId (Public / Customer / Farmer)
const getFarmAvailability = asyncHandler(async (req, res) => {
  const { farmId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid farm ID.",
    });
  }

  const { from, to } = req.query;
  const query = { farm: farmId };
  if (from || to) {
    query.date = {};
    if (from) query.date.$gte = String(from);
    if (to) query.date.$lte = String(to);
  }

  const records = await Availability.find(query).sort({ date: 1 }).lean();

  res.status(200).json({
    success: true,
    availability: records,
  });
});

// PUT /api/availability/:id (Farmer)
const updateAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid availability ID.",
    });
  }

  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  const record = await Availability.findById(id);

  if (!record) {
    return res.status(404).json({
      success: false,
      message: "Availability record not found.",
    });
  }

  if (
    !farmerProfile ||
    record.farmer.toString() !== farmerProfile._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You can only update your own farm availability.",
    });
  }

  const data = req.validatedBody;
  if (data.timeSlots) {
    const existingSlotMap = new Map(
      record.timeSlots.map((s) => [s.slotLabel, s.bookedVisitors])
    );
    const mergedSlots = data.timeSlots.map((s) => ({
      ...s,
      bookedVisitors: existingSlotMap.get(s.slotLabel) || 0,
    }));

    if (mergedSlots.some((s) => s.maxCapacity < s.bookedVisitors)) {
      return res.status(400).json({
        success: false,
        message: "Cannot reduce slot capacity below already booked visitors.",
      });
    }

    record.timeSlots = mergedSlots;
    record.maximumCapacity = mergedSlots.reduce(
      (sum, s) => sum + s.maxCapacity,
      0
    );
    record.bookedVisitors = mergedSlots.reduce(
      (sum, s) => sum + s.bookedVisitors,
      0
    );
  }

  if (data.pricePerVisitor !== undefined) {
    record.pricePerVisitor = data.pricePerVisitor;
  }
  if (data.isAvailable !== undefined) {
    record.isAvailable = data.isAvailable;
    if (data.isAvailable) record.blockReason = "";
  }
  if (data.blockReason !== undefined && !record.isAvailable) {
    record.blockReason = data.blockReason;
  }

  await record.save();

  res.status(200).json({
    success: true,
    message: "Availability updated successfully.",
    availability: record,
  });
});

// DELETE /api/availability/:id (Farmer)
const deleteAvailability = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid availability ID.",
    });
  }

  const farmerProfile = await FarmerProfile.findOne({ userId: req.user._id });
  const record = await Availability.findById(id);

  if (!record) {
    return res.status(404).json({
      success: false,
      message: "Availability record not found.",
    });
  }

  if (
    !farmerProfile ||
    record.farmer.toString() !== farmerProfile._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You can only delete your own farm availability.",
    });
  }

  if (record.bookedVisitors > 0) {
    return res.status(400).json({
      success: false,
      message:
        "Cannot delete availability with confirmed bookings. Block the date or cancel bookings first.",
    });
  }

  await Availability.deleteOne({ _id: record._id });

  res.status(200).json({
    success: true,
    message: "Availability deleted successfully.",
  });
});

module.exports = {
  createOrUpsertAvailability,
  getFarmAvailability,
  updateAvailability,
  deleteAvailability,
};
