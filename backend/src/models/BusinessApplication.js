const mongoose = require("mongoose");

const APPLICATION_BUSINESS_TYPES = [
  "Agricultural Farm",
  "Dairy Farm",
  "Poultry Farm",
  "Fishery",
  "Sericulture Farm",
  "Artisan & Handicraft Business",
  "Handloom & Artisan Business",
];

const APPLICATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "changes_requested",
];

const businessApplicationSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner user reference is required"],
      index: true,
    },
    ownerName: {
      type: String,
      trim: true,
      default: "",
    },
    businessType: {
      type: String,
      enum: {
        values: APPLICATION_BUSINESS_TYPES,
        message: "Invalid business type",
      },
      required: [true, "Business type is required"],
      index: true,
    },
    businessModel: {
      type: String,
      enum: ["Farm", "ArtisanBusiness"],
      required: true,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: "businessModel",
      required: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
    },
    location: {
      state: { type: String, trim: true, default: "" },
      district: { type: String, trim: true, default: "" },
      villageOrCity: { type: String, trim: true, default: "" },
    },
    verificationStatus: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: "Invalid verification status",
      },
      default: "pending",
      index: true,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
    },
    requestedChanges: {
      type: String,
      trim: true,
      default: "",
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

// Prevent duplicate application records for the same business
businessApplicationSchema.index(
  { businessModel: 1, businessId: 1 },
  { unique: true }
);
businessApplicationSchema.index({ verificationStatus: 1, submittedAt: -1 });
businessApplicationSchema.index({
  businessType: 1,
  verificationStatus: 1,
  submittedAt: -1,
});

const BusinessApplication =
  mongoose.models.BusinessApplication ||
  mongoose.model("BusinessApplication", businessApplicationSchema);

module.exports = {
  BusinessApplication,
  APPLICATION_BUSINESS_TYPES,
  APPLICATION_STATUSES,
};
