const express = require("express");
const {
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
} = require("../controllers/aiPlannerController");
const { protect, optionalProtect } = require("../middleware/authMiddleware");
const { authorizeRoles } = require("../middleware/roleMiddleware");

const router = express.Router();

// Public / Optional-Auth AI endpoints
router.get("/nearby-farms", getNearbyFarms);
router.get("/recommendations", getRecommendations);
router.post("/budget", estimateBudget);
router.post("/budget/optimize", optimizeBudget);
router.post("/budget/compare", compareBudgets);
router.post("/trip-planner/generate", generateItinerary);
router.post("/chat", optionalProtect, chatWithAssistant);

// Conversational Booking System endpoints
router.get("/booking/availability/:farmId", getAiBookingAvailability);
router.post(
  "/booking/quote",
  protect,
  authorizeRoles("tourist"),
  getAiBookingQuote
);
router.post(
  "/booking/confirm",
  protect,
  authorizeRoles("tourist"),
  confirmAiBookingHandler
);
router.post(
  "/booking/cancel",
  protect,
  authorizeRoles("tourist"),
  cancelAiBookingHandler
);

// Protected Tourist Budget Plan Management
router.post("/budget/plans", protect, authorizeRoles("tourist"), saveBudgetPlan);
router.get("/budget/plans", protect, authorizeRoles("tourist"), getMyBudgetPlans);
router.get(
  "/budget/plans/:id",
  protect,
  authorizeRoles("tourist"),
  getBudgetPlanById
);
router.put(
  "/budget/plans/:id",
  protect,
  authorizeRoles("tourist"),
  updateBudgetPlan
);
router.delete(
  "/budget/plans/:id",
  protect,
  authorizeRoles("tourist"),
  deleteBudgetPlan
);

// Protected Conversation History & Memory endpoints
router.post("/conversations", protect, createConversation);
router.get("/conversations", protect, listConversations);
router.get("/conversations/:id", protect, getConversationById);
router.patch("/conversations/:id/clear", protect, clearConversation);
router.delete("/conversations/:id", protect, deleteConversation);

// Protected Tourist Itinerary Management
router.post("/itineraries", protect, authorizeRoles("tourist"), saveItinerary);
router.get("/itineraries", protect, authorizeRoles("tourist"), getMyItineraries);
router.get(
  "/itineraries/:id",
  protect,
  authorizeRoles("tourist"),
  getItineraryById
);
router.put(
  "/itineraries/:id",
  protect,
  authorizeRoles("tourist"),
  updateItinerary
);
router.delete(
  "/itineraries/:id",
  protect,
  authorizeRoles("tourist"),
  deleteItinerary
);

module.exports = router;
