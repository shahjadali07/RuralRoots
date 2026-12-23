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

describe("Role-Based Tourist & Farmer Dashboards API", () => {
  const tourist = request.agent(app);
  const farmer = request.agent(app);
  const admin = request.agent(app);

  let farmId;
  let bookingId;
  let reviewId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const tReg = await tourist.post("/api/auth/register").send({
      name: "Ananya Tourist",
      email: "ananya.dash@example.in",
      phone: "+91 98450 77881",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "ananya.dash@example.in",
      otp: tReg.body.devOtp,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Harish Farmer",
      email: "harish.dash@example.in",
      phone: "+91 94481 77882",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "harish.dash@example.in",
      otp: fReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Harish Farmer",
      state: "Karnataka",
      district: "Kodagu",
      village: "Kushalnagar",
      address: "Terrace Meadow",
      pincode: "571234",
    });

    const fRes = await farmer.post("/api/farms").send({
      farmName: "Terrace Meadow Farm",
      landArea: 7,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Kushalnagar",
      address: "Terrace Meadow",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Well"],
      cultivatedCrops: ["Coffee"],
    });
    farmId = fRes.body.farm._id;
    await admin.patch(`/api/admin/farms/${farmId}/approve`);

    await farmer.post("/api/availability").send({
      farmId,
      date: "2026-12-30",
      pricePerVisitor: 600,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 8 }],
    });

    const bRes = await tourist.post("/api/bookings").send({
      farmId,
      bookingDate: "2026-12-30",
      timeSlot: "09:00 AM - 12:00 PM",
      visitors: 3,
    });
    bookingId = bRes.body.booking._id;
    await farmer
      .patch(`/api/bookings/${bookingId}/status`)
      .send({ status: "confirmed" });

    await tourist.post(`/api/farms/${farmId}/favourite`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("enforces strict RBAC between tourist and farmer dashboard endpoints", async () => {
    const unauth = await request(app).get("/api/dashboard/tourist");
    assert.equal(unauth.status, 401);

    const touristOnFarmer = await tourist.get("/api/dashboard/farmer");
    assert.equal(touristOnFarmer.status, 403);

    const farmerOnTourist = await farmer.get("/api/dashboard/tourist");
    assert.equal(farmerOnTourist.status, 403);
  });

  it("returns real MongoDB stats, wishlist, bookings, reviews and notifications for Tourist Dashboard", async () => {
    const revRes = await tourist.post("/api/dashboard/tourist/reviews").send({
      farmId,
      rating: 5,
      comment: "Wonderful organic farm hospitality and coffee walk!",
    });
    assert.equal(revRes.status, 201);
    reviewId = revRes.body.review._id;

    const dash = await tourist.get("/api/dashboard/tourist");
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stats.totalBookings, 1);
    assert.equal(dash.body.stats.confirmedBookings, 1);
    assert.equal(dash.body.stats.wishlistCount, 1);
    assert.equal(dash.body.stats.reviewsCount, 1);
    assert.ok(dash.body.notifications.length >= 1);
  });

  it("returns real MongoDB stats, bookings, earnings, reviews and notifications for Farmer Dashboard", async () => {
    const dash = await farmer.get("/api/dashboard/farmer");
    assert.equal(dash.status, 200);
    assert.equal(dash.body.stats.totalFarms, 1);
    assert.equal(dash.body.stats.approvedFarms, 1);
    assert.equal(dash.body.stats.totalBookings, 1);
    assert.equal(dash.body.stats.totalVisitors, 3);
    assert.equal(dash.body.stats.bookingEarnings, 1800);
    assert.equal(dash.body.stats.reviewsCount, 1);
    assert.equal(dash.body.stats.averageRating, 5);
    assert.equal(dash.body.transactions.length, 1);
    assert.ok(dash.body.notifications.length >= 1);

    // Tourist deletes their own review
    const delRev = await tourist.delete(
      `/api/dashboard/tourist/reviews/${reviewId}`
    );
    assert.equal(delRev.status, 200);
  });
});
