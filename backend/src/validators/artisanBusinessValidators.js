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

function parseProductsArray(val) {
  let list = val;
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    try {
      list = JSON.parse(trimmed);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => ({
      name: String(item?.name || "").trim(),
      description: String(item?.description || "").trim(),
      materials: parseStringArray(item?.materials || []),
      manufacturingMethod: String(item?.manufacturingMethod || "").trim(),
    }))
    .filter((p) => p.name.length > 0);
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

const productItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).optional().default(""),
  materials: z.array(z.string().trim()).optional().default([]),
  manufacturingMethod: z.string().trim().max(300).optional().default(""),
});

const artisanBusinessBaseSchema = z.object({
  businessCategory: z
    .string()
    .trim()
    .optional()
    .default("Artisan & Handicraft Business"),
  businessName: z
    .string({ required_error: "Business name is required" })
    .trim()
    .min(2, "Business name must be at least 2 characters")
    .max(140, "Business name cannot exceed 140 characters"),
  ownerName: z
    .string({ required_error: "Owner / Artisan name is required" })
    .trim()
    .min(2, "Owner / Artisan name must be at least 2 characters")
    .max(100, "Owner / Artisan name cannot exceed 100 characters"),
  businessPhone: z.string().trim().max(20).optional().default(""),
  businessDescription: z
    .string({ required_error: "Business description is required" })
    .trim()
    .min(10, "Business description must be at least 10 characters")
    .max(2000, "Business description cannot exceed 2000 characters"),
  establishmentYear: z.coerce
    .number({ invalid_type_error: "Establishment year must be a number" })
    .int("Establishment year must be a whole year")
    .min(1800, "Establishment year must be 1800 or later")
    .max(new Date().getFullYear() + 1, "Invalid establishment year"),
  state: z
    .string({ required_error: "State is required" })
    .trim()
    .min(2, "State is required"),
  district: z
    .string({ required_error: "District is required" })
    .trim()
    .min(2, "District is required"),
  villageOrCity: z
    .string({ required_error: "Village / City is required" })
    .trim()
    .min(2, "Village / City is required"),
  address: z
    .string({ required_error: "Complete address is required" })
    .trim()
    .min(5, "Complete address must be at least 5 characters")
    .max(300, "Address cannot exceed 300 characters"),
  pincode: z
    .string({ required_error: "PIN code is required" })
    .trim()
    .regex(/^\d{6}$/, "PIN code must be a 6-digit number"),
  productCategories: z.preprocess(
    parseStringArray,
    z
      .array(z.string().trim().min(2))
      .min(1, "Select at least one product category")
  ),
  products: z
    .preprocess(parseProductsArray, z.array(productItemSchema))
    .optional()
    .default([]),
  materialsUsed: z.preprocess(
    parseStringArray,
    z.array(z.string()).min(1, "Add at least one material used")
  ),
  monthlyCapacity: z.coerce
    .number({ invalid_type_error: "Production capacity must be a number" })
    .int("Production capacity must be a whole number")
    .min(1, "Production capacity must be at least 1"),
  productionUnit: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .optional()
    .default("Pieces"),
  minPrice: z.coerce
    .number({ invalid_type_error: "Minimum price must be a number" })
    .min(0, "Minimum price cannot be negative"),
  maxPrice: z.coerce
    .number({ invalid_type_error: "Maximum price must be a number" })
    .min(0, "Maximum price cannot be negative"),
  customOrdersAvailable: z
    .preprocess(parseBoolean, z.boolean())
    .optional()
    .default(true),
  workshopName: z.string().trim().max(140).optional().default(""),
  workshopSize: z.string().trim().max(80).optional().default(""),
  numberOfArtisans: z.coerce
    .number({ invalid_type_error: "Number of artisans must be a number" })
    .int("Number of artisans must be a whole number")
    .min(1, "Number of artisans must be at least 1"),
  traditionalHandloomAvailable: z
    .preprocess(parseBoolean, z.boolean())
    .optional()
    .default(true),
  traditionalToolsUsed: z
    .preprocess(parseStringArray, z.array(z.string()))
    .optional()
    .default([]),
  workshopDescription: z
    .string({ required_error: "Workshop description is required" })
    .trim()
    .min(10, "Workshop description must be at least 10 characters")
    .max(2000, "Workshop description cannot exceed 2000 characters"),
  manufacturingProcess: z
    .string({ required_error: "Manufacturing process is required" })
    .trim()
    .min(10, "Manufacturing process must be at least 10 characters")
    .max(2000, "Manufacturing process cannot exceed 2000 characters"),
  yearsOfExperience: z.coerce
    .number({ invalid_type_error: "Years of experience must be a number" })
    .min(0, "Years of experience cannot be negative"),
});

const createArtisanBusinessSchema = artisanBusinessBaseSchema.refine(
  (data) => data.maxPrice >= data.minPrice,
  {
    message: "Maximum price must be greater than or equal to minimum price",
    path: ["maxPrice"],
  }
);

const updateArtisanBusinessSchema = artisanBusinessBaseSchema
  .partial()
  .extend({
    retainedWorkshopImages: z
      .preprocess((val) => {
        if (val === undefined) return undefined;
        return parseStringArray(val);
      }, z.array(z.string().trim()))
      .optional(),
    retainedProductImages: z
      .preprocess((val) => {
        if (val === undefined) return undefined;
        return parseStringArray(val);
      }, z.array(z.string().trim()))
      .optional(),
    retainedProcessImages: z
      .preprocess((val) => {
        if (val === undefined) return undefined;
        return parseStringArray(val);
      }, z.array(z.string().trim()))
      .optional(),
    retainedBusinessDocuments: z
      .preprocess((val) => {
        if (val === undefined) return undefined;
        return parseStringArray(val);
      }, z.array(z.string().trim()))
      .optional(),
    removeBusinessLogo: z
      .preprocess(parseBoolean, z.boolean())
      .optional(),
  })
  .refine(
    (data) =>
      data.minPrice === undefined ||
      data.maxPrice === undefined ||
      data.maxPrice >= data.minPrice,
    {
      message: "Maximum price must be greater than or equal to minimum price",
      path: ["maxPrice"],
    }
  );

const contactArtisanSchema = z.object({
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000, "Message cannot exceed 1000 characters"),
});

module.exports = {
  createArtisanBusinessSchema,
  updateArtisanBusinessSchema,
  contactArtisanSchema,
};
