const mongoose = require("mongoose");

const timeSlotSchema = new mongoose.Schema(
  {
    slotLabel: {
      type: String,
      required: [true, "Time slot label is required"],
      trim: true,
    },
    startTime: {
      type: String,
      trim: true,
      default: "",
    },
    endTime: {
      type: String,
      trim: true,
      default: "",
    },
    maxCapacity: {
      type: Number,
      required: [true, "Slot capacity is required"],
      min: [1, "Slot capacity must be at least 1"],
    },
    bookedVisitors: {
      type: Number,
      default: 0,
      min: [0, "Booked visitors cannot be negative"],
    },
    isSlotAvailable: {
      type: Boolean,
      default: true,
    },
  },
  { _id: true }
);

const availabilitySchema = new mongoose.Schema(
  {
    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: [true, "Farm reference is required"],
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FarmerProfile",
      required: [true, "Farmer reference is required"],
      index: true,
    },
    date: {
      type: String,
      required: [true, "Date (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
    timeSlots: {
      type: [timeSlotSchema],
      default: [],
    },
    maximumCapacity: {
      type: Number,
      required: [true, "Maximum capacity is required"],
      min: [1, "Maximum capacity must be at least 1"],
    },
    bookedVisitors: {
      type: Number,
      default: 0,
      min: [0, "Booked visitors cannot be negative"],
    },
    pricePerVisitor: {
      type: Number,
      required: [true, "Price per visitor is required"],
      min: [0, "Price per visitor cannot be negative"],
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    blockReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 200,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

availabilitySchema.index({ farm: 1, date: 1 }, { unique: true });

const Availability =
  mongoose.models.Availability ||
  mongoose.model("Availability", availabilitySchema);

module.exports = { Availability };
