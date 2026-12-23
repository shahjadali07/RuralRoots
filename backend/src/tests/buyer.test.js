process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { ensureSeededAdmin } = require("../seed/seedAdmin");

let mongoServer;

describe("Buyer Registration, Profile & Dashboard API", () => {
  const buyer = request.agent(app);
  const farmer = request.agent(app);
  const admin = request.agent(app);

  let approvedFarmId;
  let approvedProductId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const bReg = await buyer.post("/api/auth/register").send({
      name: "Meera Nair",
      email: "meera.buyer@example.in",
      phone: "+91 98450 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await buyer.post("/api/auth/verify-email").send({
      email: "meera.buyer@example.in",
      otp: bReg.body.devOtp,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Kaveri Estate Farmer",
      email: "kaveri.buyer@example.in",
      phone: "+91 94481 44556",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "kaveri.buyer@example.in",
      otp: fReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Kaveri Estate Farmer",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Ridge Road",
      pincode: "571201",
    });

    const farmRes = await farmer.post("/api/farms").send({
      farmName: "Kaveri Spice & Coffee Farm",
      landArea: 8,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Ridge Road",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Pepper", "Cardamom"],
    });
    approvedFarmId = farmRes.body.farm._id;

    await admin.patch(`/api/admin/farms/${approvedFarmId}/approve`);

    const productRes = await farmer.post("/api/products").send({
      farmId: approvedFarmId,
      productName: "Organic Black Pepper",
      description: "Sun-dried Tellicherry grade black pepper from Kodagu.",
      category: "Spices & Plantation",
      quantity: 200,
      unit: "kg",
      price: 680,
      minimumOrderQuantity: 5,
      qualityGrade: "Grade A",
      organicStatus: "Organic",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-05",
    });
    assert.equal(productRes.status, 201);
    approvedProductId = productRes.body.product._id;
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("blocks unauthenticated requests (401) and farmer role (403) from buyer endpoints", async () => {
    const unauth = await request(app).get("/api/buyers/profile");
    assert.equal(unauth.status, 401);

    const forbidden = await farmer.get("/api/buyers/profile");
    assert.equal(forbidden.status, 403);

    const forbiddenDash = await farmer.get("/api/buyers/dashboard");
    assert.equal(forbiddenDash.status, 403);
  });

  it("fetches default buyer profile and updates personal, business & address fields", async () => {
    const initial = await buyer.get("/api/buyers/profile");
    assert.equal(initial.status, 200);
    assert.equal(initial.body.user.email, "meera.buyer@example.in");
    assert.equal(initial.body.buyerProfile.buyerType, "Individual Consumer");

    const updated = await buyer.put("/api/buyers/profile").send({
      name: "Meera Nair",
      phone: "+91 98450 99887",
      buyerType: "Restaurant / Hotel",
      businessName: "Malabar Kitchens",
      gstNumber: "29ABCDE1234F1Z5",
      businessRegistrationNumber: "REG-KA-2026-09",
      state: "Karnataka",
      district: "Bengaluru Urban",
      cityOrVillage: "Bengaluru",
      completeAddress: "42 Indiranagar 100ft Road",
      pincode: "560038",
    });

    assert.equal(updated.status, 200);
    assert.equal(updated.body.buyerProfile.buyerType, "Restaurant / Hotel");
    assert.equal(updated.body.buyerProfile.businessName, "Malabar Kitchens");
    assert.equal(updated.body.buyerProfile.address.cityOrVillage, "Bengaluru");
    assert.equal(updated.body.buyerProfile.profileCompletion, 80);
  });

  it("updates buyer purchasing preferences and matches recommended products on dashboard", async () => {
    const prefRes = await buyer.put("/api/buyers/preferences").send({
      preferredCategories: ["Spices & Plantation"],
      preferredLocations: ["Karnataka"],
      preferredFarmingType: "Organic",
      minPrice: 100,
      maxPrice: 1000,
      bulkRequirements: "Monthly 20kg spice supply",
    });
    assert.equal(prefRes.status, 200);
    assert.deepEqual(prefRes.body.buyerProfile.preferredCategories, [
      "Spices & Plantation",
    ]);

    // Favourite the approved farm & inquire on product to verify dashboard & favourites
    const favRes = await buyer.post(`/api/farms/${approvedFarmId}/favourite`);
    assert.equal(favRes.status, 201);

    const inqRes = await buyer.post(`/api/products/${approvedProductId}/inquire`).send({
      message: "Interested in 10kg monthly order of Organic Black Pepper.",
      requestedQuantity: 10,
    });
    assert.equal(inqRes.status, 201);

    const dashRes = await buyer.get("/api/buyers/dashboard");
    assert.equal(dashRes.status, 200);
    assert.equal(dashRes.body.recommendedProducts.length >= 1, true);
    assert.equal(
      dashRes.body.recommendedProducts.some((p) => p._id === approvedProductId),
      true
    );
    assert.equal(dashRes.body.stats.favouriteFarmsCount, 1);
    assert.equal(dashRes.body.purchasing.pendingRequests.length, 1);

    const favListRes = await buyer.get("/api/buyers/favourites");
    assert.equal(favListRes.status, 200);
    assert.equal(favListRes.body.favouriteFarms.length, 1);
    assert.equal(favListRes.body.favouriteFarms[0]._id, approvedFarmId);

    const activityRes = await buyer.get("/api/buyers/activity");
    assert.equal(activityRes.status, 200);
    assert.ok(Array.isArray(activityRes.body.activity.recentlyViewedProducts));
    assert.ok(Array.isArray(activityRes.body.activity.recentlyViewedFarms));
  });

  it("changes buyer password and verifies new password works for login", async () => {
    const wrongRes = await buyer.post("/api/auth/change-password").send({
      currentPassword: "WrongPassword@1",
      newPassword: "NewPassword@456",
      confirmPassword: "NewPassword@456",
    });
    assert.equal(wrongRes.status, 400);

    const okRes = await buyer.post("/api/auth/change-password").send({
      currentPassword: "Password@123",
      newPassword: "NewPassword@456",
      confirmPassword: "NewPassword@456",
    });
    assert.equal(okRes.status, 200);

    const loginNew = await request(app).post("/api/auth/login").send({
      email: "meera.buyer@example.in",
      password: "NewPassword@456",
    });
    assert.equal(loginNew.status, 200);
  });
});
