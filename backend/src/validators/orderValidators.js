const { z } = require("zod");
const { PAYMENT_METHODS, ORDER_STATUSES } = require("../models/Order");

const VALID_TRANSITIONS = {
  Pending: ["Confirmed", "Cancelled"],
  Confirmed: ["Processing", "Cancelled"],
  Processing: ["Ready for Dispatch", "Cancelled"],
  "Ready for Dispatch": ["Shipped", "Cancelled"],
  Shipped: ["Delivered"],
  Delivered: [],
  Cancelled: [],
};

const addToCartSchema = z.object({
  productId: z
    .string({ required_error: "Product ID is required" })
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid product ID"),
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1")
    .default(1),
});

const updateCartItemSchema = z.object({
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number" })
    .int("Quantity must be a whole number")
    .min(1, "Quantity must be at least 1"),
});

const createOrderSchema = z.object({
  buyerName: z
    .string({ required_error: "Buyer name is required" })
    .trim()
    .min(2, "Buyer name must be at least 2 characters")
    .max(100),
  mobileNumber: z
    .string({ required_error: "Mobile number is required" })
    .trim()
    .min(7, "Please enter a valid mobile number")
    .max(20),
  completeAddress: z
    .string({ required_error: "Delivery address is required" })
    .trim()
    .min(5, "Delivery address must be at least 5 characters")
    .max(300),
  state: z
    .string({ required_error: "State is required" })
    .trim()
    .min(2, "State is required")
    .max(80),
  district: z
    .string({ required_error: "District is required" })
    .trim()
    .min(2, "District is required")
    .max(80),
  pincode: z
    .string({ required_error: "PIN code is required" })
    .trim()
    .regex(/^\d{6}$/, "PIN code must be a 6-digit number"),
  instructions: z.string().trim().max(300).optional().default(""),
  paymentMethod: z.enum(PAYMENT_METHODS, {
    errorMap: () => ({ message: "Please select a valid payment method" }),
  }),
  idempotencyKey: z.string().trim().max(120).optional(),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, {
    errorMap: () => ({ message: "Invalid order status" }),
  }),
  description: z.string().trim().max(300).optional().default(""),
  carrier: z.string().trim().max(100).optional().default(""),
  trackingNumber: z.string().trim().max(100).optional().default(""),
  estimatedDeliveryDate: z.string().trim().optional().default(""),
  shipmentNotes: z.string().trim().max(300).optional().default(""),
});

module.exports = {
  VALID_TRANSITIONS,
  addToCartSchema,
  updateCartItemSchema,
  createOrderSchema,
  updateOrderStatusSchema,
};
