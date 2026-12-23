const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_conv_booking_secret_1234567890";
process.env.NODE_ENV = "test";
delete process.env.GEMINI_API_KEY;

const app = require("../app");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");
const { Notification } = require("../models/Notification");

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

describe("AI-Powered Conversational Booking System", () => {
  let tourist1;
  let tourist2;
  let farmer1;
  let farm1;
  let futureDate1;
  let futureDate2;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    const d1 = new Date(Date.now() + 7 * 86400000);
    const d2 = new Date(Date.now() + 8 * 86400000);
    futureDate1 = d1.toISOString().slice(0, 10);
    futureDate2 = d2.toISOString().slice(0, 10);

    tourist1 = await createVerifiedUser({
      name: "Ananya Tourist",
      email: "ananya.cb@example.in",
      password: "Password@123",
      role: "tourist",
    });
    tourist2 = await createVerifiedUser({
      name: "Rohan Tourist",
      email: "rohan.cb@example.in",
      password: "Password@123",
      role: "tourist",
    });
    farmer1 = await createVerifiedUser({
      name: "Devika Host",
      email: "devika.cb@example.in",
      password: "Password@123",
      role: "farmer",
    });

    const fp = await FarmerProfile.create({
      userId: farmer1.user._id,
      fullName: "Devika Host",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Organic Lane",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    farm1 = await Farm.create({
      farmerId: fp._id,
      farmName: "Sarnath Organic Retreat",
      description: "Verified organic farm stay with workshops.",
      landArea: 5,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Varanasi",
        village: "Sarnath",
        address: "Sarnath Road",
      },
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip",
      waterSources: ["Well"],
      cultivatedCrops: ["Vegetables", "Marigold"],
      verificationStatus: "Approved",
    });

    await Availability.create({
      farm: farm1._id,
      farmer: fp._id,
      date: futureDate1,
      maximumCapacity: 4,
      bookedVisitors: 0,
      pricePerVisitor: 500,
      isAvailable: true,
      timeSlots: [
        {
          slotLabel: "Morning (9 AM - 12 PM)",
          maxCapacity: 4,
          bookedVisitors: 0,
          isSlotAvailable: true,
        },
      ],
    });

    await Availability.create({
      farm: farm1._id,
      farmer: fp._id,
      date: futureDate2,
      maximumCapacity: 6,
      bookedVisitors: 0,
      pricePerVisitor: 600,
      isAvailable: true,
      timeSlots: [
        {
          slotLabel: "Afternoon (2 PM - 5 PM)",
          maxCapacity: 6,
          bookedVisitors: 0,
          isSlotAvailable: true,
        },
      ],
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("handles conversational booking flow in AI chat with context memory", async () => {
    const c1 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ message: "I want to book Sarnath Organic Retreat" });
    assert.equal(c1.status, 200);
    assert.ok(c1.body.bookingContext);
    assert.equal(c1.body.bookingContext.farmId, farm1._id.toString());
    const convId = c1.body.conversationId;

    const c2 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ conversationId: convId, message: "Book it for two people" });
    assert.equal(c2.status, 200);
    assert.equal(c2.body.bookingContext.adults, 2);

    const c3 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ conversationId: convId, message: "Show available dates" });
    assert.equal(c3.status, 200);
    assert.ok(c3.body.reply.includes(futureDate1));

    const c4 = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ conversationId: convId, message: "What is the total price?" });
    assert.equal(c4.status, 200);
    assert.ok(c4.body.bookingContext.quote);
    assert.equal(c4.body.bookingContext.quote.pricing.totalAmount, 1050);
  });

  it("validates dates, capacity, explicit confirmation, and authorization", async () => {
    // Unauthenticated blocked
    const unauth = await request(app)
      .post("/api/ai/booking/confirm")
      .send({ confirm: true, farmId: farm1._id.toString() });
    assert.equal(unauth.status, 401);

    // Farmer role blocked from tourist booking
    const farmerAttempt = await request(app)
      .post("/api/ai/booking/confirm")
      .set("Cookie", farmer1.cookie)
      .send({
        confirm: true,
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 2,
      });
    assert.equal(farmerAttempt.status, 403);

    // Missing explicit confirm: true
    const noConfirm = await request(app)
      .post("/api/ai/booking/confirm")
      .set("Cookie", tourist1.cookie)
      .send({
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 2,
      });
    assert.equal(noConfirm.status, 400);

    // Past / invalid date
    const pastDate = await request(app)
      .post("/api/ai/booking/quote")
      .set("Cookie", tourist1.cookie)
      .send({
        farmId: farm1._id.toString(),
        checkInDate: "2020-01-01",
        adults: 2,
      });
    assert.equal(pastDate.status, 400);

    // Insufficient capacity (maxCapacity is 4, requesting 10)
    const overCap = await request(app)
      .post("/api/ai/booking/quote")
      .set("Cookie", tourist1.cookie)
      .send({
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 10,
      });
    assert.equal(overCap.status, 400);
  });

  it("confirms booking, prevents duplicate & overlapping reservations, sends notifications, and supports cancellation", async () => {
    const idemp = "ai-bk-unique-001";
    const res1 = await request(app)
      .post("/api/ai/booking/confirm")
      .set("Cookie", tourist1.cookie)
      .send({
        confirm: true,
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 2,
        children: 0,
        rooms: 1,
        selectedActivities: ["Vegetables"],
        specialRequests: "Vegetarian lunch",
        idempotencyKey: idemp,
      });
    assert.equal(res1.status, 201);
    const booking = res1.body.booking;
    assert.equal(booking.status, "confirmed");
    assert.equal(booking.totalAmount, 1050);

    // Duplicate idempotencyKey prevented
    const dupRes = await request(app)
      .post("/api/ai/booking/confirm")
      .set("Cookie", tourist1.cookie)
      .send({
        confirm: true,
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 2,
        idempotencyKey: idemp,
      });
    assert.equal(dupRes.status, 200);
    assert.equal(dupRes.body.duplicatePrevented, true);

    // Overlapping reservation on same date & farm prevented
    const overlapRes = await request(app)
      .post("/api/ai/booking/confirm")
      .set("Cookie", tourist1.cookie)
      .send({
        confirm: true,
        farmId: farm1._id.toString(),
        checkInDate: futureDate1,
        timeSlot: "Morning (9 AM - 12 PM)",
        adults: 1,
      });
    assert.equal(overlapRes.status, 409);

    // Farmer & Tourist notifications created
    const farmerNotifs = await Notification.find({
      recipientId: farmer1.user._id,
    }).lean();
    assert.ok(farmerNotifs.some((n) => n.title.includes(booking.bookingCode)));

    // Booking history via AI chat
    const histChat = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ message: "Show my bookings" });
    assert.equal(histChat.status, 200);
    assert.ok(histChat.body.reply.includes(booking.bookingCode));

    // Cross-user cancellation blocked
    const crossCancel = await request(app)
      .post("/api/ai/booking/cancel")
      .set("Cookie", tourist2.cookie)
      .send({ bookingId: booking._id });
    assert.equal(crossCancel.status, 403);

    // Owner cancels via AI chat -> releases capacity
    const cancelChat = await request(app)
      .post("/api/ai/chat")
      .set("Cookie", tourist1.cookie)
      .send({ message: `Cancel ${booking.bookingCode}` });
    assert.equal(cancelChat.status, 200);
    assert.ok(cancelChat.body.reply.toLowerCase().includes("cancelled"));

    const availAfterCancel = await Availability.findOne({
      farm: farm1._id,
      date: futureDate1,
    }).lean();
    assert.equal(availAfterCancel.bookedVisitors, 0);
  });

  it("prevents race-condition overbooking on concurrent booking requests", async () => {
    // futureDate2 has maxCapacity 6; two tourists concurrently request 4 spots each
    const [r1, r2] = await Promise.all([
      request(app)
        .post("/api/ai/booking/confirm")
        .set("Cookie", tourist1.cookie)
        .send({
          confirm: true,
          farmId: farm1._id.toString(),
          checkInDate: futureDate2,
          timeSlot: "Afternoon (2 PM - 5 PM)",
          adults: 4,
        }),
      request(app)
        .post("/api/ai/booking/confirm")
        .set("Cookie", tourist2.cookie)
        .send({
          confirm: true,
          farmId: farm1._id.toString(),
          checkInDate: futureDate2,
          timeSlot: "Afternoon (2 PM - 5 PM)",
          adults: 4,
        }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const availAfter = await Availability.findOne({
      farm: farm1._id,
      date: futureDate2,
    }).lean();
    assert.equal(availAfter.bookedVisitors, 4);
  });
});
