const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProduction: process.env.NODE_ENV === "production",

  mongodbUri:
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/ruralroots",

  jwtSecret:
    process.env.JWT_SECRET ||
    "ruralroots_dev_jwt_secret_key_change_in_production_2026",

  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  cookieName: process.env.COOKIE_NAME || "ruralroots_token",
  clientUrl: process.env.CLIENT_URL || "http://localhost:3000",

  adminEmail: process.env.ADMIN_EMAIL || "admin@ruralroots.in",
  adminPassword: process.env.ADMIN_PASSWORD || "Admin@RuralRoots2026",
  adminName: process.env.ADMIN_NAME || "Shajju",
  adminPhone: process.env.ADMIN_PHONE || "+91 6386554887",

  // SMTP Configuration
  smtpHost: process.env.SMTP_HOST,
  smtpPort: Number(process.env.SMTP_PORT) || 587,
  smtpSecure: process.env.SMTP_SECURE === "true",
  smtpUser: process.env.SMTP_USER,
  smtpPass: process.env.SMTP_PASS,
  smtpFrom: process.env.SMTP_FROM || process.env.SMTP_USER,

  // Optional AI Assistant API Keys (backend-only, never exposed to frontend)
  geminiApiKey: process.env.GEMINI_API_KEY || "",
};

module.exports = env;