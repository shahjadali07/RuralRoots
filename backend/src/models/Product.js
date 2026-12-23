const mongoose = require("mongoose");

const PRODUCT_UNITS = ["kg", "quintal", "ton"];
const QUALITY_GRADES = ["Grade A", "Grade B", "Grade C", "Export Quality"];
const ORGANIC_STATUSES = ["Organic", "Conventional"];
const AVAILABILITY_STATUSES = [
  "Available",
  "Limited Stock",
  "Out of Stock",
  "Upcoming Harvest",
];

function computeAvailabilityStatus(doc) {
  if (doc.quantity <= 0) {
    return "Out of Stock";
  }
  if (doc.availabilityDate && new Date(doc.availabilityDate) > new Date()) {
    return "Upcoming Harvest";
  }
  const lowThreshold = Math.max(5, (doc.minimumOrderQuantity || 1) * 2);
  if (doc.quantity <= lowThreshold) {
    return "Limited Stock";
  }
  return "Available";
}

const productSchema = new mongoose.Schema(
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
    productName: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: [2, "Product name must be at least 2 characters"],
      maxlength: [120, "Product name cannot exceed 120 characters"],
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      maxlength: [1500, "Description cannot exceed 1500 characters"],
    },
    category: {
      type: String,
      required: [true, "Product category is required"],
      trim: true,
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    quantity: {
      type: Number,
      required: [true, "Available quantity is required"],
      min: [0, "Quantity cannot be negative"],
    },
    unit: {
      type: String,
      enum: {
        values: PRODUCT_UNITS,
        message: "Unit must be kg, quintal, or ton",
      },
      required: [true, "Quantity unit is required"],
    },
    minimumOrderQuantity: {
      type: Number,
      default: 1,
      min: [1, "Minimum order quantity must be at least 1"],
    },
    expectedFutureQuantity: {
      type: Number,
      default: 0,
      min: [0, "Expected future quantity cannot be negative"],
    },
    price: {
      type: Number,
      required: [true, "Price per unit is required"],
      min: [1, "Price must be at least 1"],
    },
    minNegotiablePrice: {
      type: Number,
      default: null,
      min: [0, "Minimum negotiable price cannot be negative"],
    },
    bulkPricing: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "Bulk pricing note cannot exceed 200 characters"],
    },
    qualityGrade: {
      type: String,
      enum: {
        values: QUALITY_GRADES,
        message: "Invalid quality grade",
      },
      required: [true, "Product grade is required"],
    },
    qualityDescription: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Quality description cannot exceed 500 characters"],
    },
    organicStatus: {
      type: String,
      enum: {
        values: ORGANIC_STATUSES,
        message: "Organic status must be Organic or Conventional",
      },
      default: "Organic",
      index: true,
    },
    certifications: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "Certifications cannot exceed 200 characters"],
    },
    harvestDate: {
      type: Date,
      required: [true, "Harvest date is required"],
    },
    availabilityDate: {
      type: Date,
      required: [true, "Expected availability date is required"],
    },
    freshnessInfo: {
      type: String,
      trim: true,
      default: "",
      maxlength: [200, "Freshness info cannot exceed 200 characters"],
    },
    availabilityStatus: {
      type: String,
      enum: {
        values: AVAILABILITY_STATUSES,
        message: "Invalid availability status",
      },
      default: "Available",
      index: true,
    },
    viewsCount: {
      type: Number,
      default: 0,
    },
    inquiriesCount: {
      type: Number,
      default: 0,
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

productSchema.index({ category: 1, organicStatus: 1, availabilityStatus: 1, price: 1 });
productSchema.index({ farmerId: 1, createdAt: -1 });

productSchema.pre("save", function syncAvailability(next) {
  if (!this._manualAvailabilityOverride) {
    this.availabilityStatus = computeAvailabilityStatus(this);
  } else if (this.quantity <= 0) {
    this.availabilityStatus = "Out of Stock";
  }
  next();
});

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

module.exports = {
  Product,
  PRODUCT_UNITS,
  QUALITY_GRADES,
  ORGANIC_STATUSES,
  AVAILABILITY_STATUSES,
  computeAvailabilityStatus,
};
