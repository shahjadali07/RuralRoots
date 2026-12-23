const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_admin_bi_secret_1234567890";
process.env.NODE_ENV = "test";

const app = require("../app");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");
const { Booking } = require("../models/Booking");
const { Payment } = require("../models/Payment");
const { FarmReview } = require("../models/FarmReview");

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

describe("Admin Analytics & Business Intelligence API", () => {
  let adminUser;
  let tourist1;
  let farmer1;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    adminUser = await createVerifiedUser({
      name: "Shajju Admin",
      email: "shajju.bi@example.in",
      password: "Password@123",
      role: "admin",
    });
    tourist1 = await createVerifiedUser({
      name: "Ananya Tourist",
      email: "ananya.bi@example.in",
      password: "Password@123",
      role: "tourist",
    });
    farmer1 = await createVerifiedUser({
      name: "Kishan Farmer",
      email: "kishan.bi@example.in",
      password: "Password@123",
      role: "farmer",
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("handles empty database cleanly and blocks unauthorized users & invalid date ranges", async () => {
    // Unauthorized
    const unauth = await request(app).get("/api/admin/analytics/overview");
    assert.equal(unauth.status, 401);

    const touristDenied = await request(app)
      .get("/api/admin/analytics/revenue")
      .set("Cookie", tourist1.cookie);
    assert.equal(touristDenied.status, 403);

    // Invalid date ranges
    const badRange = await request(app)
      .get("/api/admin/analytics/bookings?range=invalid")
      .set("Cookie", adminUser.cookie);
    assert.equal(badRange.status, 400);

    const reversedDates = await request(app)
      .get("/api/admin/analytics/overview?from=2026-12-20&to=2026-12-01")
      .set("Cookie", adminUser.cookie);
    assert.equal(reversedDates.status, 400);

    // Empty database overview & revenue
    const emptyOverview = await request(app)
      .get("/api/admin/analytics/overview")
      .set("Cookie", adminUser.cookie);
    assert.equal(emptyOverview.status, 200);
    assert.equal(emptyOverview.body.overview.totalFarms, 0);
    assert.equal(emptyOverview.body.overview.totalBookings, 0);

    const emptyRev = await request(app)
      .get("/api/admin/analytics/revenue")
      .set("Cookie", adminUser.cookie);
    assert.equal(emptyRev.status, 200);
    assert.equal(emptyRev.body.revenue.netSimulatedRevenue, 0);
  });

  it("aggregates real MongoDB overview, bookings, simulated revenue/refunds, tourists, farmers, destinations, top farms, and activities", async () => {
    const fp1 = await FarmerProfile.create({
      userId: farmer1.user._id,
      fullName: "Kishan Farmer",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Road",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    const farmApproved = await Farm.create({
      farmerId: fp1._id,
      farmName: "Kashi BI Organic Farm",
      description: "Organic farm.",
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
      cultivatedCrops: ["Marigold", "Vegetables"],
      verificationStatus: "Approved",
    });

    await Farm.create({
      farmerId: fp1._id,
      farmName: "Pending Review Farm",
      description: "Pending.",
      landArea: 3,
      landAreaUnit: "Acre",
      location: {
        state: "Uttar Pradesh",
        district: "Bhadohi",
        village: "Gopiganj",
        address: "Gopiganj",
      },
      soilType: "Alluvial",
      farmingType: "Conventional",
      irrigationType: "Canal",
      waterSources: ["Canal"],
      cultivatedCrops: ["Pulses"],
      verificationStatus: "Pending",
    });

    const futureDate = new Date(Date.now() + 5 * 86400000)
      .toISOString()
      .slice(0, 10);

    const avail = await Availability.create({
      farm: farmApproved._id,
      farmer: fp1._id,
      date: futureDate,
      maximumCapacity: 20,
      bookedVisitors: 4,
      pricePerVisitor: 500,
      isAvailable: true,
      timeSlots: [{ slotLabel: "Morning", maxCapacity: 20, bookedVisitors: 4 }],
    });

    const bk1 = await Booking.create({
      bookingCode: "BK-BI-001",
      customer: tourist1.user._id,
      farmer: fp1._id,
      farm: farmApproved._id,
      availability: avail._id,
      bookingDate: futureDate,
      timeSlot: "Morning",
      visitors: 2,
      pricePerVisitor: 500,
      totalAmount: 1000,
      status: "confirmed",
      paymentStatus: "paid",
    });

    const bk2 = await Booking.create({
      bookingCode: "BK-BI-002",
      customer: tourist1.user._id,
      farmer: fp1._id,
      farm: farmApproved._id,
      availability: avail._id,
      bookingDate: futureDate,
      timeSlot: "Morning",
      visitors: 2,
      pricePerVisitor: 500,
      totalAmount: 1000,
      status: "cancelled",
      paymentStatus: "partially_refunded",
    });

    await Payment.create({
      userId: tourist1.user._id,
      bookingId: bk1._id,
      farmerId: fp1._id,
      farmId: farmApproved._id,
      paymentReference: "PAY-BI-001",
      amount: 1000,
      currency: "INR",
      paymentMethod: "UPI",
      status: "SUCCESS",
      paidAt: new Date(),
    });

    await Payment.create({
      userId: tourist1.user._id,
      bookingId: bk2._id,
      farmerId: fp1._id,
      farmId: farmApproved._id,
      paymentReference: "PAY-BI-002",
      amount: 1000,
      currency: "INR",
      paymentMethod: "DEBIT_CARD",
      status: "REFUNDED",
      refundAmount: 500,
      refundPercentage: 50,
      refundStatus: "PARTIAL_SIMULATED",
      refundedAt: new Date(),
    });

    await Payment.create({
      userId: tourist1.user._id,
      bookingId: bk1._id,
      farmerId: fp1._id,
      farmId: farmApproved._id,
      paymentReference: "PAY-BI-FAIL",
      amount: 1000,
      currency: "INR",
      paymentMethod: "CREDIT_CARD",
      status: "FAILED",
    });

    await FarmReview.create({
      userId: tourist1.user._id,
      reviewerName: "Ananya Tourist",
      farmId: farmApproved._id,
      bookingId: bk1._id,
      rating: 5,
      comment: "Wonderful stay!",
    });

    // Trigger lightweight search analytics
    await request(app).get("/api/farms?search=Varanasi&district=Varanasi");
    await new Promise((r) => setTimeout(r, 50));

    // 1) Overview
    const ov = await request(app)
      .get("/api/admin/analytics/overview?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(ov.status, 200);
    assert.equal(ov.body.overview.totalFarms, 2);
    assert.equal(ov.body.overview.verifiedFarms, 1);
    assert.equal(ov.body.overview.pendingFarms, 1);
    assert.equal(ov.body.overview.confirmedBookings, 1);
    assert.equal(ov.body.overview.cancelledBookings, 1);

    // 2) Bookings
    const bkRes = await request(app)
      .get("/api/admin/analytics/bookings?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(bkRes.status, 200);
    assert.equal(bkRes.body.bookings.totalInRange, 2);
    assert.ok(bkRes.body.bookings.dailyTrends.length >= 1);

    // 3) Revenue (Simulated)
    const revRes = await request(app)
      .get("/api/admin/analytics/revenue?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(revRes.status, 200);
    assert.equal(revRes.body.revenue.isDemo, true);
    assert.equal(revRes.body.revenue.totalSimulatedPaid, 2000);
    assert.equal(revRes.body.revenue.totalRefundedAmount, 500);
    assert.equal(revRes.body.revenue.netSimulatedRevenue, 1500);
    assert.equal(revRes.body.revenue.failedCount, 1);

    // 4) Users (Repeat tourist)
    const usrRes = await request(app)
      .get("/api/admin/analytics/users?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(usrRes.status, 200);
    assert.equal(usrRes.body.users.activeTourists, 1);
    assert.equal(usrRes.body.users.repeatTourists, 1);

    // 5) Farmers
    const frmRes = await request(app)
      .get("/api/admin/analytics/farmers?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(frmRes.status, 200);
    assert.equal(frmRes.body.farmers.verifiedFarmers, 1);
    assert.equal(frmRes.body.farmers.averagePlatformRating, 5);

    // 6) Destinations
    const dstRes = await request(app)
      .get("/api/admin/analytics/destinations?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(dstRes.status, 200);
    assert.ok(dstRes.body.destinations.mostBookedDestinations.length >= 1);
    assert.ok(dstRes.body.destinations.mostSearchedDestinations.length >= 1);

    // 7) Top Farms
    const topRes = await request(app)
      .get("/api/admin/analytics/top-farms?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(topRes.status, 200);
    assert.equal(topRes.body.topFarms.topFarms[0].farmName, "Kashi BI Organic Farm");

    // 8) Recent Activities
    const actRes = await request(app)
      .get("/api/admin/analytics/activities?range=30d")
      .set("Cookie", adminUser.cookie);
    assert.equal(actRes.status, 200);
    assert.ok(actRes.body.activities.length >= 4);
  });
});
