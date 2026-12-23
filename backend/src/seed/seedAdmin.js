const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { User } = require("../models/User");

async function ensureSeededAdmin() {
  const existingAdmin = await User.findOne({ role: "admin" });
  if (existingAdmin) {
    if (existingAdmin.name !== env.adminName) {
      existingAdmin.name = env.adminName;
      await existingAdmin.save();
    }
    return existingAdmin;
  }

  const admin = await User.create({
    name: env.adminName,
    email: env.adminEmail,
    phone: env.adminPhone,
    password: env.adminPassword,
    role: "admin",
    isVerified: true,
    accountStatus: "active",
    location: "Indiranagar, Bengaluru",
    bio: "RuralRoots Platform Administrator",
  });

  if (env.nodeEnv !== "test") {
    console.log(`Seeded default admin account: ${admin.email}`);
  }
  return admin;
}

if (require.main === module) {
  connectDB()
    .then(() => ensureSeededAdmin())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error("Admin seed failed:", err);
      process.exit(1);
    });
}

module.exports = { ensureSeededAdmin };

