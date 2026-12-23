const mongoose = require("mongoose");

const BUSINESS_CATEGORIES = [
  "Agricultural Farm",
  "Dairy Farm",
  "Poultry Farm",
  "Fishery",
  "Sericulture Farm",
  "Artisan & Handicraft Business",
  "Handloom & Artisan Business",
];

const ARTISAN_PRODUCT_CATEGORIES = [
  "Textile & Handloom",
  "Pottery & Terracotta",
  "Woodcraft",
  "Bamboo & Cane Craft",
  "Metal Craft",
  "Jewellery & Accessories",
  "Embroidery & Needlework",
  "Leather Craft",
  "Stone Craft",
  "Painting & Decorative Art",
  "Handmade Furniture",
  "Other Handicrafts",
  // Legacy handloom subcategories retained for backward compatibility
  "Banarasi Saree",
  "Katan Silk Saree",
  "Georgette Saree",
  "Organza Saree",
  "Cotton Handloom",
  "Other Handloom Products",
];

const ARTISAN_VERIFICATION_STATUSES = ["Pending", "Approved", "Rejected"];

const artisanProductSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 1000,
    },
    materials: {
      type: [String],
      default: [],
    },
    manufacturingMethod: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
  },
  { _id: false }
);

const artisanBusinessSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Business owner reference is required"],
      index: true,
    },
    businessCategory: {
      type: String,
      default: "Artisan & Handicraft Business",
      trim: true,
    },
    businessName: {
      type: String,
      required: [true, "Business name is required"],
      trim: true,
      minlength: [2, "Business name must be at least 2 characters"],
      maxlength: [140, "Business name cannot exceed 140 characters"],
    },
    ownerName: {
      type: String,
      required: [true, "Owner / Artisan name is required"],
      trim: true,
      minlength: [2, "Owner / Artisan name must be at least 2 characters"],
      maxlength: [100, "Owner / Artisan name cannot exceed 100 characters"],
    },
    businessPhone: {
      type: String,
      trim: true,
      default: "",
      maxlength: [20, "Business phone cannot exceed 20 characters"],
    },
    businessDescription: {
      type: String,
      required: [true, "Business description is required"],
      trim: true,
      minlength: [10, "Business description must be at least 10 characters"],
      maxlength: [2000, "Business description cannot exceed 2000 characters"],
    },
    establishmentYear: {
      type: Number,
      required: [true, "Establishment year is required"],
      min: [1800, "Establishment year must be 1800 or later"],
      max: [
        new Date().getFullYear() + 1,
        "Establishment year cannot be in the distant future",
      ],
    },
    location: {
      state: {
        type: String,
        required: [true, "State is required"],
        trim: true,
      },
      district: {
        type: String,
        required: [true, "District is required"],
        trim: true,
      },
      villageOrCity: {
        type: String,
        required: [true, "Village / City is required"],
        trim: true,
      },
      address: {
        type: String,
        required: [true, "Complete address is required"],
        trim: true,
        maxlength: [300, "Address cannot exceed 300 characters"],
      },
      pincode: {
        type: String,
        required: [true, "PIN code is required"],
        trim: true,
        match: [/^\d{6}$/, "PIN code must be a 6-digit number"],
      },
    },
    productCategories: {
      type: [String],
      required: [true, "Select at least one product category"],
      validate: {
        validator(arr) {
          return (
            Array.isArray(arr) &&
            arr.length > 0 &&
            arr.every((c) => typeof c === "string" && c.trim().length > 0)
          );
        },
        message: "Select at least one valid product category",
      },
    },
    products: {
      type: [artisanProductSchema],
      default: [],
    },
    materialsUsed: {
      type: [String],
      required: [true, "List at least one material used"],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: "Add at least one material used",
      },
    },
    monthlyCapacity: {
      type: Number,
      required: [true, "Production capacity is required"],
      min: [1, "Production capacity must be at least 1"],
    },
    productionUnit: {
      type: String,
      trim: true,
      default: "Pieces",
      maxlength: [40, "Production unit cannot exceed 40 characters"],
    },
    minPrice: {
      type: Number,
      required: [true, "Minimum product price is required"],
      min: [0, "Minimum product price cannot be negative"],
    },
    maxPrice: {
      type: Number,
      required: [true, "Maximum product price is required"],
      min: [0, "Maximum product price cannot be negative"],
    },
    customOrdersAvailable: {
      type: Boolean,
      default: true,
    },
    workshopName: {
      type: String,
      trim: true,
      default: "",
      maxlength: [140, "Workshop name cannot exceed 140 characters"],
    },
    workshopSize: {
      type: String,
      trim: true,
      default: "",
      maxlength: [80, "Workshop size cannot exceed 80 characters"],
    },
    numberOfArtisans: {
      type: Number,
      required: [true, "Number of artisans is required"],
      min: [1, "Number of artisans must be at least 1"],
    },
    traditionalHandloomAvailable: {
      type: Boolean,
      default: true,
    },
    traditionalToolsUsed: {
      type: [String],
      default: [],
    },
    workshopDescription: {
      type: String,
      required: [true, "Workshop description is required"],
      trim: true,
      minlength: [10, "Workshop description must be at least 10 characters"],
      maxlength: [2000, "Workshop description cannot exceed 2000 characters"],
    },
    manufacturingProcess: {
      type: String,
      required: [true, "Manufacturing process is required"],
      trim: true,
      minlength: [10, "Manufacturing process must be at least 10 characters"],
      maxlength: [2000, "Manufacturing process cannot exceed 2000 characters"],
    },
    yearsOfExperience: {
      type: Number,
      required: [true, "Years of experience is required"],
      min: [0, "Years of experience cannot be negative"],
    },
    businessLogo: {
      type: String,
      default: "",
    },
    workshopImages: {
      type: [String],
      default: [],
    },
    productImages: {
      type: [String],
      default: [],
    },
    processImages: {
      type: [String],
      default: [],
    },
    businessDocuments: {
      type: [String],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: {
        values: ARTISAN_VERIFICATION_STATUSES,
        message: "Invalid verification status",
      },
      default: "Pending",
      index: true,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Rejection reason cannot exceed 500 characters"],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: {
      type: Date,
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

artisanBusinessSchema.index({ ownerId: 1, createdAt: -1 });
artisanBusinessSchema.index({ verificationStatus: 1, createdAt: -1 });
artisanBusinessSchema.index({
  "location.state": 1,
  "location.district": 1,
  verificationStatus: 1,
});

const ArtisanBusiness =
  mongoose.models.ArtisanBusiness ||
  mongoose.model("ArtisanBusiness", artisanBusinessSchema);

module.exports = {
  ArtisanBusiness,
  BUSINESS_CATEGORIES,
  ARTISAN_PRODUCT_CATEGORIES,
  ARTISAN_VERIFICATION_STATUSES,
};
