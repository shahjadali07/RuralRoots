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

describe("Farm Exploration, Search, Filters & Pagination API", () => {
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const admin = request.agent(app);

  let coorgFarmId;
  let himachalFarmId;
  let pendingFarmId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Raghavendra Gowda",
      email: "ragha.explore@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "ragha.explore@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Devika Chauhan",
      email: "devika.explore@example.in",
      phone: "+91 94180 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "devika.explore@example.in",
      otp: f2Reg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Devika Chauhan",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Apple Valley",
      pincode: "175123",
    });

    const f1 = await farmer1.post("/api/farms").send({
      farmName: "Coorg Organic Spice Estate",
      landArea: 12,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 10",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Borewell"],
      cultivatedCrops: ["Cardamom", "Arabica Coffee"],
    });
    coorgFarmId = f1.body.farm._id;

    const f2 = await farmer2.post("/api/farms").send({
      farmName: "Apple Ridge Conventional Orchard",
      landArea: 25,
      landAreaUnit: "Acre",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Valley Road",
      soilType: "Loamy Soil",
      farmingType: "Conventional",
      irrigationType: "Sprinkler Irrigation",
      waterSources: ["River"],
      cultivatedCrops: ["Himachali Apples", "Walnuts"],
    });
    himachalFarmId = f2.body.farm._id;

    const f3 = await farmer2.post("/api/farms").send({
      farmName: "Unverified Small Plot",
      landArea: 2,
      landAreaUnit: "Acre",
      state: "Himachal Pradesh",
      district: "Shimla",
      village: "Kotgarh",
      address: "Ridge 2",
      soilType: "Loamy Soil",
      farmingType: "Organic",
      irrigationType: "Rainfed",
      waterSources: ["Rainwater"],
      cultivatedCrops: ["Peas"],
    });
    pendingFarmId = f3.body.farm._id;

    // Approve f1 and f2, leave f3 Pending
    await admin.patch(`/api/admin/farms/${coorgFarmId}/approve`);
    await admin.patch(`/api/admin/farms/${himachalFarmId}/approve`);

    // Add & approve crops
    const c1 = await farmer1.post("/api/crops").send({
      farmId: coorgFarmId,
      cropName: "Green Cardamom",
      category: "Spices & Plantation",
      quantity: 10,
      quantityUnit: "Quintal",
      expectedPrice: 1500,
      priceUnit: "per KG",
      quality: "Grade A",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-05",
      description: "Aromatic shade-grown green cardamom.",
    });
    await admin.patch(`/api/admin/crops/${c1.body.crop._id}/approve`);

    const c2 = await farmer2.post("/api/crops").send({
      farmId: himachalFarmId,
      cropName: "Royal Delicious Apples",
      category: "Fresh Fruits",
      quantity: 50,
      quantityUnit: "Quintal",
      expectedPrice: 120,
      priceUnit: "per KG",
      quality: "Grade A",
      harvestDate: "2026-11-20",
      availabilityDate: "2026-12-01",
      description: "Crisp Himalayan orchard apples.",
    });
    await admin.patch(`/api/admin/crops/${c2.body.crop._id}/approve`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("GET /api/farms returns only Approved farms by default with pagination", async () => {
    const res = await request(app).get("/api/farms?page=1&limit=10");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.farms.length, 2);
    assert.equal(res.body.pagination.total, 2);
  });

  it("GET /api/farms/search searches across farm name, farmer name, location, and crop", async () => {
    const byFarmer = await request(app).get("/api/farms/search?q=Raghavendra");
    assert.equal(byFarmer.status, 200);
    assert.equal(byFarmer.body.farms.length, 1);
    assert.equal(byFarmer.body.farms[0].farmName, "Coorg Organic Spice Estate");

    const byCrop = await request(app).get("/api/farms/search?q=Apples");
    assert.equal(byCrop.status, 200);
    assert.equal(byCrop.body.farms.length, 1);
    assert.equal(byCrop.body.farms[0].farmName, "Apple Ridge Conventional Orchard");
  });

  it("filters by farmingType, category, farmSize, state, and price range", async () => {
    const organic = await request(app).get("/api/farms?farmingType=Organic");
    assert.equal(organic.body.farms.length, 1);

    const large = await request(app).get("/api/farms?farmSize=large");
    assert.equal(large.body.farms.length, 1);
    assert.equal(large.body.farms[0]._id, himachalFarmId);

    const priceFiltered = await request(app).get(
      "/api/farms?minPrice=1000&maxPrice=2000"
    );
    assert.equal(priceFiltered.body.farms.length, 1);
    assert.equal(priceFiltered.body.farms[0]._id, coorgFarmId);

    const combined = await request(app).get(
      "/api/farms?state=Himachal%20Pradesh&category=Fresh%20Fruits&availableOnly=true"
    );
    assert.equal(combined.body.farms.length, 1);
    assert.equal(combined.body.farms[0]._id, himachalFarmId);
  });

  it("sorts by price_asc, price_desc, size_desc, and alpha", async () => {
    const alpha = await request(app).get("/api/farms?sort=alpha");
    assert.equal(alpha.body.farms[0].farmName, "Apple Ridge Conventional Orchard");

    const priceDesc = await request(app).get("/api/farms?sort=price_desc");
    assert.equal(priceDesc.body.farms[0]._id, coorgFarmId);

    const priceAsc = await request(app).get("/api/farms?sort=price_asc");
    assert.equal(priceAsc.body.farms[0]._id, himachalFarmId);
  });

  it("GET /api/farms/filters and /api/farms/categories return dynamic metadata", async () => {
    const filtersRes = await request(app).get("/api/farms/filters");
    assert.equal(filtersRes.status, 200);
    assert.ok(filtersRes.body.filters.states.includes("Karnataka"));
    assert.equal(filtersRes.body.filters.priceRange.min, 120);
    assert.equal(filtersRes.body.filters.priceRange.max, 1500);

    const catRes = await request(app).get("/api/farms/categories");
    assert.equal(catRes.status, 200);
    assert.equal(catRes.body.categories.length, 2);
  });

  it("GET /api/farms/:id allows public access to approved farms and blocks unapproved farms", async () => {
    const approvedRes = await request(app).get(`/api/farms/${coorgFarmId}`);
    assert.equal(approvedRes.status, 200);
    assert.equal(approvedRes.body.farm.availableProduce.length, 1);

    const pendingRes = await request(app).get(`/api/farms/${pendingFarmId}`);
    assert.equal(pendingRes.status, 403);
  });

  it("returns 400 on invalid query parameters", async () => {
    const badPrice = await request(app).get("/api/farms?minPrice=500&maxPrice=100");
    assert.equal(badPrice.status, 400);

    const badSort = await request(app).get("/api/farms?sort=invalid");
    assert.equal(badSort.status, 400);
  });

  it("synchronizes admin farm approval, rejection, and suspension with public search immediately", async () => {
    // 1. Pending farm is excluded from public search even if verifiedOnly=false
    const beforeApprove = await request(app).get(
      "/api/farms?verifiedOnly=false&search=Unverified%20Small%20Plot"
    );
    assert.equal(beforeApprove.status, 200);
    assert.equal(beforeApprove.body.farms.length, 0);

    // 2. Admin approves farm -> immediately appears in public search by name and location
    const approveRes = await admin.patch(`/api/admin/farms/${pendingFarmId}/approve`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.farm.verificationStatus, "Approved");

    const afterApproveByName = await request(app).get(
      "/api/farms/search?q=Unverified%20Small%20Plot"
    );
    assert.equal(afterApproveByName.status, 200);
    assert.equal(afterApproveByName.body.farms.length, 1);
    assert.equal(afterApproveByName.body.farms[0]._id, pendingFarmId);

    const afterApproveByLocation = await request(app).get(
      "/api/farms?district=Shimla"
    );
    assert.equal(afterApproveByLocation.status, 200);
    assert.equal(afterApproveByLocation.body.farms.length, 1);

    // 3. Admin suspends (deactivates) farm -> immediately hidden from public search
    const suspendRes = await admin.patch(`/api/admin/farms/${pendingFarmId}/deactivate`);
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.farm.verificationStatus, "Inactive");

    const afterSuspend = await request(app).get(
      "/api/farms/search?q=Unverified%20Small%20Plot"
    );
    assert.equal(afterSuspend.status, 200);
    assert.equal(afterSuspend.body.farms.length, 0);

    // 4. Admin rejects farm -> remains hidden from public search
    const rejectRes = await admin
      .patch(`/api/admin/farms/${pendingFarmId}/reject`)
      .send({ rejectionReason: "Incomplete boundary details provided." });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.farm.verificationStatus, "Rejected");

    const afterReject = await request(app).get(
      "/api/farms/search?q=Unverified%20Small%20Plot"
    );
    assert.equal(afterReject.status, 200);
    assert.equal(afterReject.body.farms.length, 0);
  });
});
