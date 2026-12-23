const { z } = require("zod");

const BUYER_TYPES = [
  "Individual Consumer",
  "Retailer",
  "Wholesaler",
  "Restaurant / Hotel",
  "Food Processing Company",
  "Other",
];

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
        // fallback
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

const updateBuyerProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80)
    .optional(),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number")
    .max(20)
    .optional(),
  buyerType: z.enum(BUYER_TYPES).optional(),
  businessName: z.string().trim().max(120).optional().default(""),
  businessRegistrationNumber: z.string().trim().max(60).optional().default(""),
  gstNumber: z.string().trim().max(20).optional().default(""),
  state: z.string().trim().min(2, "State is required").max(80),
  district: z.string().trim().min(2, "District is required").max(80),
  cityOrVillage: z
    .string()
    .trim()
    .min(2, "City or village is required")
    .max(100),
  completeAddress: z
    .string()
    .trim()
    .min(5, "Complete address is required")
    .max(300),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "PIN code must be a 6-digit number"),
});

const updateBuyerPreferencesSchema = z
  .object({
    preferredCategories: z.preprocess(parseStringArray, z.array(z.string())),
    preferredLocations: z.preprocess(parseStringArray, z.array(z.string())),
    preferredFarmingType: z
      .enum(["All", "Organic", "Conventional"])
      .optional()
      .default("All"),
    minPrice: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().min(0).nullable().optional()
    ),
    maxPrice: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
      z.number().min(0).nullable().optional()
    ),
    bulkRequirements: z.string().trim().max(300).optional().default(""),
  })
  .refine(
    (data) =>
      data.minPrice === null ||
      data.minPrice === undefined ||
      data.maxPrice === null ||
      data.maxPrice === undefined ||
      data.minPrice <= data.maxPrice,
    { message: "Minimum price cannot exceed maximum price", path: ["minPrice"] }
  );

const changePasswordSchema = z
  .object({
    currentPassword: z
      .string({ required_error: "Current password is required" })
      .min(1, "Current password is required"),
    newPassword: z
      .string({ required_error: "New password is required" })
      .min(8, "New password must be at least 8 characters")
      .max(128),
    confirmPassword: z
      .string({ required_error: "Please confirm your new password" })
      .min(1, "Please confirm your new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

module.exports = {
  updateBuyerProfileSchema,
  updateBuyerPreferencesSchema,
  changePasswordSchema,
};
