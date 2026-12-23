const { Order } = require("../models/Order");
const { OrderTracking } = require("../models/OrderTracking");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Product } = require("../models/Product");
const { VALID_TRANSITIONS } = require("../validators/orderValidators");
const { buildOrderLookupQuery } = require("./orderController");
const asyncHandler = require("../utils/asyncHandler");

const STATUS_RANK = {
  Pending: 0,
  Confirmed: 1,
  Processing: 2,
  "Ready for Dispatch": 3,
  Shipped: 4,
  Delivered: 5,
};

function deriveParentOrderStatus(fulfillments) {
  const active = fulfillments.filter((f) => f.status !== "Cancelled");
  if (active.length === 0) return "Cancelled";
  let minStatus = active[0].status;
  for (const f of active) {
    if ((STATUS_RANK[f.status] ?? 0) < (STATUS_RANK[minStatus] ?? 0)) {
      minStatus = f.status;
    }
  }
  return minStatus;
}

async function getAuthenticatedFarmerProfile(userId) {
  return FarmerProfile.findOne({ userId });
}

// GET /api/farmer/orders
const getFarmerOrders = asyncHandler(async (req, res) => {
  const farmerProfile = await getAuthenticatedFarmerProfile(req.user._id);
  if (!farmerProfile) {
    return res.status(200).json({
      success: true,
      orders: [],
      stats: {
        totalOrders: 0,
        pendingOrders: 0,
        completedOrders: 0,
        cancelledOrders: 0,
        totalSales: 0,
      },
    });
  }

  const orders = await Order.find({
    "farmerFulfillments.farmerId": farmerProfile._id,
  })
    .populate("buyerId", "name email phone")
    .populate("farmerFulfillments.farmId", "farmName location")
    .sort({ createdAt: -1 })
    .lean();

  let totalSales = 0;
  let pendingOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;

  const farmerOrders = orders.map((order) => {
    const fulfillment = order.farmerFulfillments.find(
      (f) => f.farmerId.toString() === farmerProfile._id.toString()
    );

    if (fulfillment) {
      if (fulfillment.status === "Pending") pendingOrders += 1;
      else if (fulfillment.status === "Delivered") completedOrders += 1;
      else if (fulfillment.status === "Cancelled") cancelledOrders += 1;

      if (fulfillment.status !== "Cancelled") {
        totalSales += fulfillment.subtotal || 0;
      }
    }

    return {
      _id: order._id,
      orderId: order.orderId,
      createdAt: order.createdAt,
      buyer: order.buyerId || null,
      deliveryAddress: order.deliveryAddress,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      parentOrderStatus: order.orderStatus,
      fulfillment,
    };
  });

  res.status(200).json({
    success: true,
    orders: farmerOrders,
    stats: {
      totalOrders: farmerOrders.length,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalSales: Number(totalSales.toFixed(2)),
    },
  });
});

// GET /api/farmer/orders/:orderId
const getFarmerOrderById = asyncHandler(async (req, res) => {
  const farmerProfile = await getAuthenticatedFarmerProfile(req.user._id);
  if (!farmerProfile) {
    return res.status(404).json({
      success: false,
      message: "Farmer profile not found.",
    });
  }

  const query = buildOrderLookupQuery(req.params.orderId);
  const order = await Order.findOne(query)
    .populate("buyerId", "name email phone")
    .populate("farmerFulfillments.farmId", "farmName location")
    .lean();

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found.",
    });
  }

  const fulfillment = order.farmerFulfillments.find(
    (f) => f.farmerId.toString() === farmerProfile._id.toString()
  );

  if (!fulfillment) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to access this order.",
    });
  }

  const tracking = await OrderTracking.find({ orderId: order._id })
    .sort({ updatedAt: 1 })
    .lean();

  res.status(200).json({
    success: true,
    order: {
      _id: order._id,
      orderId: order.orderId,
      createdAt: order.createdAt,
      buyer: order.buyerId || null,
      deliveryAddress: order.deliveryAddress,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      parentOrderStatus: order.orderStatus,
      fulfillment,
    },
    tracking,
  });
});

// PATCH /api/farmer/orders/:orderId/status
const updateFarmerOrderStatus = asyncHandler(async (req, res) => {
  const farmerProfile = await getAuthenticatedFarmerProfile(req.user._id);
  if (!farmerProfile) {
    return res.status(404).json({
      success: false,
      message: "Farmer profile not found.",
    });
  }

  const query = buildOrderLookupQuery(req.params.orderId);
  const order = await Order.findOne(query);

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found.",
    });
  }

  const fulfillment = order.farmerFulfillments.find(
    (f) => f.farmerId.toString() === farmerProfile._id.toString()
  );

  if (!fulfillment) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to update this order.",
    });
  }

  const {
    status,
    description,
    carrier,
    trackingNumber,
    estimatedDeliveryDate,
    shipmentNotes,
  } = req.validatedBody;

  const allowedNext = VALID_TRANSITIONS[fulfillment.status] || [];
  if (status !== fulfillment.status && !allowedNext.includes(status)) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition from "${fulfillment.status}" to "${status}".`,
    });
  }

  // If cancelling this farmer's fulfillment, restore stock for its items
  if (status === "Cancelled" && fulfillment.status !== "Cancelled") {
    for (const item of fulfillment.items) {
      const product = await Product.findOneAndUpdate(
        { _id: item.productId },
        { $inc: { quantity: item.quantity } },
        { new: true }
      );
      if (product) await product.save();
    }
  }

  fulfillment.status = status;
  if (carrier) fulfillment.shipmentDetails.carrier = carrier;
  if (trackingNumber) fulfillment.shipmentDetails.trackingNumber = trackingNumber;
  if (estimatedDeliveryDate) {
    const parsedDate = new Date(estimatedDeliveryDate);
    if (!Number.isNaN(parsedDate.getTime())) {
      fulfillment.shipmentDetails.estimatedDeliveryDate = parsedDate;
    }
  }
  if (shipmentNotes) fulfillment.shipmentDetails.notes = shipmentNotes;
  fulfillment.updatedAt = new Date();

  const nextParentStatus = deriveParentOrderStatus(order.farmerFulfillments);
  order.orderStatus = nextParentStatus;

  if (nextParentStatus === "Delivered" && order.paymentStatus === "Pending") {
    order.paymentStatus = "Paid";
  } else if (
    nextParentStatus === "Cancelled" &&
    order.paymentStatus === "Paid"
  ) {
    order.paymentStatus = "Refunded";
  }

  await order.save();

  await OrderTracking.create({
    orderId: order._id,
    farmerId: farmerProfile._id,
    status,
    description:
      description ||
      `Farmer (${farmerProfile.fullName}) updated order status to ${status}.`,
    updatedBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: `Order status updated to ${status}.`,
    order: {
      _id: order._id,
      orderId: order.orderId,
      parentOrderStatus: order.orderStatus,
      paymentStatus: order.paymentStatus,
      fulfillment,
    },
  });
});

module.exports = {
  getFarmerOrders,
  getFarmerOrderById,
  updateFarmerOrderStatus,
};
