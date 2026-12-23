const { z } = require("zod");

const PUBLIC_ROLES = ["tourist", "farmer", "service_provider"];

const registerSchema = z
  .object({
    name: z
      .string({ required_error: "Full name is required" })
      .trim()
      .min(2, "Full name must be at least 2 characters")
      .max(80, "Full name cannot exceed 80 characters"),
    email: z
      .string({ required_error: "Email address is required" })
      .trim()
      .toLowerCase()
      .email("Please enter a valid email address"),
    phone: z
      .string({ required_error: "Phone number is required" })
      .trim()
      .min(7, "Please enter a valid phone number")
      .max(20, "Phone number is too long"),
    password: z
      .string({ required_error: "Password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z
      .string({ required_error: "Please confirm your password" })
      .min(1, "Please confirm your password"),
    role: z.string().optional().default("tourist"),
    location: z.string().trim().max(120).optional().default(""),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email address is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required"),
});

const verifyEmailSchema = z.object({
  email: z
    .string({ required_error: "Email address is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
  otp: z
    .string({ required_error: "OTP code is required" })
    .trim()
    .regex(/^\d{6}$/, "OTP must be a 6-digit number"),
});

const resendOtpSchema = z.object({
  email: z
    .string({ required_error: "Email address is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
});

const forgotPasswordSchema = z.object({
  email: z
    .string({ required_error: "Email address is required" })
    .trim()
    .toLowerCase()
    .email("Please enter a valid email address"),
});

const resetPasswordSchema = z
  .object({
    token: z
      .string({ required_error: "Reset token is required" })
      .trim()
      .min(10, "Invalid reset token"),
    password: z
      .string({ required_error: "New password is required" })
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    confirmPassword: z
      .string({ required_error: "Please confirm your password" })
      .min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters")
    .max(80, "Full name cannot exceed 80 characters")
    .optional(),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone number")
    .max(20, "Phone number is too long")
    .optional(),
  location: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(500).optional(),
  profileImage: z.string().trim().max(500).optional(),
});

const updateUserStatusSchema = z.object({
  accountStatus: z.enum(["active", "inactive", "suspended"], {
    errorMap: () => ({
      message: "Status must be active, inactive, or suspended",
    }),
  }),
});

module.exports = {
  PUBLIC_ROLES,
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  resendOtpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  updateProfileSchema,
  updateUserStatusSchema,
};

