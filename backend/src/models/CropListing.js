const mongoose = require("mongoose");

const QUANTITY_UNITS = ["KG", "Quintal", "Ton"];
const CROP_QUALITIES = ["Grade A", "Grade B", "Grade C"];
const LISTING_STATUSES = [
  "Draft",
  "Pending Approval",
  "Approved",
  "Rejected",
  "Sold Out",
];

const cropListingSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FarmerProfile",
      required: [true, "Farmer profile reference is required"],
      index: true,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: [true, "Farm reference is required"],
      index: true,
    },
    cropName: {
      type: String,
      required: [true, "Crop name is required"],
      trim: true,
      minlength: [2, "Crop name must be at least 2 characters"],
      maxlength: [100, "Crop name cannot exceed 100 characters"],
    },
    category: {
      type: String,
      required: [true, "Crop category is required"],
      trim: true,
      maxlength: [80, "Crop category cannot exceed 80 characters"],
    },
    quantity: {
      type: Number,
      required: [true, "Available quantity is required"],
      min: [0.1, "Quantity must be greater than 0"],
    },
    quantityUnit: {
      type: String,
      enum: {
        values: QUANTITY_UNITS,
        message: "Quantity unit must be KG, Quintal, or Ton",
      },
      required: [true, "Quantity unit is required"],
    },
    expectedPrice: {
      type: Number,
      required: [true, "Expected price is required"],
      min: [1, "Expected price must be at least 1"],
    },
    priceUnit: {
      type: String,
      required: [true, "Price unit is required"],
      trim: true,
      maxlength: [40, "Price unit cannot exceed 40 characters"],
    },
    quality: {
      type: String,
      enum: {
        values: CROP_QUALITIES,
        message: "Crop quality must be Grade A, Grade B, or Grade C",
      },
      required: [true, "Crop quality grade is required"],
    },
    harvestDate: {
      type: Date,
      required: [true, "Harvest date is required"],
    },
    availabilityDate: {
      type: Date,
      required: [true, "Expected availability date is required"],
    },
    description: {
      type: String,
      required: [true, "Crop description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    images: {
      type: [String],
      default: [],
    },
    listingStatus: {
      type: String,
      enum: {
        values: LISTING_STATUSES,
        message: "Invalid listing status",
      },
      default: "Pending Approval",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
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

cropListingSchema.index({ listingStatus: 1, category: 1, createdAt: -1 });
cropListingSchema.index({ farmerId: 1, listingStatus: 1, createdAt: -1 });

const CropListing =
  mongoose.models.CropListing ||
  mongoose.model("CropListing", cropListingSchema);

module.exports = {
  CropListing,
  QUANTITY_UNITS,
  CROP_QUALITIES,
  LISTING_STATUSES,
};
