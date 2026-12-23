process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { ensureSeededAdmin } = require("../seed/seedAdmin");
const { geminiItineraryResponseSchema } = require("../services/aiPlannerService");

let mongoServer;

describe("AI Recommendations & Trip Planner API", () => {
  const tourist1 = request.agent(app);
  const tourist2 = request.agent(app);
  const farmer = request.agent(app);
  const admin = request.agent(app);

  let farmId;
  let savedItineraryId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const t1Reg = await tourist1.post("/api/auth/register").send({
      name: "Diya Planner",
      email: "diya.ai@example.in",
      phone: "+91 98450 44331",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist1.post("/api/auth/verify-email").send({
      email: "diya.ai@example.in",
      otp: t1Reg.body.devOtp,
    });

    const t2Reg = await tourist2.post("/api/auth/register").send({
      name: "Vikram Other",
      email: "vikram.ai@example.in",
      phone: "+91 98450 44332",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist2.post("/api/auth/verify-email").send({
      email: "vikram.ai@example.in",
      otp: t2Reg.body.devOtp,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Coorg Host",
      email: "host.ai@example.in",
      phone: "+91 94481 44333",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "host.ai@example.in",
      otp: fReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Coorg Host",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Ridge",
      pincode: "571201",
    });

    const fRes = await farmer.post("/api/farms").send({
      farmName: "Coorg Coffee & Pepper Sanctuary",
      landArea: 12,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Ridge",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Coffee", "Black Pepper"],
    });
    farmId = fRes.body.farm._id;
    await admin.patch(`/api/admin/farms/${farmId}/approve`);

    await farmer.post("/api/availability").send({
      farmId,
      date: "2026-12-28",
      pricePerVisitor: 650,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 10 }],
    });
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("scores and recommends approved farms, calculates trip budget, and answers chat queries", async () => {
    const recRes = await request(app).get(
      "/api/ai/recommendations?destination=Kodagu&activities=Coffee&travelers=2&date=2026-12-28"
    );
    assert.equal(recRes.status, 200);
    assert.equal(recRes.body.recommendations.length, 1);
    assert.equal(recRes.body.recommendations[0].farm._id, farmId);
    assert.ok(recRes.body.recommendations[0].matchScore >= 70);

    const budRes = await request(app).post("/api/ai/budget").send({
      days: 3,
      adults: 2,
      children: 1,
      preferredAccommodation: "Farm Cottage",
      farmPricePerVisitor: 650,
    });
    assert.equal(budRes.status, 200);
    assert.ok(budRes.body.budgetBreakdown.totalEstimatedCost > 0);

    const chatRes = await tourist1.post("/api/ai/chat").send({
      message: "Suggest a coffee farm in Kodagu",
    });
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.reply.includes("Coorg Coffee & Pepper Sanctuary"));
  });

  it("generates, saves, updates/regenerates, and deletes trip itineraries with strict ownership", async () => {
    const genRes = await tourist1.post("/api/ai/trip-planner/generate").send({
      destination: "Kodagu",
      startingLocation: "Bengaluru",
      startDate: "2026-12-28",
      days: 2,
      adults: 2,
      children: 0,
      totalBudget: 15000,
      preferredAccommodation: "Farm Cottage",
      interests: ["Coffee", "Organic Farming"],
    });
    assert.equal(genRes.status, 200);
    assert.equal(genRes.body.itinerary.days.length, 2);
    // Uses actual MongoDB farmId and actual Availability pricePerVisitor (650 * 2 guests * 2 days = 2600)
    assert.equal(genRes.body.itinerary.days[0].farmId, farmId);
    assert.equal(genRes.body.itinerary.budgetBreakdown.experienceCharges, 2600);

    // Schema validation catches malformed Gemini responses
    const badAi = geminiItineraryResponseSchema.safeParse({ title: "x" });
    assert.equal(badAi.success, false);

    // Unauthenticated save -> 401
    const unauthSave = await request(app)
      .post("/api/ai/itineraries")
      .send(genRes.body.itinerary);
    assert.equal(unauthSave.status, 401);

    // Farmer cannot save tourist itinerary -> 403
    const farmerSave = await farmer
      .post("/api/ai/itineraries")
      .send(genRes.body.itinerary);
    assert.equal(farmerSave.status, 403);

    // Tourist1 saves itinerary
    const saveRes = await tourist1
      .post("/api/ai/itineraries")
      .send(genRes.body.itinerary);
    assert.equal(saveRes.status, 201);
    savedItineraryId = saveRes.body.itinerary._id;

    // Tourist2 cannot view, update, or delete Tourist1's saved trip -> 403
    const crossGet = await tourist2.get(
      `/api/ai/itineraries/${savedItineraryId}`
    );
    assert.equal(crossGet.status, 403);

    const crossDel = await tourist2.delete(
      `/api/ai/itineraries/${savedItineraryId}`
    );
    assert.equal(crossDel.status, 403);

    // Tourist1 regenerates for 3 days
    const updRes = await tourist1
      .put(`/api/ai/itineraries/${savedItineraryId}`)
      .send({
        preferences: { days: 3 },
        regenerate: true,
      });
    assert.equal(updRes.status, 200);
    assert.equal(updRes.body.itinerary.days.length, 3);

    // Tourist1 deletes saved trip
    const delRes = await tourist1.delete(
      `/api/ai/itineraries/${savedItineraryId}`
    );
    assert.equal(delRes.status, 200);
  });
});
