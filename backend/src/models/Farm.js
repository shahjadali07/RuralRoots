const mongoose = require("mongoose");

const LAND_AREA_UNITS = ["Acre", "Hectare", "Bigha"];
const FARMING_TYPES = ["Organic", "Conventional"];
const FARM_VERIFICATION_STATUSES = [
  "Pending",
  "Under Review",
  "Approved",
  "Rejected",
  "Inactive",
];

const farmSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FarmerProfile",
      required: [true, "Farmer profile reference is required"],
      index: true,
    },
    farmName: {
      type: String,
      required: [true, "Farm name is required"],
      trim: true,
      minlength: [2, "Farm name must be at least 2 characters"],
      maxlength: [120, "Farm name cannot exceed 120 characters"],
    },
    businessCategory: {
      type: String,
      enum: [
        "Agricultural Farm",
        "Dairy Farm",
        "Poultry Farm",
        "Fishery",
        "Sericulture Farm",
      ],
      default: "Agricultural Farm",
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: [1500, "Description cannot exceed 1500 characters"],
    },
    landArea: {
      type: Number,
      required: [true, "Total land area is required"],
      min: [0.01, "Land area must be greater than 0"],
    },
    landAreaUnit: {
      type: String,
      enum: {
        values: LAND_AREA_UNITS,
        message: "Land area unit must be Acre, Hectare, or Bigha",
      },
      required: [true, "Land area unit is required"],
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
      village: {
        type: String,
        required: [true, "Village is required"],
        trim: true,
      },
      address: {
        type: String,
        required: [true, "Complete farm address is required"],
        trim: true,
        maxlength: [300, "Farm address cannot exceed 300 characters"],
      },
      coordinates: {
        type: {
          type: String,
          enum: ["Point"],
          default: "Point",
        },
        // GeoJSON [longitude, latitude]
        coordinates: {
          type: [Number],
          validate: {
            validator(v) {
              if (!v || v.length === 0) return true;
              return (
                v.length === 2 &&
                v[0] >= -180 &&
                v[0] <= 180 &&
                v[1] >= -90 &&
                v[1] <= 90
              );
            },
            message: "Coordinates must be valid [longitude, latitude]",
          },
        },
      },
    },
    soilType: {
      type: String,
      required: [true, "Soil type is required"],
      trim: true,
      maxlength: [80, "Soil type cannot exceed 80 characters"],
    },
    farmingType: {
      type: String,
      enum: {
        values: FARMING_TYPES,
        message: "Farming type must be Organic or Conventional",
      },
      default: "Organic",
      index: true,
    },
    irrigationType: {
      type: String,
      required: [true, "Irrigation type is required"],
      trim: true,
      maxlength: [80, "Irrigation type cannot exceed 80 characters"],
    },
    waterSources: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: "At least one available water source is required",
      },
    },
    cultivatedCrops: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length > 0;
        },
        message: "At least one cultivated crop is required",
      },
    },
    farmImages: {
      type: [String],
      default: [],
    },
    farmingPractices: {
      organicPractices: { type: String, trim: true, default: "" },
      fertilizerUsage: { type: String, trim: true, default: "" },
      harvestingMethods: { type: String, trim: true, default: "" },
      certifications: { type: String, trim: true, default: "" },
      sustainabilityPractices: { type: String, trim: true, default: "" },
    },
    verificationStatus: {
      type: String,
      enum: {
        values: FARM_VERIFICATION_STATUSES,
        message: "Invalid farm verification status",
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
    modificationNote: {
      type: String,
      trim: true,
      default: "",
      maxlength: [500, "Modification note cannot exceed 500 characters"],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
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

farmSchema.index({ farmerId: 1, verificationStatus: 1, createdAt: -1 });
farmSchema.index({ "location.state": 1, "location.district": 1 });
farmSchema.index({ "location.coordinates": "2dsphere" }, { sparse: true });

const REGION_DEFAULT_COORDS = [
  { match: "varanasi", coords: [82.9739, 25.3176] },
  { match: "banaras", coords: [82.9739, 25.3176] },
  { match: "bhadohi", coords: [82.5705, 25.3921] },
  { match: "kodagu", coords: [75.7382, 12.4244] },
  { match: "coorg", coords: [75.7382, 12.4244] },
  { match: "wayanad", coords: [76.132, 11.6854] },
  { match: "kullu", coords: [77.1095, 31.9579] },
  { match: "himachal", coords: [77.1734, 31.1048] },
  { match: "ratnagiri", coords: [73.312, 16.9902] },
  { match: "konkan", coords: [73.312, 16.9902] },
  { match: "nilgiri", coords: [76.7959, 11.353] },
  { match: "coonoor", coords: [76.7959, 11.353] },
  { match: "udaipur", coords: [73.7125, 24.5854] },
  { match: "bundi", coords: [75.637, 25.4305] },
  { match: "rajasthan", coords: [73.7125, 24.5854] },
  { match: "birbhum", coords: [87.6855, 23.6777] },
  { match: "alappuzha", coords: [76.3388, 9.4981] },
  { match: "kerala", coords: [76.2711, 10.8505] },
  { match: "karnataka", coords: [75.7139, 15.3173] },
  { match: "maharashtra", coords: [75.7139, 19.7515] },
  { match: "uttar pradesh", coords: [80.9462, 26.8467] },
];

farmSchema.pre("save", function ensureGeoCoordinates(next) {
  if (
    !this.location?.coordinates?.coordinates ||
    this.location.coordinates.coordinates.length !== 2
  ) {
    const locBlob =
      `${this.location?.village || ""} ${this.location?.district || ""} ${this.location?.state || ""}`.toLowerCase();
    const matched = REGION_DEFAULT_COORDS.find((r) =>
      locBlob.includes(r.match)
    );
    const coords = matched ? matched.coords : [78.9629, 20.5937];
    this.location.coordinates = {
      type: "Point",
      coordinates: coords,
    };
  }
  next();
});

const Farm = mongoose.models.Farm || mongoose.model("Farm", farmSchema);

module.exports = {
  Farm,
  LAND_AREA_UNITS,
  FARMING_TYPES,
  FARM_VERIFICATION_STATUSES,
};
