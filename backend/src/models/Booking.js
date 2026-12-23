const mongoose = require("mongoose");

const BOOKING_STATUSES = [
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
  "PENDING_PAYMENT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "UNDER_REVIEW",
  "CANCELLED",
  "EXPIRED",
];

const LIFECYCLE_STATUSES = [
  "PENDING_PAYMENT",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLATION_REQUESTED",
  "UNDER_REVIEW",
  "CANCELLED",
  "EXPIRED",
];

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Customer reference is required"],
      index: true,
    },
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FarmerProfile",
      required: [true, "Farmer reference is required"],
      index: true,
    },
    farm: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: [true, "Farm reference is required"],
      index: true,
    },
    availability: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Availability",
      required: [true, "Availability reference is required"],
      index: true,
    },
    bookingDate: {
      type: String,
      required: [true, "Booking date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"],
      index: true,
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      trim: true,
    },
    visitors: {
      type: Number,
      required: [true, "Visitor count is required"],
      min: [1, "At least 1 visitor is required"],
    },
    adults: {
      type: Number,
      min: 1,
      default: 1,
    },
    children: {
      type: Number,
      min: 0,
      default: 0,
    },
    rooms: {
      type: Number,
      min: 1,
      default: 1,
    },
    checkOutDate: {
      type: String,
      trim: true,
      default: "",
    },
    selectedActivities: {
      type: [String],
      default: [],
    },
    specialRequests: {
      type: String,
      trim: true,
      default: "",
      maxlength: 400,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      default: undefined,
      sparse: true,
      unique: true,
    },
    pricePerVisitor: {
      type: Number,
      required: true,
      min: 0,
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "pending",
      index: true,
    },
    lifecycleStatus: {
      type: String,
      enum: LIFECYCLE_STATUSES,
      default: "PENDING_PAYMENT",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "failed", "refunded", "partially_refunded"],
      default: "unpaid",
      index: true,
    },
    cancellationRequest: {
      requestedByRole: {
        type: String,
        enum: ["tourist", "farmer", null],
        default: null,
      },
      requestedByUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      reason: { type: String, trim: true, default: "", maxlength: 200 },
      comments: { type: String, trim: true, default: "", maxlength: 500 },
      requestedAt: { type: Date, default: null },
      status: {
        type: String,
        enum: ["NONE", "PENDING", "UNDER_REVIEW", "APPROVED", "REJECTED"],
        default: "NONE",
      },
      estimatedRefundPercentage: { type: Number, default: 0, min: 0, max: 100 },
      estimatedRefundAmount: { type: Number, default: 0, min: 0 },
      adminId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      adminDecisionReason: { type: String, trim: true, default: "", maxlength: 400 },
      decidedAt: { type: Date, default: null },
    },
    modificationRequest: {
      status: {
        type: String,
        enum: ["NONE", "PENDING", "APPROVED", "REJECTED"],
        default: "NONE",
      },
      requestedCheckInDate: { type: String, trim: true, default: "" },
      requestedCheckOutDate: { type: String, trim: true, default: "" },
      requestedVisitors: { type: Number, default: null },
      priceDifference: { type: Number, default: 0 },
      newTotalAmount: { type: Number, default: 0 },
      reason: { type: String, trim: true, default: "", maxlength: 300 },
      requestedAt: { type: Date, default: null },
      decidedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null,
      },
      decisionReason: { type: String, trim: true, default: "", maxlength: 300 },
      decidedAt: { type: Date, default: null },
    },
    auditTrail: {
      type: [
        {
          action: { type: String, required: true },
          actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
          actorRole: { type: String, default: "system" },
          fromStatus: { type: String, default: "" },
          toStatus: { type: String, default: "" },
          note: { type: String, default: "" },
          createdAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    notes: {
      type: String,
      trim: true,
      default: "",
      maxlength: 400,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ farmer: 1, createdAt: -1 });

bookingSchema.pre("save", function syncLifecycle(next) {
  const map = {
    pending: "PENDING_PAYMENT",
    PENDING_PAYMENT: "PENDING_PAYMENT",
    confirmed: "CONFIRMED",
    CONFIRMED: "CONFIRMED",
    completed: "COMPLETED",
    COMPLETED: "COMPLETED",
    cancelled: "CANCELLED",
    rejected: "CANCELLED",
    CANCELLED: "CANCELLED",
    CANCELLATION_REQUESTED: "CANCELLATION_REQUESTED",
    UNDER_REVIEW: "UNDER_REVIEW",
    EXPIRED: "EXPIRED",
  };
  this.lifecycleStatus = map[this.status] || "PENDING_PAYMENT";
  next();
});

const Booking =
  mongoose.models.Booking || mongoose.model("Booking", bookingSchema);

module.exports = { Booking, BOOKING_STATUSES, LIFECYCLE_STATUSES };
