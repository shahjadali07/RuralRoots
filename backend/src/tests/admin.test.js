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

describe("Admin Dashboard, Farmer Verification & Farm Approval API", () => {
  const admin = request.agent(app);
  const farmer = request.agent(app);
  const tourist = request.agent(app);

  let farmerProfileId;
  let docId;
  let farmId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Prakash Sawant",
      email: "prakash.admin@example.in",
      phone: "+91 94481 88991",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "prakash.admin@example.in",
      otp: fReg.body.devOtp,
    });

    const tReg = await tourist.post("/api/auth/register").send({
      name: "Neha Tourist",
      email: "neha.admin@example.in",
      phone: "+91 98450 88992",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "neha.admin@example.in",
      otp: tReg.body.devOtp,
    });

    const profRes = await farmer.post("/api/farmers/profile").send({
      fullName: "Prakash Sawant",
      state: "Maharashtra",
      district: "Ratnagiri",
      village: "Pawas",
      address: "Konkan Mango Orchard",
      pincode: "415616",
    });
    farmerProfileId = profRes.body.profile._id;

    const fRes = await farmer.post("/api/farms").send({
      farmName: "Sahyadri Konkan Farm",
      landArea: 9,
      landAreaUnit: "Acre",
      state: "Maharashtra",
      district: "Ratnagiri",
      village: "Pawas",
      address: "Konkan Mango Orchard",
      soilType: "Red Laterite",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Well"],
      cultivatedCrops: ["Alphonso Mango", "Cashew"],
    });
    farmId = fRes.body.farm._id;
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("blocks non-admin access (401/403) to all admin endpoints", async () => {
    const unauth = await request(app).get("/api/admin/dashboard/stats");
    assert.equal(unauth.status, 401);

    const touristDenied = await tourist.get("/api/admin/dashboard/stats");
    assert.equal(touristDenied.status, 403);

    const farmerDenied = await farmer.get("/api/admin/farmers/verifications");
    assert.equal(farmerDenied.status, 403);
  });

  it("handles private farmer identity document upload and verification workflow", async () => {
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );

    const uploadRes = await farmer
      .post("/api/farmers/documents")
      .field("docType", "Aadhaar / Farm Deed")
      .attach("documents", pngBuffer, "aadhaar.png");
    assert.equal(uploadRes.status, 200);
    assert.equal(uploadRes.body.profile.verificationStatus, "Under Review");
    assert.equal(uploadRes.body.profile.identityDocuments.length, 1);
    docId = uploadRes.body.profile.identityDocuments[0]._id;
    const filename = uploadRes.body.profile.identityDocuments[0].filename;

    // Private document must NOT be accessible via public /uploads
    const publicCheck = await request(app).get(`/uploads/${filename}`);
    assert.equal(publicCheck.status, 404);

    // Tourist cannot preview farmer's private document
    const touristDoc = await tourist.get(
      `/api/admin/farmers/${farmerProfileId}/documents/${docId}`
    );
    assert.equal(touristDoc.status, 403);

    // Admin can preview private document
    const adminDoc = await admin.get(
      `/api/admin/farmers/${farmerProfileId}/documents/${docId}`
    );
    assert.equal(adminDoc.status, 200);

    // Admin requests additional documents
    const reqDocs = await admin
      .patch(`/api/admin/farmers/${farmerProfileId}/request-docs`)
      .send({ note: "Please upload 7/12 land extract" });
    assert.equal(reqDocs.status, 200);
    assert.equal(reqDocs.body.farmer.verificationStatus, "Under Review");

    // Reject requires mandatory reason
    const badReject = await admin
      .patch(`/api/admin/farmers/${farmerProfileId}/reject`)
      .send({ rejectionReason: "" });
    assert.equal(badReject.status, 400);

    // Admin verifies farmer
    const verifyRes = await admin.patch(
      `/api/admin/farmers/${farmerProfileId}/verify`
    );
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.farmer.verificationStatus, "Verified");

    // Suspend & reactivate farmer
    const susp = await admin
      .patch(`/api/admin/farmers/${farmerProfileId}/status`)
      .send({ action: "suspend" });
    assert.equal(susp.status, 200);
    assert.equal(susp.body.farmer.verificationStatus, "Suspended");

    const react = await admin
      .patch(`/api/admin/farmers/${farmerProfileId}/status`)
      .send({ action: "reactivate" });
    assert.equal(react.status, 200);
    assert.equal(react.body.farmer.verificationStatus, "Verified");
  });

  it("manages farm approval, modification requests, deactivation, and public visibility", async () => {
    const modRes = await admin
      .patch(`/api/admin/farms/${farmId}/request-modifications`)
      .send({ modificationNote: "Add clearer orchard photos" });
    assert.equal(modRes.status, 200);
    assert.equal(modRes.body.farm.verificationStatus, "Under Review");

    const approveRes = await admin.patch(`/api/admin/farms/${farmId}/approve`);
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.farm.verificationStatus, "Approved");

    // Visible in public exploration
    const pubVisible = await request(app).get("/api/farms");
    assert.equal(
      pubVisible.body.farms.some((f) => f._id === farmId),
      true
    );

    // Deactivate temporarily -> hidden from public exploration
    const deactRes = await admin.patch(`/api/admin/farms/${farmId}/deactivate`);
    assert.equal(deactRes.status, 200);
    assert.equal(deactRes.body.farm.verificationStatus, "Inactive");

    const pubHidden = await request(app).get("/api/farms");
    assert.equal(
      pubHidden.body.farms.some((f) => f._id === farmId),
      false
    );
  });

  it("returns real stats, tourists, bookings, analytics, and immutable activity logs", async () => {
    const [statsRes, touristsRes, bookingsRes, analyticsRes, logsRes] =
      await Promise.all([
        admin.get("/api/admin/dashboard/stats"),
        admin.get("/api/admin/tourists?search=Neha"),
        admin.get("/api/admin/bookings"),
        admin.get("/api/admin/analytics"),
        admin.get("/api/admin/activity-logs"),
      ]);

    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.body.stats.totalFarmers, 1);
    assert.equal(statsRes.body.stats.totalTourists, 1);
    assert.equal(statsRes.body.stats.totalFarms, 1);

    assert.equal(touristsRes.status, 200);
    assert.equal(touristsRes.body.tourists.length, 1);
    assert.equal(touristsRes.body.tourists[0].email, "neha.admin@example.in");

    assert.equal(bookingsRes.status, 200);
    assert.equal(analyticsRes.status, 200);
    assert.equal(logsRes.status, 200);
    assert.ok(logsRes.body.logs.length >= 5);
  });
});
