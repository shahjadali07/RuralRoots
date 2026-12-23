const { z } = require("zod");
const { BOOKING_STATUSES } = require("../models/Booking");

const timeSlotInputSchema = z.object({
  slotLabel: z
    .string({ required_error: "Time slot label is required" })
    .trim()
    .min(2, "Time slot label is required")
    .max(80),
  startTime: z.string().trim().max(20).optional().default(""),
  endTime: z.string().trim().max(20).optional().default(""),
  maxCapacity: z.coerce
    .number({ invalid_type_error: "Max capacity must be a number" })
    .int("Capacity must be a whole number")
    .min(1, "Capacity must be at least 1"),
  isSlotAvailable: z.boolean().optional().default(true),
});

const upsertAvailabilitySchema = z.object({
  farmId: z
    .string({ required_error: "Farm ID is required" })
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid farm ID"),
  date: z
    .string({ required_error: "Date is required" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  timeSlots: z
    .array(timeSlotInputSchema)
    .min(1, "At least one time slot is required"),
  pricePerVisitor: z.coerce
    .number({ invalid_type_error: "Price per visitor must be a number" })
    .min(0, "Price cannot be negative"),
  isAvailable: z.boolean().optional().default(true),
  blockReason: z.string().trim().max(200).optional().default(""),
  isRecurring: z.boolean().optional().default(false),
  recurringDays: z.coerce.number().int().min(0).max(30).optional().default(0),
});

const updateAvailabilitySchema = z.object({
  timeSlots: z.array(timeSlotInputSchema).min(1).optional(),
  pricePerVisitor: z.coerce.number().min(0).optional(),
  isAvailable: z.boolean().optional(),
  blockReason: z.string().trim().max(200).optional(),
});

const createBookingSchema = z.object({
  farmId: z
    .string({ required_error: "Farm ID is required" })
    .regex(/^[0-9a-fA-F]{24}$/, "Invalid farm ID"),
  bookingDate: z
    .string({ required_error: "Booking date is required" })
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Booking date must be YYYY-MM-DD"),
  timeSlot: z
    .string({ required_error: "Time slot is required" })
    .trim()
    .min(2, "Please select a time slot"),
  visitors: z.coerce
    .number({ invalid_type_error: "Visitors must be a number" })
    .int("Visitors must be a whole number")
    .min(1, "At least 1 visitor is required"),
  notes: z.string().trim().max(400).optional().default(""),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(BOOKING_STATUSES, {
    errorMap: () => ({ message: "Invalid booking status" }),
  }),
  rejectionReason: z.string().trim().max(300).optional().default(""),
});

const cancelBookingSchema = z.object({
  cancellationReason: z.string().trim().max(300).optional().default(""),
});

module.exports = {
  upsertAvailabilitySchema,
  updateAvailabilitySchema,
  createBookingSchema,
  updateBookingStatusSchema,
  cancelBookingSchema,
};
