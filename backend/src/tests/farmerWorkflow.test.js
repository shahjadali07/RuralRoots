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

describe("Farmer Registration, Farm Listing, Crop Listing & Admin Verification", () => {
  const farmer1Agent = request.agent(app);
  const farmer2Agent = request.agent(app);
  const touristAgent = request.agent(app);
  const adminAgent = request.agent(app);

  let farmer1FarmId;
  let farmer1CropId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const r1 = await farmer1Agent.post("/api/auth/register").send({
      name: "Raghavendra Gowda",
      email: "raghavendra.farm@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    assert.equal(r1.status, 201, JSON.stringify(r1.body));
    await farmer1Agent.post("/api/auth/verify-email").send({
      email: "raghavendra.farm@example.in",
      otp: r1.body.devOtp,
    });

    const r2 = await farmer2Agent.post("/api/auth/register").send({
      name: "Devika Chauhan",
      email: "devika.farm@example.in",
      phone: "+91 94180 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    assert.equal(r2.status, 201, JSON.stringify(r2.body));
    await farmer2Agent.post("/api/auth/verify-email").send({
      email: "devika.farm@example.in",
      otp: r2.body.devOtp,
    });

    const r3 = await touristAgent.post("/api/auth/register").send({
      name: "Ananya Tourist",
      email: "ananya.buyer@example.in",
      phone: "+91 98450 32109",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    assert.equal(r3.status, 201, JSON.stringify(r3.body));
    await touristAgent.post("/api/auth/verify-email").send({
      email: "ananya.buyer@example.in",
      otp: r3.body.devOtp,
    });

    const r4 = await adminAgent.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
    assert.equal(r4.status, 200, JSON.stringify(r4.body));
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("creates and updates a farmer profile, preventing duplicates and blocking non-farmers", async () => {
    const blocked = await touristAgent.post("/api/farmers/profile").send({
      fullName: "Tourist",
      mobileNumber: "+91 98450 32109",
      state: "Karnataka",
      district: "Bengaluru",
      village: "Indiranagar",
      address: "12th Main",
      pincode: "560038",
    });
    assert.equal(blocked.status, 403);

    const createRes = await farmer1Agent.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      mobileNumber: "+91 94481 77654",
      email: "raghavendra.farm@example.in",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Hilltop Coffee Estate Road",
      pincode: "571201",
    });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.profile.profileCompleted, true);

    // Duplicate profile blocked
    const dupRes = await farmer1Agent.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      mobileNumber: "+91 94481 77654",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Hilltop Coffee Estate Road",
      pincode: "571201",
    });
    assert.equal(dupRes.status, 400);

    // Update works
    const updateRes = await farmer1Agent.put("/api/farmers/profile").send({
      fullName: "Raghavendra K. Gowda",
      mobileNumber: "+91 94481 77654",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Hilltop Coffee Estate Road, Block 2",
      pincode: "571201",
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.profile.fullName, "Raghavendra K. Gowda");
  });

  it("registers farms with image upload and enforces strict farmer ownership", async () => {
    // Fake 1x1 PNG buffer
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );

    const farmRes = await farmer1Agent
      .post("/api/farms")
      .field("farmName", "Misty Cardamom Estate")
      .field("landArea", "12.5")
      .field("landAreaUnit", "Acre")
      .field("state", "Karnataka")
      .field("district", "Kodagu")
      .field("village", "Madikeri")
      .field("address", "Survey 42, Misty Ridge")
      .field("soilType", "Red Loamy")
      .field("irrigationType", "Drip Irrigation")
      .field("waterSources", "Borewell, Natural Stream")
      .field("cultivatedCrops", "Arabica Coffee, Cardamom, Black Pepper")
      .attach("farmImages", pngBuffer, "farm.png");

    assert.equal(farmRes.status, 201);
    assert.equal(farmRes.body.farm.verificationStatus, "Pending");
    assert.equal(farmRes.body.farm.farmImages.length, 1);
    farmer1FarmId = farmRes.body.farm._id;

    // Farmer 2 completes profile and tries to edit Farmer 1's farm -> 403
    await farmer2Agent.post("/api/farmers/profile").send({
      fullName: "Devika Chauhan",
      mobileNumber: "+91 94180 11223",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Orchard Lane",
      pincode: "175123",
    });

    const hijackEdit = await farmer2Agent
      .put(`/api/farms/${farmer1FarmId}`)
      .send({ farmName: "Stolen Farm" });
    assert.equal(hijackEdit.status, 403);

    const hijackDelete = await farmer2Agent.delete(
      `/api/farms/${farmer1FarmId}`
    );
    assert.equal(hijackDelete.status, 403);
  });

  it("creates crop listings, prevents self-approval, and restricts unapproved crops from buyers", async () => {
    const cropRes = await farmer1Agent.post("/api/crops").send({
      farmId: farmer1FarmId,
      cropName: "Shade-Grown Arabica Coffee",
      category: "Spices & Plantation",
      quantity: 25,
      quantityUnit: "Quintal",
      expectedPrice: 28000,
      priceUnit: "per Quintal",
      quality: "Grade A",
      harvestDate: "2026-12-10",
      availabilityDate: "2026-12-25",
      description: "Sun-dried single-estate Arabica beans harvested by hand.",
      listingStatus: "Pending Approval",
    });
    assert.equal(cropRes.status, 201);
    assert.equal(cropRes.body.crop.listingStatus, "Pending Approval");
    farmer1CropId = cropRes.body.crop._id;

    // Buyer cannot see unapproved crop in marketplace or by ID
    const marketBefore = await request(app).get("/api/crops/marketplace");
    assert.equal(marketBefore.status, 200);
    assert.equal(marketBefore.body.crops.length, 0);

    const buyerDirect = await touristAgent.get(`/api/crops/${farmer1CropId}`);
    assert.equal(buyerDirect.status, 403);

    // Farmer cannot approve own farm or crop
    const selfApprove = await farmer1Agent.patch(
      `/api/admin/crops/${farmer1CropId}/approve`
    );
    assert.equal(selfApprove.status, 403);
  });

  it("allows admin to approve farms and crops, and reject with reason", async () => {
    const pendingFarms = await adminAgent.get("/api/admin/farms/pending");
    assert.equal(pendingFarms.status, 200);
    assert.equal(pendingFarms.body.farms.length, 1);

    const approveFarm = await adminAgent.patch(
      `/api/admin/farms/${farmer1FarmId}/approve`
    );
    assert.equal(approveFarm.status, 200);
    assert.equal(approveFarm.body.farm.verificationStatus, "Approved");

    const approveCrop = await adminAgent.patch(
      `/api/admin/crops/${farmer1CropId}/approve`
    );
    assert.equal(approveCrop.status, 200);
    assert.equal(approveCrop.body.crop.listingStatus, "Approved");

    // Approved crop now appears in public marketplace
    const marketAfter = await request(app).get("/api/crops/marketplace");
    assert.equal(marketAfter.status, 200);
    assert.equal(marketAfter.body.crops.length, 1);

    // Reject with reason
    const rejectCrop = await adminAgent
      .patch(`/api/admin/crops/${farmer1CropId}/reject`)
      .send({ rejectionReason: "Please upload clearer harvest batch photos." });
    assert.equal(rejectCrop.status, 200);
    assert.equal(rejectCrop.body.crop.listingStatus, "Rejected");
    assert.equal(
      rejectCrop.body.crop.rejectionReason,
      "Please upload clearer harvest batch photos."
    );
  });
});
