const { z } = require("zod");

const createProductSchema = z.object({
  farmId: z.string().trim().min(10, "Please select an associated farm"),
  productName: z
    .string({ required_error: "Product name is required" })
    .trim()
    .min(2, "Product name must be at least 2 characters")
    .max(120),
  description: z
    .string({ required_error: "Product description is required" })
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(1500),
  category: z.string().trim().min(2, "Product category is required").max(80),
  quantity: z.coerce
    .number({ invalid_type_error: "Quantity must be a number" })
    .min(0, "Quantity cannot be negative"),
  unit: z.enum(["kg", "quintal", "ton"], {
    errorMap: () => ({ message: "Unit must be kg, quintal, or ton" }),
  }),
  minimumOrderQuantity: z.coerce
    .number()
    .min(1, "Minimum order quantity must be at least 1")
    .optional()
    .default(1),
  expectedFutureQuantity: z.coerce
    .number()
    .min(0, "Expected future quantity cannot be negative")
    .optional()
    .default(0),
  price: z.coerce
    .number({ invalid_type_error: "Price must be a number" })
    .min(1, "Price must be at least 1"),
  minNegotiablePrice: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? null : Number(v)),
    z.number().min(0, "Negotiable price cannot be negative").nullable().optional()
  ),
  bulkPricing: z.string().trim().max(200).optional().default(""),
  qualityGrade: z.enum(["Grade A", "Grade B", "Grade C", "Export Quality"], {
    errorMap: () => ({ message: "Select a valid quality grade" }),
  }),
  qualityDescription: z.string().trim().max(500).optional().default(""),
  organicStatus: z
    .enum(["Organic", "Conventional"])
    .optional()
    .default("Organic"),
  certifications: z.string().trim().max(200).optional().default(""),
  harvestDate: z.coerce.date({
    errorMap: () => ({ message: "Valid harvest date is required" }),
  }),
  availabilityDate: z.coerce.date({
    errorMap: () => ({ message: "Valid availability date is required" }),
  }),
  freshnessInfo: z.string().trim().max(200).optional().default(""),
});

const updateProductSchema = createProductSchema.partial();

const updateAvailabilitySchema = z
  .object({
    availabilityStatus: z
      .enum(["Available", "Limited Stock", "Out of Stock", "Upcoming Harvest"])
      .optional(),
    quantity: z.coerce
      .number({ invalid_type_error: "Quantity must be a number" })
      .min(0, "Quantity cannot be negative")
      .optional(),
  })
  .refine(
    (data) =>
      data.availabilityStatus !== undefined || data.quantity !== undefined,
    { message: "Provide availabilityStatus or quantity to update" }
  );

const productInquirySchema = z.object({
  message: z
    .string({ required_error: "Message is required" })
    .trim()
    .min(5, "Message must be at least 5 characters")
    .max(1000),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  updateAvailabilitySchema,
  productInquirySchema,
};
