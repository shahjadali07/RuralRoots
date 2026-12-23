const { z } = require("zod");
const { STAY_TYPES } = require("../models/Stay");

function parseStringArray(val) {
  if (Array.isArray(val)) {
    return val.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        // fallback to comma split
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function parseBoolean(val) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const normalized = val.trim().toLowerCase();
    if (normalized === "true") return true;
    if (normalized === "false") return false;
  }
  return val;
}

const createStaySchema = z.object({
  stayName: z
    .string({ required_error: "Stay name is required" })
    .trim()
    .min(2, "Stay name must be at least 2 characters")
    .max(120, "Stay name cannot exceed 120 characters"),
  farmId: z
    .string({ required_error: "Registered farm is required" })
    .trim()
    .min(10, "Please select a valid registered farm"),
  stayType: z.enum(STAY_TYPES, {
    errorMap: () => ({
      message:
        "Stay type must be Cottage, Farmhouse, Tent, Mud House, or Guest Room",
    }),
  }),
  description: z
    .string({ required_error: "Description is required" })
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description cannot exceed 2000 characters"),
  totalRooms: z.coerce
    .number({ invalid_type_error: "Total rooms must be a number" })
    .int("Total rooms must be a whole number")
    .min(1, "Total rooms must be at least 1"),
  maxGuests: z.coerce
    .number({ invalid_type_error: "Maximum guests must be a number" })
    .int("Maximum guests must be a whole number")
    .min(1, "Maximum guest capacity must be at least 1"),
  pricePerNight: z.coerce
    .number({ invalid_type_error: "Price per night must be a number" })
    .min(0, "Price per night cannot be negative"),
  amenities: z
    .preprocess(parseStringArray, z.array(z.string()))
    .optional()
    .default([]),
  checkInTime: z
    .string()
    .trim()
    .min(2, "Check-in time is required")
    .max(40, "Check-in time cannot exceed 40 characters")
    .optional()
    .default("12:00 PM"),
  checkOutTime: z
    .string()
    .trim()
    .min(2, "Check-out time is required")
    .max(40, "Check-out time cannot exceed 40 characters")
    .optional()
    .default("11:00 AM"),
  isAvailable: z
    .preprocess(parseBoolean, z.boolean())
    .optional()
    .default(true),
});

const updateStaySchema = createStaySchema.partial().extend({
  retainedImages: z
    .preprocess((val) => {
      if (val === undefined) return undefined;
      return parseStringArray(val);
    }, z.array(z.string().trim()))
    .optional(),
});

const toggleStayAvailabilitySchema = z.object({
  isAvailable: z.boolean({
    required_error: "isAvailable boolean is required",
  }),
});

module.exports = {
  createStaySchema,
  updateStaySchema,
  toggleStayAvailabilitySchema,
};
