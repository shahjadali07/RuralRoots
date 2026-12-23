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

describe("Booking & Availability Management API", () => {
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const customer1 = request.agent(app);
  const customer2 = request.agent(app);
  const admin = request.agent(app);

  let farmId;
  let availId;
  let blockedAvailId;
  let booking1Id;
  let booking2Id;
  let booking3Id;

  const openDate = "2026-12-28";
  const blockedDate = "2026-12-29";
  const slotMorning = "09:00 AM - 12:00 PM";

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Bopanna Host",
      email: "bopanna.book@example.in",
      phone: "+91 94481 33441",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "bopanna.book@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Other Host",
      email: "other.book@example.in",
      phone: "+91 94481 33442",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "other.book@example.in",
      otp: f2Reg.body.devOtp,
    });

    const c1Reg = await customer1.post("/api/auth/register").send({
      name: "Riya Guest",
      email: "riya.book@example.in",
      phone: "+91 98450 22331",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await customer1.post("/api/auth/verify-email").send({
      email: "riya.book@example.in",
      otp: c1Reg.body.devOtp,
    });

    const c2Reg = await customer2.post("/api/auth/register").send({
      name: "Kabir Guest",
      email: "kabir.book@example.in",
      phone: "+91 98450 22332",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await customer2.post("/api/auth/verify-email").send({
      email: "kabir.book@example.in",
      otp: c2Reg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Bopanna Host",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Estate",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Other Host",
      state: "Kerala",
      district: "Wayanad",
      village: "Meppadi",
      address: "Spice Estate",
      pincode: "673577",
    });

    const fRes = await farmer1.post("/api/farms").send({
      farmName: "Misty Ridge Farmstay",
      landArea: 10,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Estate",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Coffee"],
    });
    farmId = fRes.body.farm._id;
    await admin.patch(`/api/admin/farms/${farmId}/approve`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("configures availability for owned farm and blocks non-owner farmers (403)", async () => {
    const hijack = await farmer2.post("/api/availability").send({
      farmId,
      date: openDate,
      pricePerVisitor: 750,
      timeSlots: [{ slotLabel: slotMorning, maxCapacity: 6 }],
    });
    assert.equal(hijack.status, 403);

    const res = await farmer1.post("/api/availability").send({
      farmId,
      date: openDate,
      pricePerVisitor: 750,
      isAvailable: true,
      timeSlots: [
        {
          slotLabel: slotMorning,
          startTime: "09:00",
          endTime: "12:00",
          maxCapacity: 6,
        },
      ],
    });
    assert.equal(res.status, 201);
    availId = res.body.availability._id;

    // Blocked date
    const blocked = await farmer1.post("/api/availability").send({
      farmId,
      date: blockedDate,
      pricePerVisitor: 750,
      isAvailable: false,
      blockReason: "Family harvest festival",
      timeSlots: [{ slotLabel: slotMorning, maxCapacity: 6 }],
    });
    assert.equal(blocked.status, 201);
    blockedAvailId = blocked.body.availability._id;
  });

  it("creates pending booking without consuming capacity, rejects unavailable dates and invalid payloads", async () => {
    // Unavailable date
    const unavail = await customer1.post("/api/bookings").send({
      farmId,
      bookingDate: blockedDate,
      timeSlot: slotMorning,
      visitors: 2,
    });
    assert.equal(unavail.status, 400);

    // Invalid visitor count
    const invalid = await customer1.post("/api/bookings").send({
      farmId,
      bookingDate: openDate,
      timeSlot: slotMorning,
      visitors: 0,
    });
    assert.equal(invalid.status, 400);

    // Valid booking request for 4 visitors (total = 4 * 750 = 3000)
    const ok1 = await customer1.post("/api/bookings").send({
      farmId,
      bookingDate: openDate,
      timeSlot: slotMorning,
      visitors: 4,
      notes: "Looking forward to the coffee walk",
    });
    assert.equal(ok1.status, 201);
    assert.equal(ok1.body.booking.status, "pending");
    assert.equal(ok1.body.booking.totalAmount, 3000);
    booking1Id = ok1.body.booking._id;

    // Pending booking must NOT consume capacity yet
    const checkAvail = await request(app).get(`/api/availability/${farmId}`);
    const slotAfterPending = checkAvail.body.availability
      .find((a) => a._id === availId)
      .timeSlots.find((s) => s.slotLabel === slotMorning);
    assert.equal(slotAfterPending.bookedVisitors, 0);

    // Second concurrent/overlapping request for 4 visitors (also pending while 0 confirmed)
    const ok2 = await customer2.post("/api/bookings").send({
      farmId,
      bookingDate: openDate,
      timeSlot: slotMorning,
      visitors: 4,
    });
    assert.equal(ok2.status, 201);
    booking2Id = ok2.body.booking._id;

    // Third request for 2 visitors (will later be rejected)
    const ok3 = await customer2.post("/api/bookings").send({
      farmId,
      bookingDate: openDate,
      timeSlot: slotMorning,
      visitors: 2,
    });
    assert.equal(ok3.status, 201);
    booking3Id = ok3.body.booking._id;
  });

  it("reserves capacity on confirmation, prevents overbooking on second confirmation, and handles rejection", async () => {
    // Non-owner farmer cannot approve
    const forbiddenApprove = await farmer2
      .patch(`/api/bookings/${booking1Id}/status`)
      .send({ status: "confirmed" });
    assert.equal(forbiddenApprove.status, 403);

    // Farmer1 confirms booking1 (4 of 6 spots reserved)
    const confirm1 = await farmer1
      .patch(`/api/bookings/${booking1Id}/status`)
      .send({ status: "confirmed" });
    assert.equal(confirm1.status, 200);
    assert.equal(confirm1.body.booking.status, "confirmed");

    // Confirming booking2 (4 visitors) would total 8 > 6 -> 409 Conflict!
    const confirm2 = await farmer1
      .patch(`/api/bookings/${booking2Id}/status`)
      .send({ status: "confirmed" });
    assert.equal(confirm2.status, 409);

    // Rejecting booking3 does not consume capacity
    const reject3 = await farmer1
      .patch(`/api/bookings/${booking3Id}/status`)
      .send({ status: "rejected", rejectionReason: "Slot almost full" });
    assert.equal(reject3.status, 200);
    assert.equal(reject3.body.booking.status, "rejected");

    const checkAvail = await request(app).get(`/api/availability/${farmId}`);
    const slotAfterConfirm = checkAvail.body.availability
      .find((a) => a._id === availId)
      .timeSlots.find((s) => s.slotLabel === slotMorning);
    assert.equal(slotAfterConfirm.bookedVisitors, 4);
  });

  it("enforces unauthorized booking access and restores capacity when customer cancels confirmed booking", async () => {
    // Customer2 cannot view or cancel Customer1's booking
    const unauthView = await customer2.get(`/api/bookings/${booking1Id}`);
    assert.equal(unauthView.status, 403);

    const unauthCancel = await customer2
      .patch(`/api/bookings/${booking1Id}/cancel`)
      .send({ cancellationReason: "Not mine" });
    assert.equal(unauthCancel.status, 403);

    // Customer1 cancels confirmed booking1 -> restores 4 spots back to 0
    const cancelRes = await customer1
      .patch(`/api/bookings/${booking1Id}/cancel`)
      .send({ cancellationReason: "Travel plan changed" });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.booking.status, "cancelled");

    const checkAvail = await request(app).get(`/api/availability/${farmId}`);
    const slotAfterCancel = checkAvail.body.availability
      .find((a) => a._id === availId)
      .timeSlots.find((s) => s.slotLabel === slotMorning);
    assert.equal(slotAfterCancel.bookedVisitors, 0);

    // Farmer can delete blocked availability with 0 bookings
    const delRes = await farmer1.delete(`/api/availability/${blockedAvailId}`);
    assert.equal(delRes.status, 200);
  });
});
