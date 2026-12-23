const crypto = require("crypto");
const mongoose = require("mongoose");
const { Cart } = require("../models/Cart");
const { Order } = require("../models/Order");
const { OrderTracking } = require("../models/OrderTracking");
const { Product } = require("../models/Product");
const { FarmerProfile } = require("../models/FarmerProfile");
const { computeDeliveryFee } = require("./cartController");
const asyncHandler = require("../utils/asyncHandler");

function generateOrderId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `RR-${y}${m}${d}-${rand}`;
}

function buildOrderLookupQuery(orderIdParam) {
  if (mongoose.Types.ObjectId.isValid(orderIdParam)) {
    return { $or: [{ _id: orderIdParam }, { orderId: orderIdParam }] };
  }
  return { orderId: orderIdParam };
}

function isReplicaSetUnsupportedError(err) {
  const msg = String(err?.message || "");
  return (
    msg.includes("Transaction numbers are only allowed on a replica set") ||
    msg.includes("replica set") ||
    err?.code === 20
  );
}

// POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const data = req.validatedBody;
  const buyerId = req.user._id;

  // Idempotency check to prevent duplicate submissions
  if (data.idempotencyKey) {
    const existing = await Order.findOne({
      buyerId,
      idempotencyKey: data.idempotencyKey,
    })
      .populate("farmerFulfillments.farmerId", "fullName village district state")
      .populate("farmerFulfillments.farmId", "farmName location");
    if (existing) {
      return res.status(200).json({
        success: true,
        message: "Order already placed.",
        order: existing,
      });
    }
  }

  const cart = await Cart.findOne({ buyerId });
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Your shopping cart is empty.",
    });
  }

  const executeOrderCreation = async (session = null) => {
    const decremented = [];

    try {
      const orderItems = [];
      const fulfillmentMap = new Map();

      for (const cartItem of cart.items) {
        const product = await Product.findById(cartItem.productId).session(
          session
        );
        if (!product) {
          const err = new Error("One or more products in your cart no longer exist.");
          err.statusCode = 400;
          throw err;
        }

        if (product.availabilityStatus === "Out of Stock" || product.quantity <= 0) {
          const err = new Error(`"${product.productName}" is currently out of stock.`);
          err.statusCode = 400;
          throw err;
        }

        if (cartItem.quantity < (product.minimumOrderQuantity || 1)) {
          const err = new Error(
            `"${product.productName}" requires a minimum order of ${product.minimumOrderQuantity} ${product.unit}.`
          );
          err.statusCode = 400;
          throw err;
        }

        // Atomic stock decrement preventing negative quantities
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            quantity: { $gte: cartItem.quantity },
            availabilityStatus: { $ne: "Out of Stock" },
          },
          { $inc: { quantity: -cartItem.quantity } },
          { new: true, session }
        );

        if (!updatedProduct) {
          const err = new Error(
            `Insufficient stock for "${product.productName}". Available: ${product.quantity} ${product.unit}.`
          );
          err.statusCode = 400;
          throw err;
        }

        // Recompute availabilityStatus via pre-save hook
        await updatedProduct.save({ session });
        decremented.push({ productId: product._id, qty: cartItem.quantity });

        const unitPrice = product.price;
        const itemSubtotal = Number((unitPrice * cartItem.quantity).toFixed(2));

        const snapshot = {
          productId: product._id,
          farmerId: product.farmerId,
          farmId: product.farmId,
          productName: product.productName,
          unit: product.unit,
          image: product.images?.[0] || "",
          quantity: cartItem.quantity,
          unitPrice,
          subtotal: itemSubtotal,
        };
        orderItems.push(snapshot);

        const fKey = product.farmerId.toString();
        if (!fulfillmentMap.has(fKey)) {
          fulfillmentMap.set(fKey, {
            farmerId: product.farmerId,
            farmId: product.farmId,
            items: [],
            subtotal: 0,
            status: "Pending",
          });
        }
        const fGroup = fulfillmentMap.get(fKey);
        fGroup.items.push(snapshot);
        fGroup.subtotal = Number((fGroup.subtotal + itemSubtotal).toFixed(2));
      }

      const subtotal = Number(
        orderItems.reduce((sum, i) => sum + i.subtotal, 0).toFixed(2)
      );
      const deliveryFee = computeDeliveryFee(subtotal);
      const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

      const orderDoc = new Order({
        orderId: generateOrderId(),
        ...(data.idempotencyKey ? { idempotencyKey: data.idempotencyKey } : {}),
        buyerId,
        items: orderItems,
        farmerFulfillments: Array.from(fulfillmentMap.values()),
        deliveryAddress: {
          buyerName: data.buyerName,
          mobileNumber: data.mobileNumber,
          completeAddress: data.completeAddress,
          state: data.state,
          district: data.district,
          pincode: data.pincode,
          instructions: data.instructions || "",
        },
        paymentMethod: data.paymentMethod,
        paymentStatus: "Pending",
        orderStatus: "Pending",
        subtotal,
        deliveryFee,
        totalAmount,
      });

      await orderDoc.save({ session });

      await OrderTracking.create(
        [
          {
            orderId: orderDoc._id,
            status: "Pending",
            description:
              "Order placed successfully and awaiting farmer confirmation.",
            updatedBy: buyerId,
          },
        ],
        { session }
      );

      cart.items = [];
      await cart.save({ session });

      return orderDoc;
    } catch (err) {
      // Compensate if running without replica-set transaction
      if (!session && decremented.length > 0) {
        for (const d of decremented) {
          const restored = await Product.findOneAndUpdate(
            { _id: d.productId },
            { $inc: { quantity: d.qty } },
            { new: true }
          );
          if (restored) await restored.save();
        }
      }
      throw err;
    }
  };

  let createdOrder;
  const session = await mongoose.startSession();
  try {
    try {
      await session.withTransaction(async () => {
        createdOrder = await executeOrderCreation(session);
      });
    } catch (err) {
      if (isReplicaSetUnsupportedError(err)) {
        createdOrder = await executeOrderCreation(null);
      } else {
        throw err;
      }
    }
  } finally {
    await session.endSession();
  }

  const populated = await Order.findById(createdOrder._id)
    .populate("farmerFulfillments.farmerId", "fullName village district state")
    .populate("farmerFulfillments.farmId", "farmName location");

  res.status(201).json({
    success: true,
    message: `Order ${createdOrder.orderId} placed successfully!`,
    order: populated,
  });
});

// GET /api/orders
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ buyerId: req.user._id })
    .populate("farmerFulfillments.farmerId", "fullName village district state")
    .populate("farmerFulfillments.farmId", "farmName location")
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    orders,
  });
});

// GET /api/orders/:orderId
const getOrderById = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.orderId);
  const order = await Order.findOne(query)
    .populate("farmerFulfillments.farmerId", "fullName mobileNumber village district state")
    .populate("farmerFulfillments.farmId", "farmName location")
    .lean();

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found.",
    });
  }

  if (
    req.user.role !== "admin" &&
    order.buyerId.toString() !== req.user._id.toString()
  ) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view this order.",
    });
  }

  const tracking = await OrderTracking.find({ orderId: order._id })
    .sort({ updatedAt: 1 })
    .lean();

  res.status(200).json({
    success: true,
    order,
    tracking,
  });
});

// PATCH /api/orders/:orderId/cancel
const cancelOrder = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.orderId);
  const order = await Order.findOne(query);

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found.",
    });
  }

  if (order.buyerId.toString() !== req.user._id.toString()) {
    return res.status(403).json({
      success: false,
      message: "You can only cancel your own orders.",
    });
  }

  if (!["Pending", "Confirmed"].includes(order.orderStatus)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel order when status is "${order.orderStatus}".`,
    });
  }

  // Restore inventory for non-cancelled fulfillments
  for (const fulfillment of order.farmerFulfillments) {
    if (fulfillment.status !== "Cancelled") {
      for (const item of fulfillment.items) {
        const product = await Product.findOneAndUpdate(
          { _id: item.productId },
          { $inc: { quantity: item.quantity } },
          { new: true }
        );
        if (product) await product.save();
      }
      fulfillment.status = "Cancelled";
      fulfillment.updatedAt = new Date();
    }
  }

  order.orderStatus = "Cancelled";
  if (order.paymentStatus === "Paid") {
    order.paymentStatus = "Refunded";
  }
  await order.save();

  await OrderTracking.create({
    orderId: order._id,
    status: "Cancelled",
    description: "Order cancelled by buyer. Inventory restored.",
    updatedBy: req.user._id,
  });

  res.status(200).json({
    success: true,
    message: "Order cancelled successfully.",
    order,
  });
});

// GET /api/orders/:orderId/tracking
const getOrderTracking = asyncHandler(async (req, res) => {
  const query = buildOrderLookupQuery(req.params.orderId);
  const order = await Order.findOne(query)
    .populate("farmerFulfillments.farmerId", "fullName mobileNumber village district state")
    .populate("farmerFulfillments.farmId", "farmName location")
    .lean();

  if (!order) {
    return res.status(404).json({
      success: false,
      message: "Order not found.",
    });
  }

  let authorized =
    req.user.role === "admin" ||
    order.buyerId.toString() === req.user._id.toString();

  if (!authorized && req.user.role === "farmer") {
    const farmerProfile = await FarmerProfile.findOne({
      userId: req.user._id,
    }).lean();
    if (
      farmerProfile &&
      order.farmerFulfillments.some(
        (f) => f.farmerId?._id?.toString() === farmerProfile._id.toString()
      )
    ) {
      authorized = true;
    }
  }

  if (!authorized) {
    return res.status(403).json({
      success: false,
      message: "You are not authorized to view tracking for this order.",
    });
  }

  const timeline = await OrderTracking.find({ orderId: order._id })
    .sort({ updatedAt: 1 })
    .lean();

  res.status(200).json({
    success: true,
    tracking: {
      orderId: order.orderId,
      _id: order._id,
      placedAt: order.createdAt,
      currentStatus: order.orderStatus,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      totalAmount: order.totalAmount,
      deliveryAddress: order.deliveryAddress,
      farmerFulfillments: order.farmerFulfillments,
      timeline,
    },
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getOrderTracking,
  buildOrderLookupQuery,
};
