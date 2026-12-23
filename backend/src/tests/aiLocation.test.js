process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { ensureSeededAdmin } = require("../seed/seedAdmin");
const { Farm } = require("../models/Farm");

let mongoServer;

describe("Location-Based AI Recommendations & Geospatial Search", () => {
  const tourist = request.agent(app);
  const farmer = request.agent(app);
  const admin = request.agent(app);

  let varanasiFarmId;
  let bhadohiFarmId;
  let pendingVaranasiFarmId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();
    await Farm.syncIndexes();

    const tReg = await tourist.post("/api/auth/register").send({
      name: "Meera Geo",
      email: "meera.geo@example.in",
      phone: "+91 98450 11229",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "meera.geo@example.in",
      otp: tReg.body.devOtp,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Raghav Geo",
      email: "raghav.geo@example.in",
      phone: "+91 94481 11229",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "raghav.geo@example.in",
      otp: fReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Raghav Geo",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank",
      pincode: "221112",
    });

    // Approved Varanasi farm (~0 km from Varanasi center [82.9739, 25.3176])
    const f1 = await farmer.post("/api/farms").send({
      farmName: "Kashi Ganga Organic Farm",
      landArea: 6,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["River"],
      cultivatedCrops: ["Guava", "Mango"],
    });
    varanasiFarmId = f1.body.farm._id;
    await admin.patch(`/api/admin/farms/${varanasiFarmId}/approve`);
    await farmer.post("/api/availability").send({
      farmId: varanasiFarmId,
      date: "2026-12-28",
      pricePerVisitor: 550,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 8 }],
    });

    // Approved Bhadohi farm (~41 km from Varanasi center)
    const f2 = await farmer.post("/api/farms").send({
      farmName: "Bhadohi Kaleen & Mustard Farm",
      landArea: 5,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Bhadohi",
      village: "Gyanpur",
      address: "Carpet Lane",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Well",
      waterSources: ["Well"],
      cultivatedCrops: ["Mustard", "Wheat"],
    });
    bhadohiFarmId = f2.body.farm._id;
    await admin.patch(`/api/admin/farms/${bhadohiFarmId}/approve`);

    // Unapproved (Pending) Varanasi farm — must NEVER appear in nearby recommendations
    const f3 = await farmer.post("/api/farms").send({
      farmName: "Unapproved Varanasi Farm",
      landArea: 4,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Road 3",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Well",
      waterSources: ["Well"],
      cultivatedCrops: ["Marigold"],
    });
    pendingVaranasiFarmId = f3.body.farm._id;
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("validates coordinates and filters approved farms by radius using MongoDB $geoNear", async () => {
    const badCoords = await request(app).get(
      "/api/ai/nearby-farms?lat=120&lng=82.97"
    );
    assert.equal(badCoords.status, 400);

    // 10 km around Varanasi -> finds only Kashi Ganga Organic Farm (excludes Bhadohi 41 km & Pending farm)
    const r10 = await request(app).get(
      "/api/ai/nearby-farms?lat=25.3176&lng=82.9739&radius=10"
    );
    assert.equal(r10.status, 200);
    assert.equal(r10.body.farms.length, 1);
    assert.equal(r10.body.farms[0].farm._id, varanasiFarmId);
    assert.equal(r10.body.farms[0].distanceKm, 0);

    // 50 km around Varanasi -> finds both Varanasi (0 km) and Bhadohi (~41 km), sorted by distance
    const r50 = await request(app).get(
      "/api/ai/nearby-farms?lat=25.3176&lng=82.9739&radius=50"
    );
    assert.equal(r50.status, 200);
    assert.equal(r50.body.farms.length, 2);
    assert.equal(r50.body.farms[0].farm._id, varanasiFarmId);
    assert.equal(r50.body.farms[1].farm._id, bhadohiFarmId);
    assert.ok(r50.body.farms[1].distanceKm > 30);
    assert.equal(
      r50.body.farms.some((f) => f.farm._id === pendingVaranasiFarmId),
      false
    );
  });

  it("handles location-based AI chat queries ('near me', 'within 20 km of Varanasi') with memory", async () => {
    // 1. "Recommend farms near me" with user geolocation
    const nearMe = await tourist.post("/api/ai/chat").send({
      message: "Recommend farms near me",
      lat: 25.3176,
      lng: 82.9739,
      radius: 20,
    });
    assert.equal(nearMe.status, 200);
    assert.ok(nearMe.body.reply.includes("Kashi Ganga Organic Farm"));
    assert.ok(nearMe.body.reply.includes("0 km"));
    const convId = nearMe.body.conversationId;

    // 2. Follow-up in same conversation: "Which verified farm is closest to my location?"
    const closest = await tourist.post("/api/ai/chat").send({
      conversationId: convId,
      message: "Which verified farm is closest to my location?",
    });
    assert.equal(closest.status, 200);
    assert.ok(closest.body.reply.includes("Kashi Ganga Organic Farm"));

    // 3. Query with destination & radius in text: "Find organic farms within 20 km of Varanasi"
    const within20 = await tourist.post("/api/ai/chat").send({
      conversationId: convId,
      message: "Find organic farms within 20 km of Varanasi",
    });
    assert.equal(within20.status, 200);
    assert.ok(within20.body.reply.includes("Kashi Ganga Organic Farm"));
  });
});
