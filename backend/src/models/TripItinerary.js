const mongoose = require("mongoose");

const itineraryDaySchema = new mongoose.Schema(
  {
    dayNumber: { type: Number, required: true, min: 1 },
    title: { type: String, required: true, trim: true },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      default: null,
    },
    activities: { type: [String], default: [] },
    visitingOrder: { type: [String], default: [] },
    estimatedDuration: { type: String, trim: true, default: "Full Day (6-8 hrs)" },
    mealRecommendations: { type: String, trim: true, default: "" },
    accommodationSuggestion: { type: String, trim: true, default: "" },
    transportationCost: { type: Number, default: 0, min: 0 },
    estimatedDayExpense: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const tripItinerarySchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Trip title is required"],
      trim: true,
      maxlength: 140,
    },
    preferences: {
      destination: { type: String, required: true, trim: true },
      startingLocation: { type: String, trim: true, default: "" },
      startDate: { type: String, trim: true, default: "" },
      days: { type: Number, required: true, min: 1, max: 14 },
      adults: { type: Number, required: true, min: 1, default: 2 },
      children: { type: Number, default: 0, min: 0 },
      rooms: { type: Number, default: 1, min: 1 },
      totalBudget: { type: Number, required: true, min: 500 },
      preferredAccommodation: {
        type: String,
        trim: true,
        default: "Farm Cottage",
      },
      transportationPreference: {
        type: String,
        trim: true,
        default: "Shared Cab",
      },
      interests: { type: [String], default: [] },
      travelPreferences: { type: String, trim: true, default: "" },
    },
    days: {
      type: [itineraryDaySchema],
      default: [],
    },
    budgetBreakdown: {
      experienceCharges: { type: Number, default: 0 },
      accommodation: { type: Number, default: 0 },
      food: { type: Number, default: 0 },
      transportation: { type: Number, default: 0 },
      additionalActivities: { type: Number, default: 0 },
      totalEstimatedCost: { type: Number, default: 0 },
    },
    aiSummary: {
      type: String,
      trim: true,
      default: "",
    },
    generationSource: {
      type: String,
      enum: ["ai", "rule-based"],
      default: "rule-based",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

tripItinerarySchema.index({ userId: 1, createdAt: -1 });

const TripItinerary =
  mongoose.models.TripItinerary ||
  mongoose.model("TripItinerary", tripItinerarySchema);

module.exports = { TripItinerary };
