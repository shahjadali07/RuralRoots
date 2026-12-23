process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { ensureSeededAdmin } = require("../seed/seedAdmin");
const { BusinessApplication } = require("../models/BusinessApplication");
const { Notification } = require("../models/Notification");

let mongoServer;

describe("Unified Registration, Verification & Tourist Marketplace E2E", () => {
  const owner = request.agent(app);
  const otherOwner = request.agent(app);
  const tourist = request.agent(app);
  const admin = request.agent(app);

  let agriFarmId;
  let agriAppId;
  let artisanId;
  let artisanAppId;
  let dairyFarmId;
  let dairyAppId;
  let rejectedFarmId;
  let rejectedAppId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const o1 = await owner.post("/api/auth/register").send({
      name: "Vikas UnifiedHost",
      email: "vikas.unified@example.in",
      phone: "+91 94481 77001",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await owner.post("/api/auth/verify-email").send({
      email: "vikas.unified@example.in",
      otp: o1.body.devOtp,
    });

    const o2 = await otherOwner.post("/api/auth/register").send({
      name: "Other UnifiedHost",
      email: "other.unified@example.in",
      phone: "+91 94481 77002",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await otherOwner.post("/api/auth/verify-email").send({
      email: "other.unified@example.in",
      otp: o2.body.devOtp,
    });

    const t1 = await tourist.post("/api/auth/register").send({
      name: "Priya UnifiedTourist",
      email: "priya.unified@example.in",
      phone: "+91 98450 77003",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "priya.unified@example.in",
      otp: t1.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await owner.post("/api/farmers/profile").send({
      fullName: "Vikas UnifiedHost",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank Road",
      pincode: "221112",
    });
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("TEST 1 & 2 & 3: registers Agricultural, Artisan, and Dairy businesses into unified applications and approves them", async () => {
    // 1. Agricultural Farm
    const agriRes = await owner.post("/api/farms").send({
      farmName: "Kashi Organic Guava Orchard",
      businessCategory: "Agricultural Farm",
      landArea: 8,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank Road",
      soilType: "Alluvial Soil",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Borewell"],
      cultivatedCrops: ["Pink Guava", "Mango"],
    });
    assert.equal(agriRes.status, 201);
    agriFarmId = agriRes.body.farm._id;

    // 2. Handloom & Artisan ("Banarasi Silk Heritage")
    const artisanRes = await owner.post("/api/artisan-businesses").send({
      businessName: "Banarasi Silk Heritage",
      ownerName: "Vikas UnifiedHost",
      businessDescription:
        "Heritage Banarasi Katan and Organza saree weaving studio.",
      establishmentYear: 1995,
      state: "Uttar Pradesh",
      district: "Varanasi",
      villageOrCity: "Madanpura",
      address: "Lane 12, Madanpura",
      pincode: "221001",
      productCategories: ["Banarasi Saree", "Katan Silk Saree"],
      materialsUsed: ["Katan Silk", "Zari"],
      monthlyCapacity: 30,
      minPrice: 5000,
      maxPrice: 40000,
      numberOfArtisans: 7,
      workshopDescription: "Traditional jacquard pit-loom weaving workshop.",
      manufacturingProcess: "Hand-dyed silk woven on traditional pit looms.",
      yearsOfExperience: 28,
    });
    assert.equal(artisanRes.status, 201);
    artisanId = artisanRes.body.business._id;

    // 3. Dairy Farm
    const dairyRes = await owner.post("/api/farms").send({
      farmName: "Gokul A2 Gir Dairy",
      businessCategory: "Dairy Farm",
      landArea: 5,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Dairy Road",
      soilType: "Gir & Sahiwal A2 Cows",
      farmingType: "Organic",
      irrigationType: "Organic Zero-Antibiotic Dairy",
      waterSources: ["Napier Grass", "Borewell"],
      cultivatedCrops: ["A2 Cow Milk", "Bilona Ghee"],
    });
    assert.equal(dairyRes.status, 201);
    dairyFarmId = dairyRes.body.farm._id;

    // Before approval: public marketplace must be empty
    const publicBefore = await request(app).get("/api/marketplace/listings");
    assert.equal(publicBefore.status, 200);
    assert.equal(publicBefore.body.listings.length, 0);

    // Unified admin dashboard shows all 3 pending applications
    const appsRes = await admin.get("/api/admin/applications?status=pending");
    assert.equal(appsRes.status, 200);
    assert.equal(appsRes.body.applications.length, 3);
    assert.equal(appsRes.body.counts.pending, 3);

    agriAppId = appsRes.body.applications.find(
      (a) => a.businessId === agriFarmId
    )._id;
    artisanAppId = appsRes.body.applications.find(
      (a) => a.businessId === artisanId
    )._id;
    dairyAppId = appsRes.body.applications.find(
      (a) => a.businessId === dairyFarmId
    )._id;

    // Approve all 3 via unified admin API
    assert.equal(
      (await admin.patch(`/api/admin/applications/${agriAppId}/approve`)).status,
      200
    );
    assert.equal(
      (await admin.patch(`/api/admin/applications/${artisanAppId}/approve`))
        .status,
      200
    );
    assert.equal(
      (await admin.patch(`/api/admin/applications/${dairyAppId}/approve`))
        .status,
      200
    );

    // Public marketplace now exposes all 3 approved categories
    const publicAfter = await request(app).get("/api/marketplace/listings");
    assert.equal(publicAfter.status, 200);
    assert.equal(publicAfter.body.listings.length, 3);

    const artisanFilter = await request(app).get(
      "/api/marketplace/listings?category=Handloom%20%26%20Artisan%20Business"
    );
    assert.equal(artisanFilter.status, 200);
    assert.equal(artisanFilter.body.listings.length, 1);
    assert.equal(
      artisanFilter.body.listings[0].businessName,
      "Banarasi Silk Heritage"
    );

    // Dynamic details endpoint omits agricultural fields for artisan
    const artisanDetail = await request(app).get(
      `/api/marketplace/listings/${artisanId}`
    );
    assert.equal(artisanDetail.status, 200);
    assert.equal(artisanDetail.body.listing.details.soilType, undefined);
    assert.ok(
      Array.isArray(artisanDetail.body.listing.details.productCategories)
    );
  });

  it("TEST 4 & 5: handles Rejection and Request Changes with owner notification and resubmission", async () => {
    const fRes = await owner.post("/api/farms").send({
      farmName: "Bundi Fish Pond",
      businessCategory: "Fishery",
      landArea: 3,
      landAreaUnit: "Acre",
      state: "Rajasthan",
      district: "Bundi",
      village: "Talera",
      address: "Pond Road",
      soilType: "Earthen Pond Culture",
      farmingType: "Organic",
      irrigationType: "Paddle-Wheel Aerators",
      waterSources: ["Canal"],
      cultivatedCrops: ["Rohu", "Catla"],
    });
    assert.equal(fRes.status, 201);
    rejectedFarmId = fRes.body.farm._id;

    const appDoc = await BusinessApplication.findOne({
      businessModel: "Farm",
      businessId: rejectedFarmId,
    });
    rejectedAppId = appDoc._id.toString();

    // Request changes -> notifies owner
    const changesRes = await admin
      .patch(`/api/admin/applications/${rejectedAppId}/request-changes`)
      .send({ requestedChanges: "Please add water quality certification." });
    assert.equal(changesRes.status, 200);
    assert.equal(
      changesRes.body.application.verificationStatus,
      "changes_requested"
    );

    const notif = await Notification.findOne({
      relatedId: rejectedAppId,
      type: "farm",
    });
    assert.ok(notif, "Owner should receive notification for requested changes");

    // Owner updates and resubmits -> status returns to pending
    const updateRes = await owner.put(`/api/farms/${rejectedFarmId}`).send({
      farmName: "Bundi Eco Fish Pond",
    });
    assert.equal(updateRes.status, 200);

    const resubmitted = await BusinessApplication.findById(rejectedAppId);
    assert.equal(resubmitted.verificationStatus, "pending");

    // Reject with reason -> stays hidden from public marketplace
    const rejectRes = await admin
      .patch(`/api/admin/applications/${rejectedAppId}/reject`)
      .send({ rejectionReason: "Incomplete pond safety documentation." });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.application.verificationStatus, "rejected");

    const publicCheck = await request(app).get(
      `/api/marketplace/listings/${rejectedFarmId}`
    );
    assert.equal(publicCheck.status, 403);
  });

  it("TEST 7: enforces security on admin endpoints, cross-owner edits, and duplicate prevention", async () => {
    // Non-admin blocked from unified admin endpoints
    assert.equal(
      (await tourist.get("/api/admin/applications")).status,
      403
    );
    assert.equal(
      (await owner.patch(`/api/admin/applications/${artisanAppId}/approve`))
        .status,
      403
    );

    // Other owner blocked from editing owner's business
    assert.equal(
      (
        await otherOwner
          .put(`/api/artisan-businesses/${artisanId}`)
          .send({ businessName: "Tampered" })
      ).status,
      403
    );

    // Owner can view all their unified applications
    const myApps = await owner.get("/api/applications/my-applications");
    assert.equal(myApps.status, 200);
    assert.equal(myApps.body.applications.length, 4);

    // Unique index prevents duplicate BusinessApplication records
    const countForArtisan = await BusinessApplication.countDocuments({
      businessModel: "ArtisanBusiness",
      businessId: artisanId,
    });
    assert.equal(countForArtisan, 1);
  });
});
