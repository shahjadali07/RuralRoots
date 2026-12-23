const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_budget_test_secret_1234567890";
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

describe("Smart AI Budget Planning & Optimization API", () => {
  let tourist1;
  let tourist2;
  let farmer1;
  let farmCheap;
  let farmPremium;
  let farmNoPrice;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    tourist1 = await createVerifiedUser({
      name: "Meera Tourist",
      email: "meera.budget@example.in",
      password: "Password@123",
      role: "tourist",
    });
    tourist2 = await createVerifiedUser({
      name: "Arjun Tourist",
      email: "arjun.budget@example.in",
      password: "Password@123",
      role: "tourist",
    });
    farmer1 = await createVerifiedUser({
      name: "Kashi Host",
      email: "kashi.budget@example.in",
      password: "Password@123",
      role: "farmer",
    });

    const fp = await FarmerProfile.create({
      userId: farmer1.user._id,
      fullName: "Kashi Host",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Organic Belt",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    farmCheap = await Farm.create({
      farmerId: fp._id,
      farmName: "Sarnath Budget Organic Farm",
      description: "Simple eco-friendly farm stay in Varanasi.",
      landArea: 4,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Sarnath",
        address: "Near Deer Park",
      },
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip",
      waterSources: ["Well"],
      cultivatedCrops: ["Vegetables", "Marigold"],
      verificationStatus: "Approved",
    });

    farmPremium = await Farm.create({
      farmerId: fp._id,
      farmName: "Ganga Heritage Spice Estate",
      description: "Heritage homestead with spice workshops.",
      landArea: 9,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Ramnagar",
        address: "Ramnagar Road",
      },
      soilType: "Loamy",
      farmingType: "Organic",
      irrigationType: "Sprinkler",
      waterSources: ["River"],
      cultivatedCrops: ["Herbs", "Turmeric"],
      verificationStatus: "Approved",
    });

    farmNoPrice = await Farm.create({
      farmerId: fp._id,
      farmName: "Chunar Unpriced Orchard",
      description: "Orchard without calendar pricing yet.",
      landArea: 3,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Chunar",
        address: "Chunar Fort Road",
      },
      soilType: "Alluvial",
      farmingType: "Conventional",
      irrigationType: "Canal",
      waterSources: ["Canal"],
      cultivatedCrops: ["Guava"],
      verificationStatus: "Approved",
    });

    await Availability.create({
      farm: farmCheap._id,
      farmer: fp._id,
      date: "2026-12-28",
      maximumCapacity: 20,
      bookedVisitors: 2,
      pricePerVisitor: 350,
      isAvailable: true,
      timeSlots: [
        { slotLabel: "Morning", maxCapacity: 20, bookedVisitors: 2, isSlotAvailable: true },
      ],
    });

    await Availability.create({
      farm: farmPremium._id,
      farmer: fp._id,
      date: "2026-12-28",
      maximumCapacity: 15,
      bookedVisitors: 1,
      pricePerVisitor: 1200,
      isAvailable: true,
      timeSlots: [
        { slotLabel: "Morning", maxCapacity: 15, bookedVisitors: 1, isSlotAvailable: true },
      ],
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("validates monetary and traveler inputs and rejects negative values", async () => {
    const negBudget = await request(app).post("/api/ai/budget").send({
      totalBudget: -500,
      days: 2,
      adults: 2,
    });
    assert.equal(negBudget.status, 400);

    const zeroDays = await request(app).post("/api/ai/budget").send({
      totalBudget: 5000,
      days: 0,
      adults: 2,
    });
    assert.equal(zeroDays.status, 400);

    const negChildren = await request(app).post("/api/ai/budget").send({
      totalBudget: 5000,
      days: 2,
      adults: 2,
      children: -1,
    });
    assert.equal(negChildren.status, 400);
  });

  it("calculates deterministic breakdown distinguishing actual MongoDB prices vs estimated expenses", async () => {
    // 1) Farm with actual MongoDB availability price
    const resActual = await request(app).post("/api/ai/budget").send({
      farmId: farmCheap._id.toString(),
      totalBudget: 15000,
      days: 3,
      adults: 2,
      children: 1,
      rooms: 1,
      preferredAccommodation: "Eco Tent",
      transportationPreference: "Shared Cab",
      preferredActivities: ["Vegetables", "Marigold"],
    });
    assert.equal(resActual.status, 200);
    const b1 = resActual.body.budgetBreakdown;
    assert.equal(b1.actualPricesTotal > 0, true);
    assert.equal(b1.estimatedExpensesTotal > 0, true);
    assert.equal(b1.costPerPerson, Math.round(b1.totalEstimatedCost / 3));
    assert.equal(b1.dailyExpenseEstimate, Math.round(b1.totalEstimatedCost / 3));
    assert.equal(b1.remainingBalance, 15000 - b1.totalEstimatedCost);

    // 2) Farm without availability pricing -> warns & does NOT mark visit price as actual
    const resMissing = await request(app).post("/api/ai/budget").send({
      farmId: farmNoPrice._id.toString(),
      totalBudget: 10000,
      days: 2,
      adults: 2,
      preferredAccommodation: "Farm Cottage",
    });
    assert.equal(resMissing.status, 200);
    const b2 = resMissing.body.budgetBreakdown;
    assert.equal(b2.actualPricesTotal, 0);
    assert.equal(b2.missingPriceWarnings.length >= 2, true);
  });

  it("optimizes budget, finds cheaper farms, and compares two farms deterministically", async () => {
    const optRes = await request(app).post("/api/ai/budget/optimize").send({
      totalBudget: 5000,
      destination: "Varanasi",
      days: 2,
      adults: 2,
      preferredAccommodation: "Farm Cottage",
      transportationPreference: "Private Cab",
    });
    assert.equal(optRes.status, 200);
    assert.ok(optRes.body.optimization.cheapestAlternatives.length >= 2);
    assert.ok(optRes.body.optimization.optimizationSuggestions.length >= 2);

    const cmpRes = await request(app)
      .post("/api/ai/budget/compare")
      .send({
        farmIds: [farmCheap._id.toString(), farmPremium._id.toString()],
        days: 2,
        adults: 2,
        totalBudget: 12000,
      });
    assert.equal(cmpRes.status, 200);
    assert.equal(
      cmpRes.body.comparison.cheapestFarmId.toString(),
      farmCheap._id.toString()
    );
    assert.equal(cmpRes.body.comparison.savingsVsMostExpensive > 0, true);
  });

  it("saves, retrieves, updates/recalculates, and enforces ownership on budget plans", async () => {
    // Farmer cannot save tourist budget plans
    const forbiddenFarmer = await request(app)
      .post("/api/ai/budget/plans")
      .set("Cookie", farmer1.cookie)
      .send({
        totalBudget: 8000,
        destination: "Varanasi",
        days: 2,
        adults: 2,
      });
    assert.equal(forbiddenFarmer.status, 403);

    const saveRes = await request(app)
      .post("/api/ai/budget/plans")
      .set("Cookie", tourist1.cookie)
      .send({
        title: "Varanasi Weekend Plan",
        farmId: farmCheap._id.toString(),
        totalBudget: 12000,
        destination: "Varanasi",
        days: 2,
        adults: 2,
        rooms: 1,
        preferredAccommodation: "Eco Tent",
        transportationPreference: "Shared Cab",
      });
    assert.equal(saveRes.status, 201);
    const planId = saveRes.body.budgetPlan._id;
    const originalTotal = saveRes.body.budgetPlan.breakdown.totalEstimatedCost;

    // Cross-user access blocked
    const otherRes = await request(app)
      .get(`/api/ai/budget/plans/${planId}`)
      .set("Cookie", tourist2.cookie);
    assert.equal(otherRes.status, 403);

    // Owner updates duration & accommodation -> recalculates deterministically
    const updateRes = await request(app)
      .put(`/api/ai/budget/plans/${planId}`)
      .set("Cookie", tourist1.cookie)
      .send({
        days: 1,
        preferredAccommodation: "Day Visit Only",
        transportationPreference: "Public Transit",
      });
    assert.equal(updateRes.status, 200);
    assert.equal(
      updateRes.body.budgetPlan.breakdown.totalEstimatedCost < originalTotal,
      true
    );
    assert.equal(updateRes.body.budgetPlan.breakdown.accommodation, 0);

    const listRes = await request(app)
      .get("/api/ai/budget/plans")
      .set("Cookie", tourist1.cookie);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.budgetPlans.length, 1);

    const delRes = await request(app)
      .delete(`/api/ai/budget/plans/${planId}`)
      .set("Cookie", tourist1.cookie);
    assert.equal(delRes.status, 200);
  });

  it("answers Gemini/rule-based chat budget queries using deterministic MongoDB prices", async () => {
    const chatRes = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({
        message: "Plan a trip within ₹5,000 in Varanasi",
      });
    assert.equal(chatRes.status, 200);
    assert.ok(chatRes.body.reply.includes("Sarnath Budget Organic Farm"));

    const reduceRes = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({
        conversationId: chatRes.body.conversationId,
        message: "Can I reduce my accommodation expenses?",
      });
    assert.equal(reduceRes.status, 200);
    assert.ok(reduceRes.body.reply.toLowerCase().includes("eco tent"));
  });
});
