const mongoose = require("mongoose");

const STAY_TYPES = [
  "Cottage",
  "Farmhouse",
  "Tent",
  "Mud House",
  "Guest Room",
];

const staySchema = new mongoose.Schema(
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
      required: [true, "Registered farm reference is required"],
      index: true,
    },
    stayName: {
      type: String,
      required: [true, "Stay name is required"],
      trim: true,
      minlength: [2, "Stay name must be at least 2 characters"],
      maxlength: [120, "Stay name cannot exceed 120 characters"],
    },
    stayType: {
      type: String,
      enum: {
        values: STAY_TYPES,
        message:
          "Stay type must be Cottage, Farmhouse, Tent, Mud House, or Guest Room",
      },
      required: [true, "Stay type is required"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description must be at least 10 characters"],
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    totalRooms: {
      type: Number,
      required: [true, "Total rooms is required"],
      min: [1, "Total rooms must be at least 1"],
    },
    maxGuests: {
      type: Number,
      required: [true, "Maximum guest capacity is required"],
      min: [1, "Maximum guest capacity must be at least 1"],
    },
    pricePerNight: {
      type: Number,
      required: [true, "Price per night is required"],
      min: [0, "Price per night cannot be negative"],
    },
    amenities: {
      type: [String],
      default: [],
    },
    checkInTime: {
      type: String,
      required: [true, "Check-in time is required"],
      trim: true,
      default: "12:00 PM",
      maxlength: [40, "Check-in time cannot exceed 40 characters"],
    },
    checkOutTime: {
      type: String,
      required: [true, "Check-out time is required"],
      trim: true,
      default: "11:00 AM",
      maxlength: [40, "Check-out time cannot exceed 40 characters"],
    },
    images: {
      type: [String],
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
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

staySchema.index({ farmId: 1, isAvailable: 1, createdAt: -1 });
staySchema.index({ farmerId: 1, createdAt: -1 });

const Stay = mongoose.models.Stay || mongoose.model("Stay", staySchema);

module.exports = {
  Stay,
  STAY_TYPES,
};
