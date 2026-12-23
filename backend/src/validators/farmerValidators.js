const { z } = require("zod");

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
        // Fallback to comma-separated parsing
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

const farmerProfileSchema = z.object({
  fullName: z
    .string({ required_error: "Full name is required" })
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(100, "Full name cannot exceed 100 characters"),
  mobileNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number")
    .max(20, "Mobile number is too long")
    .optional(),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => !v || /^\S+@\S+\.\S+$/.test(v), {
      message: "Please enter a valid email address",
    })
    .optional()
    .default(""),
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
  village: z
    .string({ required_error: "Village is required" })
    .trim()
    .min(2, "Village is required")
    .max(100),
  address: z
    .string({ required_error: "Full address is required" })
    .trim()
    .min(5, "Please enter your complete address")
    .max(300),
  pincode: z
    .string({ required_error: "PIN code is required" })
    .trim()
    .regex(/^\d{6}$/, "PIN code must be a 6-digit number"),
});

const createFarmSchema = z.object({
  farmName: z
    .string({ required_error: "Farm name is required" })
    .trim()
    .min(2, "Farm name must be at least 2 characters")
    .max(120),
  businessCategory: z
    .enum([
      "Agricultural Farm",
      "Dairy Farm",
      "Poultry Farm",
      "Fishery",
      "Sericulture Farm",
    ])
    .optional()
    .default("Agricultural Farm"),
  landArea: z.coerce
    .number({ invalid_type_error: "Land area must be a number" })
    .positive("Land area must be greater than 0"),
  landAreaUnit: z.enum(["Acre", "Hectare", "Bigha"], {
    errorMap: () => ({
      message: "Land area unit must be Acre, Hectare, or Bigha",
    }),
  }),
  state: z.string().trim().min(2, "State is required").max(80),
  district: z.string().trim().min(2, "District is required").max(80),
  village: z.string().trim().min(2, "Village is required").max(100),
  address: z
    .string()
    .trim()
    .min(5, "Complete farm address is required")
    .max(300),
  soilType: z.string().trim().min(2, "Soil type is required").max(80),
  farmingType: z
    .enum(["Organic", "Conventional"])
    .optional()
    .default("Organic"),
  irrigationType: z
    .string()
    .trim()
    .min(2, "Irrigation type is required")
    .max(80),
  waterSources: z
    .preprocess(parseStringArray, z.array(z.string()).min(1, "Add at least one water source")),
  cultivatedCrops: z
    .preprocess(parseStringArray, z.array(z.string()).min(1, "Add at least one cultivated crop")),
  description: z.string().trim().max(1500).optional().default(""),
  organicPractices: z.string().trim().max(500).optional().default(""),
  fertilizerUsage: z.string().trim().max(500).optional().default(""),
  harvestingMethods: z.string().trim().max(500).optional().default(""),
  certifications: z.string().trim().max(500).optional().default(""),
  sustainabilityPractices: z.string().trim().max(500).optional().default(""),
});

const updateFarmSchema = createFarmSchema.partial().extend({
  retainedImages: z
    .preprocess((val) => {
      if (val === undefined) return undefined;
      if (Array.isArray(val)) return val;
      if (typeof val === "string") {
        try {
          const parsed = JSON.parse(val);
          return Array.isArray(parsed) ? parsed : [val];
        } catch {
          return val ? [val] : [];
        }
      }
      return [];
    }, z.array(z.string().trim()))
    .optional(),
});

const farmReviewSchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  comment: z
    .string({ required_error: "Review comment is required" })
    .trim()
    .min(5, "Comment must be at least 5 characters")
    .max(1000),
});

const farmContactSchema = z.object({
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000),
});

const createCropSchema = z.object({
  farmId: z.string().trim().min(10, "Please select a valid farm"),
  cropName: z
    .string({ required_error: "Crop name is required" })
    .trim()
    .min(2, "Crop name must be at least 2 characters")
    .max(100),
  category: z.string().trim().min(2, "Crop category is required").max(80),
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number" })
    .positive("Quantity must be greater than 0"),
  quantityUnit: z.enum(["KG", "Quintal", "Ton"], {
    errorMap: () => ({
      message: "Quantity unit must be KG, Quintal, or Ton",
    }),
  }),
  expectedPrice: z.coerce
    .number({ invalid_type_error: "Expected price must be a number" })
    .min(1, "Expected price must be at least 1"),
  priceUnit: z.string().trim().min(2, "Price unit is required").max(40),
  quality: z.enum(["Grade A", "Grade B", "Grade C"], {
    errorMap: () => ({
      message: "Quality must be Grade A, Grade B, or Grade C",
    }),
  }),
  harvestDate: z.coerce.date({
    errorMap: () => ({ message: "Valid harvest date is required" }),
  }),
  availabilityDate: z.coerce.date({
    errorMap: () => ({ message: "Valid availability date is required" }),
  }),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1000),
  listingStatus: z
    .enum(["Draft", "Pending Approval", "Sold Out"])
    .optional()
    .default("Pending Approval"),
});

const updateCropSchema = createCropSchema.partial();

const rejectionReasonSchema = z.object({
  rejectionReason: z
    .string({ required_error: "Rejection reason is required" })
    .trim()
    .min(5, "Please provide a clear rejection reason (min 5 characters)")
    .max(500),
});

module.exports = {
  farmerProfileSchema,
  createFarmSchema,
  updateFarmSchema,
  createCropSchema,
  updateCropSchema,
  rejectionReasonSchema,
  farmReviewSchema,
  farmContactSchema,
};
