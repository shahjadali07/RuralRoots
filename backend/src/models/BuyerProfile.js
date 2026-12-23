const mongoose = require("mongoose");

const BUYER_TYPES = [
  "Individual Consumer",
  "Retailer",
  "Wholesaler",
  "Restaurant / Hotel",
  "Food Processing Company",
  "Other",
];

const PREFERRED_FARMING_TYPES = ["All", "Organic", "Conventional"];

function calculateBuyerCompletion(doc) {
  let score = 20; // Base 20% for verified User account
  if (doc.buyerType) score += 15;
  if (doc.address?.state && doc.address?.district && doc.address?.cityOrVillage) {
    score += 25;
  }
  if (doc.address?.completeAddress && /^\d{6}$/.test(doc.address?.pincode || "")) {
    score += 20;
  }
  if (
    (doc.preferredCategories && doc.preferredCategories.length > 0) ||
    (doc.preferredLocations && doc.preferredLocations.length > 0)
  ) {
    score += 20;
  }
  return Math.min(100, score);
}

const buyerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true,
      index: true,
    },
    buyerType: {
      type: String,
      enum: {
        values: BUYER_TYPES,
        message: "Invalid buyer type",
      },
      default: "Individual Consumer",
    },
    businessName: {
      type: String,
      trim: true,
      default: "",
      maxlength: [120, "Business name cannot exceed 120 characters"],
    },
    businessRegistrationNumber: {
      type: String,
      trim: true,
      default: "",
      maxlength: [60, "Registration number cannot exceed 60 characters"],
    },
    gstNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
      maxlength: [20, "GST number cannot exceed 20 characters"],
    },
    address: {
      state: { type: String, trim: true, default: "", maxlength: 80 },
      district: { type: String, trim: true, default: "", maxlength: 80 },
      cityOrVillage: { type: String, trim: true, default: "", maxlength: 100 },
      completeAddress: { type: String, trim: true, default: "", maxlength: 300 },
      pincode: {
        type: String,
        trim: true,
        default: "",
        validate: {
          validator(v) {
            return !v || /^\d{6}$/.test(v);
          },
          message: "PIN code must be a 6-digit number",
        },
      },
    },
    preferredCategories: {
      type: [String],
      default: [],
    },
    preferredLocations: {
      type: [String],
      default: [],
    },
    purchasingPreferences: {
      preferredFarmingType: {
        type: String,
        enum: PREFERRED_FARMING_TYPES,
        default: "All",
      },
      minPrice: { type: Number, default: null, min: 0 },
      maxPrice: { type: Number, default: null, min: 0 },
      bulkRequirements: {
        type: String,
        trim: true,
        default: "",
        maxlength: 300,
      },
    },
    profileCompletion: {
      type: Number,
      default: 35,
      min: 0,
      max: 100,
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

buyerProfileSchema.pre("save", function syncCompletion(next) {
  this.profileCompletion = calculateBuyerCompletion(this);
  next();
});

const BuyerProfile =
  mongoose.models.BuyerProfile ||
  mongoose.model("BuyerProfile", buyerProfileSchema);

module.exports = {
  BuyerProfile,
  BUYER_TYPES,
  PREFERRED_FARMING_TYPES,
};
