const mongoose = require("mongoose");

const PAYMENT_METHODS = ["UPI", "DEBIT_CARD", "CREDIT_CARD", "NET_BANKING"];
const PAYMENT_STATUSES = [
  "PENDING",
  "SUCCESS",
  "FAILED",
  "CANCELLED",
  "REFUNDED",
];

const paymentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
      index: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "FarmerProfile",
      required: true,
      index: true,
    },
    farmId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Farm",
      required: true,
    },
    paymentReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    receiptNumber: {
      type: String,
      trim: true,
      default: "",
    },
    amount: {
      type: Number,
      required: true,
      min: [0, "Payment amount cannot be negative"],
    },
    currency: {
      type: String,
      default: "INR",
      uppercase: true,
      trim: true,
    },
    paymentMethod: {
      type: String,
      enum: PAYMENT_METHODS,
      required: true,
    },
    status: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: "PENDING",
      index: true,
    },
    transactionType: {
      type: String,
      enum: ["DEMO_PAYMENT", "DEMO_REFUND"],
      default: "DEMO_PAYMENT",
    },
    isDemo: {
      type: Boolean,
      default: true,
    },
    failureReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
    refundReference: {
      type: String,
      trim: true,
      default: "",
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    refundPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    refundStatus: {
      type: String,
      enum: ["NONE", "FULL_SIMULATED", "PARTIAL_SIMULATED", "ZERO_POLICY"],
      default: "NONE",
    },
    refundRequestStatus: {
      type: String,
      enum: ["NONE", "REQUESTED", "APPROVED", "REJECTED"],
      default: "NONE",
      index: true,
    },
    refundRequestReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
    },
    refundDecisionReason: {
      type: String,
      trim: true,
      default: "",
      maxlength: 300,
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

paymentSchema.index({ userId: 1, createdAt: -1 });
paymentSchema.index({ farmerId: 1, status: 1, createdAt: -1 });
paymentSchema.index({ bookingId: 1, status: 1 });

const Payment =
  mongoose.models.Payment || mongoose.model("Payment", paymentSchema);

module.exports = { Payment, PAYMENT_METHODS, PAYMENT_STATUSES };
