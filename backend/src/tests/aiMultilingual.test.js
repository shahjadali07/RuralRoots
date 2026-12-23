const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_multilingual_secret_1234567890";
process.env.NODE_ENV = "test";
delete process.env.GEMINI_API_KEY;

const app = require("../app");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");

let mongoServer;

function extractCookies(res) {
  const raw = res.headers["set-cookie"] || [];
  return raw.map((c) => c.split(";")[0]).join("; ");
}

async function createVerifiedUser({ name, email, password, role }) {
  const user = await User.create({
    name,
    email,
    phone: "+919876543210",
    password,
    role,
    isVerified: true,
    accountStatus: "active",
  });
  const loginRes = await request(app)
    .post("/api/auth/login")
    .send({ email, password });
  assert.equal(loginRes.status, 200);
  return { user, cookie: extractCookies(loginRes) };
}

describe("Multilingual AI Travel Assistant (English, Hindi, Hinglish)", () => {
  let tourist;
  let farm1;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    tourist = await createVerifiedUser({
      name: "Priya Tourist",
      email: "priya.multi@example.in",
      password: "Password@123",
      role: "tourist",
    });
    const farmer = await createVerifiedUser({
      name: "Ramesh Host",
      email: "ramesh.multi@example.in",
      password: "Password@123",
      role: "farmer",
    });

    const fp = await FarmerProfile.create({
      userId: farmer.user._id,
      fullName: "Ramesh Host",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Farm Road",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    farm1 = await Farm.create({
      farmerId: fp._id,
      farmName: "Kashi Organic Homestead",
      description: "Authentic organic farming & pottery.",
      landArea: 4,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Sarnath",
        address: "Near Sarnath",
      },
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip",
      waterSources: ["Well"],
      cultivatedCrops: ["Vegetables", "Marigold"],
      verificationStatus: "Approved",
    });

    const futureDate = new Date(Date.now() + 5 * 86400000)
      .toISOString()
      .slice(0, 10);
    await Availability.create({
      farm: farm1._id,
      farmer: fp._id,
      date: futureDate,
      maximumCapacity: 10,
      bookedVisitors: 0,
      pricePerVisitor: 450,
      isAvailable: true,
      timeSlots: [
        { slotLabel: "Morning", maxCapacity: 10, bookedVisitors: 0, isSlotAvailable: true },
      ],
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("auto-detects English, Hindi, and Hinglish and keeps official farm names untranslated", async () => {
    // 1) English
    const enRes = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({ message: "Suggest organic farms in Varanasi" });
    assert.equal(enRes.status, 200);
    assert.equal(enRes.body.detectedLanguage, "en");
    assert.ok(enRes.body.reply.includes("Kashi Organic Homestead"));

    // 2) Hindi (Devanagari)
    const hiRes = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({ message: "वाराणसी में सबसे सस्ता फार्म कौन सा है?" });
    assert.equal(hiRes.status, 200);
    assert.equal(hiRes.body.detectedLanguage, "hi");
    assert.ok(hiRes.body.reply.includes("Kashi Organic Homestead"));
    assert.ok(hiRes.body.reply.includes("₹450"));

    // 3) Hinglish
    const hinglishRes = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({ message: "Varanasi me sabse sasta farm kaunsa hai?" });
    assert.equal(hinglishRes.status, 200);
    assert.equal(hinglishRes.body.detectedLanguage, "hinglish");
    assert.ok(hinglishRes.body.reply.includes("Kashi Organic Homestead"));
    assert.ok(hinglishRes.body.reply.includes("sabse sasta"));
  });

  it("preserves conversation context when switching languages mid-conversation", async () => {
    // Start in English
    const step1 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({ message: "Which farm is cheapest in Varanasi?" });
    assert.equal(step1.status, 200);
    assert.equal(step1.body.detectedLanguage, "en");
    const convId = step1.body.conversationId;

    // Switch to Hindi for follow-up ("What activities are available there?")
    const step2 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({
        conversationId: convId,
        preferredLanguage: "hi",
        message: "वहां क्या गतिविधियां उपलब्ध हैं?",
      });
    assert.equal(step2.status, 200);
    assert.equal(step2.body.detectedLanguage, "hi");
    assert.ok(step2.body.reply.includes("Kashi Organic Homestead"));
    assert.ok(step2.body.reply.includes("Vegetables"));

    // Switch to Hinglish for next follow-up
    const step3 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist.cookie)
      .send({
        conversationId: convId,
        preferredLanguage: "hinglish",
        message: "Aur sabse sasta kaunsa hai?",
      });
    assert.equal(step3.status, 200);
    assert.equal(step3.body.detectedLanguage, "hinglish");
    assert.ok(step3.body.reply.includes("Kashi Organic Homestead"));
  });
});
