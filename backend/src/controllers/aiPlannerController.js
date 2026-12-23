const mongoose = require("mongoose");
const { TripItinerary } = require("../models/TripItinerary");
const { BudgetPlan } = require("../models/BudgetPlan");
const { Availability } = require("../models/Availability");
const { AiConversation } = require("../models/AiConversation");
const {
  calculateTripBudget,
  optimizeTripBudget,
  compareFarmBudgets,
  scoreAndRecommendFarms,
  findNearbyFarms,
  generateTripItinerary,
  generateChatResponse,
} = require("../services/aiPlannerService");
const {
  getFarmAvailableDates,
  calculateBookingQuote,
  confirmAiBooking,
  cancelUserBookingById,
} = require("../services/bookingService");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

// GET /api/ai/nearby-farms
const getNearbyFarms = asyncHandler(async (req, res) => {
  const {
    lat,
    lng,
    radius = 50,
    destination = "",
    activities = "",
    budget = 0,
    date = "",
    travelers = 1,
  } = req.query;

  const farms = await findNearbyFarms({
    lat,
    lng,
    radiusKm: radius,
    destination,
    activities,
    budget,
    date,
    travelers,
  });

  res.status(200).json({
    success: true,
    farms,
  });
});

// GET /api/ai/recommendations
const getRecommendations = asyncHandler(async (req, res) => {
  const {
    destination = "",
    budget = 0,
    activities = "",
    date = "",
    travelers = 1,
    lat,
    lng,
    radius = 50,
  } = req.query;

  const recommendations = await scoreAndRecommendFarms({
    destination,
    budget,
    activities,
    date,
    travelers,
    lat,
    lng,
    radius,
  });

  res.status(200).json({
    success: true,
    recommendations,
  });
});

function validateBudgetInputs(body = {}) {
  const days = Number(body.days ?? 2);
  const adults = Number(body.adults ?? 2);
  const children = Number(body.children ?? 0);
  const rooms = body.rooms !== undefined ? Number(body.rooms) : Math.ceil(adults / 2);
  const totalBudget =
    body.totalBudget !== undefined ? Number(body.totalBudget) : 0;

  if (!Number.isFinite(days) || days < 1 || days > 30) {
    throw new ApiError(400, "Number of days must be between 1 and 30.");
  }
  if (!Number.isFinite(adults) || adults < 1 || adults > 50) {
    throw new ApiError(400, "Number of adults must be at least 1.");
  }
  if (!Number.isFinite(children) || children < 0 || children > 50) {
    throw new ApiError(400, "Number of children cannot be negative.");
  }
  if (!Number.isFinite(rooms) || rooms < 1 || rooms > 25) {
    throw new ApiError(400, "Number of rooms must be at least 1.");
  }
  if (!Number.isFinite(totalBudget) || totalBudget < 0) {
    throw new ApiError(400, "Total budget cannot be negative.");
  }

  return {
    days,
    adults,
    children,
    rooms,
    totalBudget,
    destination: String(body.destination || "").trim(),
    startDate: String(body.startDate || "").trim(),
    preferredAccommodation: String(
      body.preferredAccommodation || "Farm Cottage"
    ).trim(),
    transportationPreference: String(
      body.transportationPreference || "Shared Cab"
    ).trim(),
    preferredActivities: Array.isArray(body.preferredActivities)
      ? body.preferredActivities.map((a) => String(a).trim()).filter(Boolean)
      : String(body.preferredActivities || "")
          .split(",")
          .map((a) => a.trim())
          .filter(Boolean),
  };
}

// POST /api/ai/budget
const estimateBudget = asyncHandler(async (req, res) => {
  const inputs = validateBudgetInputs(req.body || {});
  const { farmId, farmPricePerVisitor } = req.body || {};

  let resolvedPrice =
    farmPricePerVisitor !== undefined && farmPricePerVisitor !== null
      ? Number(farmPricePerVisitor)
      : null;
  let hasActualFarmPrice = resolvedPrice !== null && Number.isFinite(resolvedPrice) && resolvedPrice >= 0;

  if (farmId) {
    if (!mongoose.Types.ObjectId.isValid(farmId)) {
      throw new ApiError(400, "Invalid farm ID.");
    }
    const avails = await Availability.find({
      farm: farmId,
      isAvailable: true,
    })
      .select("pricePerVisitor")
      .lean();
    if (avails.length > 0) {
      resolvedPrice = Math.min(...avails.map((a) => a.pricePerVisitor));
      hasActualFarmPrice = true;
    } else {
      resolvedPrice = null;
      hasActualFarmPrice = false;
    }
  } else if (resolvedPrice === null && req.body?.farmPricePerVisitor === undefined) {
    // Preserve backward compatibility for callers without farmId
    resolvedPrice = 600;
    hasActualFarmPrice = true;
  }

  const budgetBreakdown = calculateTripBudget({
    ...inputs,
    farmPricePerVisitor: resolvedPrice,
    hasActualFarmPrice,
  });

  res.status(200).json({
    success: true,
    budgetBreakdown,
  });
});

// POST /api/ai/budget/optimize
const optimizeBudget = asyncHandler(async (req, res) => {
  const inputs = validateBudgetInputs(req.body || {});
  if (inputs.totalBudget < 100) {
    throw new ApiError(400, "Total budget must be at least ₹100 for optimization.");
  }

  const optimization = await optimizeTripBudget(inputs);

  res.status(200).json({
    success: true,
    optimization,
  });
});

// POST /api/ai/budget/compare
const compareBudgets = asyncHandler(async (req, res) => {
  const inputs = validateBudgetInputs(req.body || {});
  const { farmIds = [] } = req.body || {};

  if (!Array.isArray(farmIds) || farmIds.length < 2 || farmIds.length > 4) {
    throw new ApiError(400, "Please select between 2 and 4 farms to compare.");
  }
  for (const id of farmIds) {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new ApiError(400, `Invalid farm ID: ${id}`);
    }
  }

  const comparison = await compareFarmBudgets({
    farmIds,
    ...inputs,
  });

  res.status(200).json({
    success: true,
    comparison,
  });
});

// POST /api/ai/trip-planner/generate
const generateItinerary = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const destination = String(body.destination || "").trim();
  if (destination.length < 2) {
    throw new ApiError(400, "Destination is required (at least 2 characters).");
  }

  const days = Math.min(14, Math.max(1, Number(body.days) || 2));
  const adults = Math.max(1, Number(body.adults) || 2);
  const children = Math.max(0, Number(body.children) || 0);
  const totalBudget = Math.max(500, Number(body.totalBudget) || 5000);

  const preferences = {
    destination,
    startingLocation: String(body.startingLocation || "").trim(),
    startDate: String(body.startDate || "").trim(),
    days,
    adults,
    children,
    totalBudget,
    preferredAccommodation: String(
      body.preferredAccommodation || "Farm Cottage"
    ).trim(),
    interests: Array.isArray(body.interests)
      ? body.interests.map((i) => String(i).trim()).filter(Boolean)
      : String(body.interests || "")
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean),
    travelPreferences: String(body.travelPreferences || "").trim(),
  };

  const itinerary = await generateTripItinerary(preferences);

  res.status(200).json({
    success: true,
    itinerary,
  });
});

// POST /api/ai/chat
const chatWithAssistant = asyncHandler(async (req, res) => {
  const message = String(req.body?.message || "").trim();
  if (message.length < 2) {
    throw new ApiError(400, "Please enter a question or message.");
  }

  const conversationId = req.body?.conversationId || null;
  if (conversationId && !mongoose.Types.ObjectId.isValid(conversationId)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const rawLang = String(req.body?.preferredLanguage || "auto").toLowerCase();
  const preferredLanguage = ["auto", "en", "hi", "hinglish"].includes(rawLang)
    ? rawLang
    : "auto";

  const result = await generateChatResponse({
    message,
    userId: req.user?._id || null,
    conversationId,
    lat: req.body?.lat,
    lng: req.body?.lng,
    radius: req.body?.radius,
    preferredLanguage,
  });

  res.status(200).json({
    success: true,
    ...result,
  });
});

// POST /api/ai/conversations
const createConversation = asyncHandler(async (req, res) => {
  const title =
    String(req.body?.title || "").trim() || "New RuralRoots Chat";
  const conversation = await AiConversation.create({
    userId: req.user._id,
    title,
    context: {
      destination: "",
      budget: null,
      days: null,
      activities: [],
      referencedFarmIds: [],
      focusedFarmId: null,
    },
    messages: [],
  });

  res.status(201).json({
    success: true,
    conversation,
  });
});

// GET /api/ai/conversations
const listConversations = asyncHandler(async (req, res) => {
  const conversations = await AiConversation.find({ userId: req.user._id })
    .select("title context.destination messages updatedAt createdAt")
    .sort({ updatedAt: -1 })
    .limit(30)
    .lean();

  res.status(200).json({
    success: true,
    conversations: conversations.map((c) => ({
      _id: c._id,
      title: c.title,
      destination: c.context?.destination || "",
      messageCount: c.messages?.length || 0,
      updatedAt: c.updatedAt,
      createdAt: c.createdAt,
    })),
  });
});

// GET /api/ai/conversations/:id
const getConversationById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const conversation = await AiConversation.findById(id).lean();
  if (!conversation) throw new ApiError(404, "Conversation not found.");
  if (conversation.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to view this conversation."
    );
  }

  res.status(200).json({
    success: true,
    conversation,
  });
});

// PATCH /api/ai/conversations/:id/clear
const clearConversation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const conversation = await AiConversation.findById(id);
  if (!conversation) throw new ApiError(404, "Conversation not found.");
  if (conversation.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to clear this conversation."
    );
  }

  conversation.messages = [];
  conversation.context = {
    destination: "",
    budget: null,
    days: null,
    activities: [],
    referencedFarmIds: [],
    focusedFarmId: null,
  };
  await conversation.save();

  res.status(200).json({
    success: true,
    message: "Conversation cleared.",
    conversation,
  });
});

// DELETE /api/ai/conversations/:id
const deleteConversation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid conversation ID.");
  }

  const conversation = await AiConversation.findById(id);
  if (!conversation) throw new ApiError(404, "Conversation not found.");
  if (conversation.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(
      403,
      "You are not authorized to delete this conversation."
    );
  }

  await AiConversation.deleteOne({ _id: conversation._id });

  res.status(200).json({
    success: true,
    message: "Conversation deleted.",
  });
});

// POST /api/ai/itineraries (Tourist)
const saveItinerary = asyncHandler(async (req, res) => {
  const body = req.body || {};
  if (!body.preferences?.destination) {
    throw new ApiError(400, "Trip destination is required to save itinerary.");
  }

  const doc = await TripItinerary.create({
    userId: req.user._id,
    title:
      String(body.title || "").trim() ||
      `${body.preferences.days || 2}-Day ${body.preferences.destination} Trip`,
    preferences: body.preferences,
    days: Array.isArray(body.days)
      ? body.days.map((d) => ({
          dayNumber: d.dayNumber,
          title: d.title,
          farmId: mongoose.Types.ObjectId.isValid(d.farmId) ? d.farmId : null,
          activities: d.activities || [],
          visitingOrder: d.visitingOrder || [],
          estimatedDuration: d.estimatedDuration || "",
          mealRecommendations: d.mealRecommendations || "",
          accommodationSuggestion: d.accommodationSuggestion || "",
          transportationCost: Number(d.transportationCost) || 0,
          estimatedDayExpense: Number(d.estimatedDayExpense) || 0,
        }))
      : [],
    budgetBreakdown: body.budgetBreakdown || {},
    aiSummary: String(body.aiSummary || ""),
    generationSource: body.generationSource === "ai" ? "ai" : "rule-based",
  });

  res.status(201).json({
    success: true,
    message: "Trip itinerary saved to My Trips.",
    itinerary: doc,
  });
});

// GET /api/ai/itineraries (Tourist)
const getMyItineraries = asyncHandler(async (req, res) => {
  const itineraries = await TripItinerary.find({ userId: req.user._id })
    .populate("days.farmId", "farmName location farmImages")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    itineraries,
  });
});

// GET /api/ai/itineraries/:id (Tourist)
const getItineraryById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid itinerary ID.");
  }

  const itinerary = await TripItinerary.findById(id)
    .populate("days.farmId", "farmName location farmImages farmingType")
    .lean();

  if (!itinerary) throw new ApiError(404, "Itinerary not found.");
  if (itinerary.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only view your own saved trips.");
  }

  res.status(200).json({
    success: true,
    itinerary,
  });
});

// PUT /api/ai/itineraries/:id (Tourist — edit & optionally regenerate)
const updateItinerary = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid itinerary ID.");
  }

  const doc = await TripItinerary.findById(id);
  if (!doc) throw new ApiError(404, "Itinerary not found.");
  if (doc.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only update your own saved trips.");
  }

  const body = req.body || {};
  if (body.title) doc.title = String(body.title).trim();

  if (body.preferences) {
    doc.preferences = {
      ...doc.preferences.toObject(),
      ...body.preferences,
    };
  }

  if (body.regenerate) {
    const regenerated = await generateTripItinerary(doc.preferences);
    doc.title = body.title || regenerated.title;
    doc.days = regenerated.days.map((d) => ({
      dayNumber: d.dayNumber,
      title: d.title,
      farmId: d.farmId,
      activities: d.activities,
      visitingOrder: d.visitingOrder,
      estimatedDuration: d.estimatedDuration,
      mealRecommendations: d.mealRecommendations,
      accommodationSuggestion: d.accommodationSuggestion,
      transportationCost: d.transportationCost,
      estimatedDayExpense: d.estimatedDayExpense,
    }));
    doc.budgetBreakdown = regenerated.budgetBreakdown;
    doc.aiSummary = regenerated.aiSummary;
    doc.generationSource = regenerated.generationSource;
  }

  await doc.save();

  const populated = await TripItinerary.findById(doc._id)
    .populate("days.farmId", "farmName location farmImages farmingType")
    .lean();

  res.status(200).json({
    success: true,
    message: body.regenerate
      ? "Trip itinerary regenerated and saved."
      : "Trip updated successfully.",
    itinerary: populated,
  });
});

// DELETE /api/ai/itineraries/:id (Tourist)
const deleteItinerary = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid itinerary ID.");
  }

  const doc = await TripItinerary.findById(id);
  if (!doc) throw new ApiError(404, "Itinerary not found.");
  if (doc.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only delete your own saved trips.");
  }

  await TripItinerary.deleteOne({ _id: doc._id });

  res.status(200).json({
    success: true,
    message: "Trip itinerary deleted.",
  });
});

// POST /api/ai/budget/plans (Tourist)
const saveBudgetPlan = asyncHandler(async (req, res) => {
  const inputs = validateBudgetInputs(req.body || {});
  if (inputs.totalBudget < 100) {
    throw new ApiError(400, "Total budget must be at least ₹100.");
  }

  const title =
    String(req.body?.title || "").trim() ||
    `${inputs.destination || "Rural India"} ${inputs.days}-Day Budget Plan`;

  let farmId = req.body?.farmId || null;
  let resolvedPrice = null;
  let hasActualFarmPrice = false;

  if (farmId) {
    if (!mongoose.Types.ObjectId.isValid(farmId)) {
      throw new ApiError(400, "Invalid farm ID.");
    }
    const avails = await Availability.find({
      farm: farmId,
      isAvailable: true,
    })
      .select("pricePerVisitor")
      .lean();
    if (avails.length > 0) {
      resolvedPrice = Math.min(...avails.map((a) => a.pricePerVisitor));
      hasActualFarmPrice = true;
    }
  } else {
    farmId = null;
  }

  const breakdown = calculateTripBudget({
    ...inputs,
    farmPricePerVisitor: resolvedPrice,
    hasActualFarmPrice,
  });

  const doc = await BudgetPlan.create({
    userId: req.user._id,
    title,
    farmId,
    inputs,
    breakdown,
    notes: String(req.body?.notes || "").trim(),
  });

  res.status(201).json({
    success: true,
    message: "Budget plan saved successfully.",
    budgetPlan: doc,
  });
});

// GET /api/ai/budget/plans (Tourist)
const getMyBudgetPlans = asyncHandler(async (req, res) => {
  const budgetPlans = await BudgetPlan.find({ userId: req.user._id })
    .populate("farmId", "farmName location farmImages")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    budgetPlans,
  });
});

// GET /api/ai/budget/plans/:id (Tourist)
const getBudgetPlanById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid budget plan ID.");
  }

  const doc = await BudgetPlan.findById(id).populate(
    "farmId",
    "farmName location farmImages"
  );
  if (!doc) throw new ApiError(404, "Budget plan not found.");
  if (doc.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only access your own saved budget plans.");
  }

  res.status(200).json({
    success: true,
    budgetPlan: doc,
  });
});

// PUT /api/ai/budget/plans/:id (Tourist)
const updateBudgetPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid budget plan ID.");
  }

  const doc = await BudgetPlan.findById(id);
  if (!doc) throw new ApiError(404, "Budget plan not found.");
  if (doc.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only update your own saved budget plans.");
  }

  const merged = {
    ...doc.inputs.toObject(),
    ...(req.body?.inputs || req.body || {}),
  };
  const inputs = validateBudgetInputs(merged);
  if (inputs.totalBudget < 100) {
    throw new ApiError(400, "Total budget must be at least ₹100.");
  }

  const nextFarmId =
    req.body?.farmId !== undefined ? req.body.farmId || null : doc.farmId;
  let resolvedPrice = null;
  let hasActualFarmPrice = false;
  if (nextFarmId) {
    if (!mongoose.Types.ObjectId.isValid(nextFarmId)) {
      throw new ApiError(400, "Invalid farm ID.");
    }
    const avails = await Availability.find({
      farm: nextFarmId,
      isAvailable: true,
    })
      .select("pricePerVisitor")
      .lean();
    if (avails.length > 0) {
      resolvedPrice = Math.min(...avails.map((a) => a.pricePerVisitor));
      hasActualFarmPrice = true;
    }
  }

  doc.title = String(req.body?.title || doc.title).trim();
  doc.farmId = nextFarmId;
  doc.inputs = inputs;
  doc.breakdown = calculateTripBudget({
    ...inputs,
    farmPricePerVisitor: resolvedPrice,
    hasActualFarmPrice,
  });
  if (req.body?.notes !== undefined) {
    doc.notes = String(req.body.notes).trim();
  }
  await doc.save();

  res.status(200).json({
    success: true,
    message: "Budget plan updated and recalculated.",
    budgetPlan: doc,
  });
});

// DELETE /api/ai/budget/plans/:id (Tourist)
const deleteBudgetPlan = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid budget plan ID.");
  }

  const doc = await BudgetPlan.findById(id);
  if (!doc) throw new ApiError(404, "Budget plan not found.");
  if (doc.userId.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You can only delete your own saved budget plans.");
  }

  await BudgetPlan.deleteOne({ _id: doc._id });

  res.status(200).json({
    success: true,
    message: "Budget plan deleted.",
  });
});

// GET /api/ai/booking/availability/:farmId
const getAiBookingAvailability = asyncHandler(async (req, res) => {
  const { farmId } = req.params;
  const guests = Math.max(1, Number(req.query?.guests) || 1);
  const data = await getFarmAvailableDates(farmId, guests);

  res.status(200).json({
    success: true,
    ...data,
  });
});

// POST /api/ai/booking/quote (Tourist)
const getAiBookingQuote = asyncHandler(async (req, res) => {
  const {
    farmId,
    checkInDate,
    checkOutDate = "",
    timeSlot = "",
    adults = 2,
    children = 0,
    rooms = 1,
    selectedActivities = [],
  } = req.body || {};

  const quote = await calculateBookingQuote({
    customerId: req.user._id,
    farmId,
    checkInDate,
    checkOutDate,
    timeSlot,
    adults,
    children,
    rooms,
    selectedActivities,
  });

  res.status(200).json({
    success: true,
    quote,
  });
});

// POST /api/ai/booking/confirm (Tourist)
const confirmAiBookingHandler = asyncHandler(async (req, res) => {
  const {
    confirm,
    farmId,
    checkInDate,
    checkOutDate = "",
    timeSlot = "",
    adults = 2,
    children = 0,
    rooms = 1,
    selectedActivities = [],
    specialRequests = "",
    idempotencyKey = "",
  } = req.body || {};

  if (confirm !== true) {
    throw new ApiError(
      400,
      "Explicit tourist confirmation (confirm: true) is required before creating a booking."
    );
  }

  const result = await confirmAiBooking({
    user: req.user,
    farmId,
    checkInDate,
    checkOutDate,
    timeSlot,
    adults,
    children,
    rooms,
    selectedActivities,
    specialRequests,
    idempotencyKey,
  });

  res.status(result.duplicatePrevented ? 200 : 201).json({
    success: true,
    message: result.duplicatePrevented
      ? "Duplicate booking prevented; returning existing reservation."
      : `Booking ${result.booking.bookingCode} confirmed successfully.`,
    booking: result.booking,
    duplicatePrevented: result.duplicatePrevented,
  });
});

// POST /api/ai/booking/cancel (Tourist)
const cancelAiBookingHandler = asyncHandler(async (req, res) => {
  const { bookingId, bookingCode, cancellationReason = "" } = req.body || {};
  const target = bookingId || bookingCode;
  if (!target) {
    throw new ApiError(400, "Booking ID or booking code is required.");
  }

  const booking = await cancelUserBookingById({
    user: req.user,
    bookingIdOrCode: target,
    cancellationReason,
  });

  res.status(200).json({
    success: true,
    message: `Booking ${booking.bookingCode} cancelled successfully.`,
    booking,
  });
});

module.exports = {
  getNearbyFarms,
  getRecommendations,
  estimateBudget,
  optimizeBudget,
  compareBudgets,
  saveBudgetPlan,
  getMyBudgetPlans,
  getBudgetPlanById,
  updateBudgetPlan,
  deleteBudgetPlan,
  getAiBookingAvailability,
  getAiBookingQuote,
  confirmAiBookingHandler,
  cancelAiBookingHandler,
  generateItinerary,
  chatWithAssistant,
  saveItinerary,
  getMyItineraries,
  getItineraryById,
  updateItinerary,
  deleteItinerary,
  createConversation,
  listConversations,
  getConversationById,
  clearConversation,
  deleteConversation,
};
