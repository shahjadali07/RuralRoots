const mongoose = require("mongoose");
const { FarmReview } = require("../models/FarmReview");
const { Booking } = require("../models/Booking");
const { Farm } = require("../models/Farm");
const { FarmerProfile } = require("../models/FarmerProfile");
const { notifyUser } = require("../services/notificationService");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// POST /api/reviews (Tourist — requires completed booking, 1 review per booking)
const createReview = asyncHandler(async (req, res) => {
  const { farmId, bookingId, rating, comment } = req.body || {};

  if (!farmId || !mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Valid farm ID is required.");
  }
  if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
    throw new ApiError(
      400,
      "A completed booking ID is required to submit a review."
    );
  }

  const numRating = Number(rating);
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
    throw new ApiError(400, "Rating must be between 1 and 5 stars.");
  }

  const trimmedComment = String(comment || "").trim();
  if (trimmedComment.length < 5) {
    throw new ApiError(400, "Review comment must be at least 5 characters.");
  }

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, "Booking not found.");
  }

  if (booking.customer.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only review your own bookings.");
  }

  if (booking.farm.toString() !== farmId) {
    throw new ApiError(400, "Booking does not match the selected farm.");
  }

  if (booking.status !== "completed") {
    throw new ApiError(
      400,
      "You can only review a farm after your booking is completed."
    );
  }

  const existing = await FarmReview.findOne({ bookingId: booking._id });
  if (existing) {
    throw new ApiError(409, "You have already reviewed this completed booking.");
  }

  const review = await FarmReview.create({
    farmId: booking.farm,
    userId: req.user._id,
    bookingId: booking._id,
    reviewerName: req.user.name,
    rating: numRating,
    comment: trimmedComment,
  });

  // Notify owning farmer
  const farm = await Farm.findById(booking.farm).populate(
    "farmerId",
    "userId fullName"
  );
  if (farm?.farmerId?.userId) {
    await notifyUser({
      recipientId: farm.farmerId.userId,
      recipientRole: "farmer",
      title: `New ${numRating}-star review on ${farm.farmName}`,
      message: `${req.user.name} reviewed your farm: "${trimmedComment.slice(0, 80)}"`,
      type: "review",
      relatedId: review._id,
    });
  }

  const populated = await FarmReview.findById(review._id)
    .populate("farmId", "farmName location farmImages")
    .lean();

  res.status(201).json({
    success: true,
    message: "Review submitted successfully.",
    review: populated,
  });
});

// GET /api/reviews/farm/:farmId (Public)
const getFarmReviews = asyncHandler(async (req, res) => {
  const { farmId } = req.params;
  if (!mongoose.Types.ObjectId.isValid(farmId)) {
    throw new ApiError(400, "Invalid farm ID.");
  }

  const reviews = await FarmReview.find({ farmId })
    .sort({ createdAt: -1 })
    .lean();

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(2)
        )
      : 0;

  res.status(200).json({
    success: true,
    reviews,
    summary: {
      totalReviews,
      averageRating,
    },
  });
});

// GET /api/reviews/my-reviews (Tourist)
const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await FarmReview.find({ userId: req.user._id })
    .populate("farmId", "farmName location farmImages")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    reviews,
  });
});

// GET /api/reviews/farmer (Farmer)
const getFarmerReviews = asyncHandler(async (req, res) => {
  const farmerProfile = await FarmerProfile.findOne({
    userId: req.user._id,
  }).lean();
  if (!farmerProfile) {
    return res.status(200).json({
      success: true,
      reviews: [],
      summary: { totalReviews: 0, averageRating: 0 },
    });
  }

  const farms = await Farm.find({ farmerId: farmerProfile._id })
    .select("_id")
    .lean();
  const farmIds = farms.map((f) => f._id);

  const reviews = farmIds.length
    ? await FarmReview.find({ farmId: { $in: farmIds } })
        .populate("farmId", "farmName location")
        .sort({ createdAt: -1 })
        .lean()
    : [];

  const totalReviews = reviews.length;
  const averageRating =
    totalReviews > 0
      ? Number(
          (
            reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews
          ).toFixed(2)
        )
      : 0;

  res.status(200).json({
    success: true,
    reviews,
    summary: { totalReviews, averageRating },
  });
});

// PUT /api/reviews/:id (Tourist — edit own review)
const updateReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid review ID.");
  }

  const review = await FarmReview.findById(id);
  if (!review) throw new ApiError(404, "Review not found.");
  if (review.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only edit your own reviews.");
  }

  const { rating, comment } = req.body || {};
  if (rating !== undefined) {
    const numRating = Number(rating);
    if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
      throw new ApiError(400, "Rating must be between 1 and 5 stars.");
    }
    review.rating = numRating;
  }
  if (comment !== undefined) {
    const trimmed = String(comment).trim();
    if (trimmed.length < 5) {
      throw new ApiError(400, "Review comment must be at least 5 characters.");
    }
    review.comment = trimmed;
  }

  await review.save();
  res.status(200).json({
    success: true,
    message: "Review updated successfully.",
    review,
  });
});

// DELETE /api/reviews/:id (Tourist — delete own review)
const deleteReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid review ID.");
  }

  const review = await FarmReview.findById(id);
  if (!review) throw new ApiError(404, "Review not found.");
  if (review.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only delete your own reviews.");
  }

  await FarmReview.deleteOne({ _id: review._id });
  res.status(200).json({
    success: true,
    message: "Review deleted successfully.",
  });
});

// PATCH /api/reviews/:id/reply (Farmer — reply to review on own farm)
const replyToReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid review ID.");
  }

  const farmerProfile = await FarmerProfile.findOne({
    userId: req.user._id,
  }).lean();
  if (!farmerProfile) {
    throw new ApiError(404, "Farmer profile not found.");
  }

  const review = await FarmReview.findById(id);
  if (!review) throw new ApiError(404, "Review not found.");

  const farm = await Farm.findById(review.farmId);
  if (!farm || farm.farmerId.toString() !== farmerProfile._id.toString()) {
    throw new ApiError(
      403,
      "You can only respond to reviews on your own farms."
    );
  }

  const replyText = String(req.body?.farmerReply || "").trim();
  if (replyText.length < 3) {
    throw new ApiError(400, "Reply must be at least 3 characters.");
  }

  review.farmerReply = replyText;
  review.farmerRepliedAt = new Date();
  await review.save();

  await notifyUser({
    recipientId: review.userId,
    recipientRole: "tourist",
    title: `${farm.farmName} replied to your review`,
    message: replyText.slice(0, 120),
    type: "review",
    relatedId: review._id,
  });

  res.status(200).json({
    success: true,
    message: "Reply submitted successfully.",
    review,
  });
});

module.exports = {
  createReview,
  getFarmReviews,
  getMyReviews,
  getFarmerReviews,
  updateReview,
  deleteReview,
  replyToReview,
};
