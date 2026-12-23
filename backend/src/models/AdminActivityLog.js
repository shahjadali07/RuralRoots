const mongoose = require("mongoose");

const ADMIN_ACTION_TYPES = [
  "FARMER_VERIFIED",
  "FARMER_REJECTED",
  "FARMER_DOCS_REQUESTED",
  "FARMER_SUSPENDED",
  "FARMER_REACTIVATED",
  "FARM_APPROVED",
  "FARM_REJECTED",
  "FARM_MODIFICATIONS_REQUESTED",
  "FARM_DEACTIVATED",
  "USER_STATUS_UPDATED",
  "CROP_APPROVED",
  "CROP_REJECTED",
  "ARTISAN_BUSINESS_APPROVED",
  "ARTISAN_BUSINESS_REJECTED",
  "APPLICATION_APPROVED",
  "APPLICATION_REJECTED",
  "APPLICATION_CHANGES_REQUESTED",
];

const adminActivityLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    actionType: {
      type: String,
      enum: ADMIN_ACTION_TYPES,
      required: true,
      index: true,
    },
    targetModel: {
      type: String,
      enum: ["FarmerProfile", "Farm", "User", "CropListing", "ArtisanBusiness"],
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

adminActivityLogSchema.index({ createdAt: -1 });

const AdminActivityLog =
  mongoose.models.AdminActivityLog ||
  mongoose.model("AdminActivityLog", adminActivityLogSchema);

module.exports = { AdminActivityLog, ADMIN_ACTION_TYPES };
