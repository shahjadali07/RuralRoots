const mongoose = require("mongoose");

const budgetLineItemSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: [
        "accommodation",
        "food",
        "activities",
        "transportation",
        "additional",
      ],
      required: true,
    },
    label: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    source: {
      type: String,
      enum: ["actual", "estimated"],
      required: true,
    },
    note: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const budgetPlanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Budget plan title is required"],
      trim: true,
      maxlength: 140,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      default: null,
    },
    inputs: {
      totalBudget: { type: Number, required: true, min: 100 },
      destination: { type: String, trim: true, default: "" },
      startDate: { type: String, trim: true, default: "" },
      days: { type: Number, required: true, min: 1, max: 30 },
      adults: { type: Number, required: true, min: 1, max: 50 },
      children: { type: Number, default: 0, min: 0, max: 50 },
      rooms: { type: Number, required: true, min: 1, max: 25 },
      transportationPreference: {
        type: String,
        enum: ["Public Transit", "Shared Cab", "Private Cab", "Self Drive"],
        default: "Shared Cab",
      },
      preferredAccommodation: {
        type: String,
        enum: [
          "Day Visit Only",
          "Eco Tent",
          "Farm Cottage",
          "Heritage Homestead",
          "Any",
        ],
        default: "Farm Cottage",
      },
      preferredActivities: { type: [String], default: [] },
    },
    breakdown: {
      experienceCharges: { type: Number, default: 0, min: 0 },
      accommodation: { type: Number, default: 0, min: 0 },
      food: { type: Number, default: 0, min: 0 },
      transportation: { type: Number, default: 0, min: 0 },
      additionalActivities: { type: Number, default: 0, min: 0 },
      totalEstimatedCost: { type: Number, default: 0, min: 0 },
      remainingBalance: { type: Number, default: 0 },
      costPerPerson: { type: Number, default: 0, min: 0 },
      dailyExpenseEstimate: { type: Number, default: 0, min: 0 },
      isWithinBudget: { type: Boolean, default: true },
      actualPricesTotal: { type: Number, default: 0, min: 0 },
      estimatedExpensesTotal: { type: Number, default: 0, min: 0 },
      lineItems: { type: [budgetLineItemSchema], default: [] },
      missingPriceWarnings: { type: [String], default: [] },
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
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

budgetPlanSchema.index({ userId: 1, createdAt: -1 });

const BudgetPlan =
  mongoose.models.BudgetPlan || mongoose.model("BudgetPlan", budgetPlanSchema);

module.exports = { BudgetPlan };
