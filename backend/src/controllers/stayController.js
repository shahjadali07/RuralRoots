const mongoose = require("mongoose");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Stay } = require("../models/Stay");
const { Booking } = require("../models/Booking");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

async function requireFarmerProfile(userId) {
  const profile = await FarmerProfile.findOne({ userId });
  if (!profile) {
    throw new ApiError(
      400,
      "Please complete your farmer profile before managing farm stays."
    );
  }
  return profile;
}

const createStay = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const data = req.validatedBody;

  if (!mongoose.Types.ObjectId.isValid(data.farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const farm = await Farm.findById(data.farmId);
  if (!farm) {
    throw new ApiError(404, "Registered farm not found.");
  }

  if (farm.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only add stays to farms that you own."
    );
  }

  const images = Array.isArray(req.files)
    ? req.files.map((file) => `/uploads/${file.filename}`)
    : [];

  const stay = await Stay.create({
    farmerId: profile._id,
    farmId: farm._id,
    stayName: data.stayName,
    stayType: data.stayType,
    description: data.description,
    totalRooms: data.totalRooms,
    maxGuests: data.maxGuests,
    pricePerNight: data.pricePerNight,
    amenities: data.amenities || [],
    checkInTime: data.checkInTime || "12:00 PM",
    checkOutTime: data.checkOutTime || "11:00 AM",
    images,
    isAvailable: data.isAvailable !== undefined ? data.isAvailable : true,
  });

  const populated = await Stay.findById(stay._id).populate(
    "farmId",
    "farmName location verificationStatus"
  );

  res.status(201).json({
    success: true,
    message: "Farm stay created successfully.",
    stay: populated.toJSON(),
  });
});

const getMyStays = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);

  const [stays, bookings] = await Promise.all([
    Stay.find({ farmerId: profile._id })
      .populate("farmId", "farmName location verificationStatus")
      .sort({ createdAt: -1 })
      .lean(),
    Booking.find({ farmer: profile._id })
      .select("farm status totalAmount")
      .lean(),
  ]);

  const bookingsByFarm = new Map();
  for (const b of bookings) {
    const key = b.farm?.toString();
    if (!key) continue;
    if (!bookingsByFarm.has(key)) {
      bookingsByFarm.set(key, { total: 0, confirmed: 0, pending: 0 });
    }
    const entry = bookingsByFarm.get(key);
    entry.total += 1;
    if (b.status === "confirmed" || b.status === "completed") entry.confirmed += 1;
    if (b.status === "pending" || b.status === "pending_payment") entry.pending += 1;
  }

  const enrichedStays = stays.map((stay) => {
    const farmKey = stay.farmId?._id?.toString() || stay.farmId?.toString();
    const farmBookings = bookingsByFarm.get(farmKey) || {
      total: 0,
      confirmed: 0,
      pending: 0,
    };
    return {
      ...stay,
      farmBookingStats: farmBookings,
    };
  });

  const totalRooms = stays.reduce((sum, s) => sum + (s.totalRooms || 0), 0);
  const availableStays = stays.filter((s) => s.isAvailable).length;
  const averagePrice =
    stays.length > 0
      ? Math.round(
          stays.reduce((sum, s) => sum + (s.pricePerNight || 0), 0) /
            stays.length
        )
      : 0;

  res.status(200).json({
    success: true,
    stays: enrichedStays,
    stats: {
      totalStays: stays.length,
      availableStays,
      totalRooms,
      averagePrice,
      totalFarmBookings: bookings.length,
      confirmedBookings: bookings.filter(
        (b) => b.status === "confirmed" || b.status === "completed"
      ).length,
      pendingBookings: bookings.filter(
        (b) => b.status === "pending" || b.status === "pending_payment"
      ).length,
    },
  });
});

const getStayById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid stay identifier.");
  }

  const stay = await Stay.findById(id)
    .populate("farmId", "farmName location verificationStatus")
    .populate("farmerId", "fullName state district village");

  if (!stay) {
    throw new ApiError(404, "Farm stay not found.");
  }

  const isPubliclyVisible =
    stay.isAvailable === true &&
    stay.farmId?.verificationStatus === "Approved";

  if (!isPubliclyVisible) {
    if (!req.user) {
      throw new ApiError(403, "This farm stay is not publicly available.");
    }
    if (req.user.role === "admin") {
      return res.status(200).json({ success: true, stay: stay.toJSON() });
    }
    if (req.user.role === "farmer") {
      const profile = await FarmerProfile.findOne({ userId: req.user._id });
      if (profile && stay.farmerId._id.toString() === profile._id.toString()) {
        return res.status(200).json({ success: true, stay: stay.toJSON() });
      }
    }
    throw new ApiError(403, "You are not authorized to view this farm stay.");
  }

  return res.status(200).json({
    success: true,
    stay: stay.toJSON(),
  });
});

const updateStay = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid stay identifier.");
  }

  const stay = await Stay.findById(id);
  if (!stay) {
    throw new ApiError(404, "Farm stay not found.");
  }

  if (stay.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only update your own farm stays.");
  }

  const data = req.validatedBody;

  if (data.farmId !== undefined) {
    if (!mongoose.Types.ObjectId.isValid(data.farmId)) {
      throw new ApiError(400, "Invalid farm identifier.");
    }
    const targetFarm = await Farm.findById(data.farmId);
    if (!targetFarm) {
      throw new ApiError(404, "Registered farm not found.");
    }
    if (targetFarm.farmerId.toString() !== profile._id.toString()) {
      throw new ApiError(
        403,
        "You can only associate stays with farms that you own."
      );
    }
    stay.farmId = targetFarm._id;
  }

  if (data.stayName !== undefined) stay.stayName = data.stayName;
  if (data.stayType !== undefined) stay.stayType = data.stayType;
  if (data.description !== undefined) stay.description = data.description;
  if (data.totalRooms !== undefined) stay.totalRooms = data.totalRooms;
  if (data.maxGuests !== undefined) stay.maxGuests = data.maxGuests;
  if (data.pricePerNight !== undefined) stay.pricePerNight = data.pricePerNight;
  if (data.amenities !== undefined) stay.amenities = data.amenities;
  if (data.checkInTime !== undefined) stay.checkInTime = data.checkInTime;
  if (data.checkOutTime !== undefined) stay.checkOutTime = data.checkOutTime;
  if (data.isAvailable !== undefined) stay.isAvailable = data.isAvailable;

  if (data.retainedImages !== undefined) {
    const retainedSet = new Set(data.retainedImages);
    stay.images = stay.images.filter((url) => retainedSet.has(url));
  }

  if (Array.isArray(req.files) && req.files.length > 0) {
    const newImages = req.files.map((file) => `/uploads/${file.filename}`);
    stay.images = [...stay.images, ...newImages].slice(0, 6);
  }

  await stay.save();

  const populated = await Stay.findById(stay._id).populate(
    "farmId",
    "farmName location verificationStatus"
  );

  res.status(200).json({
    success: true,
    message: "Farm stay updated successfully.",
    stay: populated.toJSON(),
  });
});

const deleteStay = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid stay identifier.");
  }

  const stay = await Stay.findById(id);
  if (!stay) {
    throw new ApiError(404, "Farm stay not found.");
  }

  if (stay.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(403, "You can only delete your own farm stays.");
  }

  await stay.deleteOne();

  res.status(200).json({
    success: true,
    message: "Farm stay deleted successfully.",
  });
});

const toggleStayAvailability = asyncHandler(async (req, res) => {
  const profile = await requireFarmerProfile(req.user._id);
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid stay identifier.");
  }

  const stay = await Stay.findById(id);
  if (!stay) {
    throw new ApiError(404, "Farm stay not found.");
  }

  if (stay.farmerId.toString() !== profile._id.toString()) {
    throw new ApiError(
      403,
      "You can only update availability for your own farm stays."
    );
  }

  stay.isAvailable = req.validatedBody.isAvailable;
  await stay.save();

  res.status(200).json({
    success: true,
    message: `Farm stay marked as ${stay.isAvailable ? "available" : "unavailable"}.`,
    stay: stay.toJSON(),
  });
});

const getPublicStaysByFarm = asyncHandler(async (req, res) => {
  const { farmId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm identifier.");
  }

  const farm = await Farm.findById(farmId).select("verificationStatus").lean();
  if (!farm) {
    throw new ApiError(404, "Farm not found.");
  }

  if (farm.verificationStatus !== "Approved") {
    return res.status(200).json({
      success: true,
      stays: [],
    });
  }

  const stays = await Stay.find({
    farmId,
    isAvailable: true,
  })
    .sort({ pricePerNight: 1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    stays,
  });
});

module.exports = {
  createStay,
  getMyStays,
  getStayById,
  updateStay,
  deleteStay,
  toggleStayAvailability,
  getPublicStaysByFarm,
};
