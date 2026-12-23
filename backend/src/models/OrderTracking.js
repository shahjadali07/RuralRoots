const mongoose = require("mongoose");
const { ORDER_STATUSES } = require("./Order");

const orderTrackingSchema = new mongoose.Schema({
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Order",
    required: true,
    index: true,
  },
  farmerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "FarmerProfile",
    default: null,
  },
  status: {
    type: String,
    enum: ORDER_STATUSES,
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
    maxlength: 400,
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

orderTrackingSchema.index({ orderId: 1, updatedAt: 1 });

const OrderTracking =
  mongoose.models.OrderTracking ||
  mongoose.model("OrderTracking", orderTrackingSchema);

module.exports = { OrderTracking };
