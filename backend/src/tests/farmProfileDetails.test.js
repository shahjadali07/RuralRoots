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

describe("Farm Details & Individual Farm Profile API", () => {
  const farmer = request.agent(app);
  const buyer = request.agent(app);
  const admin = request.agent(app);

  let approvedFarmId;
  let pendingFarmId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Raghavendra Gowda",
      email: "ragha.details@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "ragha.details@example.in",
      otp: fReg.body.devOtp,
    });

    const bReg = await buyer.post("/api/auth/register").send({
      name: "Ananya Buyer",
      email: "ananya.details@example.in",
      phone: "+91 98450 32109",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await buyer.post("/api/auth/verify-email").send({
      email: "ananya.details@example.in",
      otp: bReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      email: "ragha.details@example.in",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge",
      pincode: "571201",
    });

    const f1 = await farmer.post("/api/farms").send({
      farmName: "Coorg Heritage Coffee Estate",
      description: "Three-generation shade-grown Arabica and cardamom farm.",
      landArea: 14,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 42",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Natural Stream"],
      cultivatedCrops: ["Arabica Coffee", "Cardamom"],
      organicPractices: "Zero synthetic pesticides; vermicompost mulching.",
      fertilizerUsage: "Farmyard manure and jeevaamrutha",
      harvestingMethods: "Selective hand-picking",
      certifications: "India Organic NPOP",
      sustainabilityPractices: "Rainwater harvesting and shade-tree biodiversity",
    });
    approvedFarmId = f1.body.farm._id;

    const f2 = await farmer.post("/api/farms").send({
      farmName: "Pending Ridge Plot",
      landArea: 3,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 99",
      soilType: "Loamy Soil",
      farmingType: "Organic",
      irrigationType: "Rainfed",
      waterSources: ["Rainwater"],
      cultivatedCrops: ["Pepper"],
    });
    pendingFarmId = f2.body.farm._id;

    await admin.patch(`/api/admin/farms/${approvedFarmId}/approve`);

    const c1 = await farmer.post("/api/crops").send({
      farmId: approvedFarmId,
      cropName: "Shade-Grown Arabica Beans",
      category: "Spices & Plantation",
      quantity: 12,
      quantityUnit: "Quintal",
      expectedPrice: 28000,
      priceUnit: "per Quintal",
      quality: "Grade A",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-10",
      description: "Handpicked washed Arabica coffee beans.",
    });
    await admin.patch(`/api/admin/crops/${c1.body.crop._id}/approve`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("validates farmId (400) and handles missing farms (404)", async () => {
    assert.equal((await request(app).get("/api/farms/bad-id")).status, 400);
    assert.equal(
      (await request(app).get("/api/farms/000000000000000000000000")).status,
      404
    );
  });

  it("enforces approved-only visibility and protects farmer contact info from unauthenticated guests", async () => {
    const pendingRes = await buyer.get(`/api/farms/${pendingFarmId}`);
    assert.equal(pendingRes.status, 403);

    const guestRes = await request(app).get(`/api/farms/${approvedFarmId}`);
    assert.equal(guestRes.status, 200);
    assert.equal(guestRes.body.farm.farmName, "Coorg Heritage Coffee Estate");
    assert.equal(guestRes.body.farm.farmerId.mobileNumber, undefined);

    const buyerRes = await buyer.get(`/api/farms/${approvedFarmId}`);
    assert.equal(buyerRes.status, 200);
    assert.equal(buyerRes.body.farm.farmerId.mobileNumber, "+91 94481 77654");
    assert.equal(buyerRes.body.farm.isFavourited, false);
  });

  it("returns approved products via GET /api/farms/:farmId/products", async () => {
    const res = await request(app).get(`/api/farms/${approvedFarmId}/products`);
    assert.equal(res.status, 200);
    assert.equal(res.body.products.length, 1);
    assert.equal(res.body.products[0].cropName, "Shade-Grown Arabica Beans");
  });

  it("supports reviews via GET and POST /api/farms/:farmId/reviews", async () => {
    const unauth = await request(app)
      .post(`/api/farms/${approvedFarmId}/reviews`)
      .send({ rating: 5, comment: "Great organic coffee!" });
    assert.equal(unauth.status, 401);

    const createRes = await buyer
      .post(`/api/farms/${approvedFarmId}/reviews`)
      .send({ rating: 5, comment: "Fresh aroma and transparent grading." });
    assert.equal(createRes.status, 201);

    const listRes = await request(app).get(`/api/farms/${approvedFarmId}/reviews`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.reviews.length, 1);
    assert.equal(listRes.body.summary.averageRating, 5);
  });

  it("manages favourites and prevents duplicates (409)", async () => {
    const unauth = await request(app).post(
      `/api/farms/${approvedFarmId}/favourite`
    );
    assert.equal(unauth.status, 401);

    const addRes = await buyer.post(`/api/farms/${approvedFarmId}/favourite`);
    assert.equal(addRes.status, 201);
    assert.equal(addRes.body.isFavourited, true);

    const dupRes = await buyer.post(`/api/farms/${approvedFarmId}/favourite`);
    assert.equal(dupRes.status, 409);

    const delRes = await buyer.delete(`/api/farms/${approvedFarmId}/favourite`);
    assert.equal(delRes.status, 200);
    assert.equal(delRes.body.isFavourited, false);

    const delAgain = await buyer.delete(`/api/farms/${approvedFarmId}/favourite`);
    assert.equal(delAgain.status, 404);
  });

  it("allows authenticated buyers to contact the farmer via POST /api/farms/:farmId/contact", async () => {
    const unauth = await request(app)
      .post(`/api/farms/${approvedFarmId}/contact`)
      .send({ message: "Interested in 2 quintals of Arabica beans." });
    assert.equal(unauth.status, 401);

    const res = await buyer
      .post(`/api/farms/${approvedFarmId}/contact`)
      .send({ message: "Interested in 2 quintals of Arabica beans." });
    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
  });
});
