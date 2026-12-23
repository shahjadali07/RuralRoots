const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_mock_payment_secret_1234567890";
process.env.NODE_ENV = "test";

const app = require("../app");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");
const { Booking } = require("../models/Booking");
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

describe("Mock Payment System (DEMO MODE) API", () => {
  let tourist1;
  let tourist2;
  let farmer1;
  let farm1;
  let avail1;
  let booking1;
  let booking2;

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    tourist1 = await createVerifiedUser({
      name: "Aarav Tourist",
      email: "aarav.pay@example.in",
      password: "Password@123",
      role: "tourist",
    });
    tourist2 = await createVerifiedUser({
      name: "Neha Tourist",
      email: "neha.pay@example.in",
      password: "Password@123",
      role: "tourist",
    });
    farmer1 = await createVerifiedUser({
      name: "Kishan Host",
      email: "kishan.pay@example.in",
      password: "Password@123",
      role: "farmer",
    });

    const fp = await FarmerProfile.create({
      userId: farmer1.user._id,
      fullName: "Kishan Host",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Organic Road",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    farm1 = await Farm.create({
      farmerId: fp._id,
      farmName: "Sarnath Heritage Farm",
      description: "Organic farm stay.",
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
      cultivatedCrops: ["Vegetables"],
      verificationStatus: "Approved",
    });

    const futureDate = new Date(Date.now() + 6 * 86400000)
      .toISOString()
      .slice(0, 10);

    avail1 = await Availability.create({
      farm: farm1._id,
      farmer: fp._id,
      date: futureDate,
      maximumCapacity: 6,
      bookedVisitors: 0,
      pricePerVisitor: 800,
      isAvailable: true,
      timeSlots: [
        {
          slotLabel: "Morning (9 AM - 12 PM)",
          maxCapacity: 6,
          bookedVisitors: 0,
          isSlotAvailable: true,
        },
      ],
    });

    booking1 = await Booking.create({
      bookingCode: "BK-20261221-PAY001",
      customer: tourist1.user._id,
      farmer: fp._id,
      farm: farm1._id,
      availability: avail1._id,
      bookingDate: futureDate,
      timeSlot: "Morning (9 AM - 12 PM)",
      visitors: 2,
      pricePerVisitor: 800,
      totalAmount: 1600,
      status: "pending",
    });

    booking2 = await Booking.create({
      bookingCode: "BK-20261221-PAY002",
      customer: tourist1.user._id,
      farmer: fp._id,
      farm: farm1._id,
      availability: avail1._id,
      bookingDate: futureDate,
      timeSlot: "Morning (9 AM - 12 PM)",
      visitors: 2,
      pricePerVisitor: 800,
      totalAmount: 1600,
      status: "pending",
    });
  });

  after(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  it("validates booking, authorization, and tampered payment amounts", async () => {
    const unauth = await request(app)
      .post("/api/payments/create")
      .send({ bookingId: booking1._id, paymentMethod: "UPI" });
    assert.equal(unauth.status, 401);

    const invalidBooking = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({ bookingId: "bad-id", paymentMethod: "UPI" });
    assert.equal(invalidBooking.status, 400);

    const crossUser = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist2.cookie)
      .send({ bookingId: booking1._id.toString(), paymentMethod: "UPI" });
    assert.equal(crossUser.status, 403);

    const tamperedAmount = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({
        bookingId: booking1._id.toString(),
        paymentMethod: "UPI",
        amount: 10,
      });
    assert.equal(tamperedAmount.status, 400);
  });

  it("handles FAILED and CANCELLED simulations without confirming booking", async () => {
    // 1) FAILED simulation
    const pFail = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({ bookingId: booking1._id.toString(), paymentMethod: "DEBIT_CARD" });
    assert.equal(pFail.status, 201);
    const failId = pFail.body.payment._id;

    const procFail = await request(app)
      .post(`/api/payments/${failId}/process`)
      .set("Cookie", tourist1.cookie)
      .send({ outcome: "FAILED" });
    assert.equal(procFail.status, 200);
    assert.equal(procFail.body.payment.status, "FAILED");
    assert.equal(procFail.body.booking.status, "pending");

    // Receipt blocked for FAILED payment
    const noReceipt = await request(app)
      .get(`/api/payments/${failId}/receipt`)
      .set("Cookie", tourist1.cookie);
    assert.equal(noReceipt.status, 400);

    // Refund blocked for FAILED payment
    const badRefund = await request(app)
      .post(`/api/payments/${failId}/refund`)
      .set("Cookie", tourist1.cookie);
    assert.equal(badRefund.status, 400);

    // 2) CANCELLED simulation
    const pCancel = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({ bookingId: booking1._id.toString(), paymentMethod: "NET_BANKING" });
    assert.equal(pCancel.status, 201);
    const cancelId = pCancel.body.payment._id;

    const procCancel = await request(app)
      .post(`/api/payments/${cancelId}/process`)
      .set("Cookie", tourist1.cookie)
      .send({ outcome: "CANCELLED" });
    assert.equal(procCancel.status, 200);
    assert.equal(procCancel.body.payment.status, "CANCELLED");
    assert.equal(procCancel.body.booking.status, "pending");
  });

  it("confirms booking on SUCCESS, prevents duplicate processing, generates PDF receipt, and handles refund", async () => {
    const createRes = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({ bookingId: booking2._id.toString(), paymentMethod: "CREDIT_CARD" });
    assert.equal(createRes.status, 201);
    const payId = createRes.body.payment._id;
    assert.equal(createRes.body.payment.amount, 1600);

    const successRes = await request(app)
      .post(`/api/payments/${payId}/process`)
      .set("Cookie", tourist1.cookie)
      .send({ outcome: "SUCCESS" });
    assert.equal(successRes.status, 200);
    assert.equal(successRes.body.payment.status, "SUCCESS");
    assert.equal(successRes.body.booking.status, "confirmed");
    assert.equal(successRes.body.booking.paymentStatus, "paid");

    // Availability reserved
    const availAfter = await Availability.findById(avail1._id).lean();
    assert.equal(availAfter.bookedVisitors, 2);

    // Duplicate processing prevented (409)
    const dupProc = await request(app)
      .post(`/api/payments/${payId}/process`)
      .set("Cookie", tourist1.cookie)
      .send({ outcome: "SUCCESS" });
    assert.equal(dupProc.status, 409);

    // Farmer & Tourist notifications sent
    const farmerNotifs = await Notification.find({
      recipientId: farmer1.user._id,
    }).lean();
    assert.ok(farmerNotifs.some((n) => n.title.includes(booking2.bookingCode)));

    // PDF Receipt generated for SUCCESS
    const receiptRes = await request(app)
      .get(`/api/payments/${payId}/receipt`)
      .set("Cookie", tourist1.cookie);
    assert.equal(receiptRes.status, 200);
    assert.match(receiptRes.headers["content-type"], /application\/pdf/);
    assert.ok(receiptRes.body.toString("utf8").startsWith("%PDF-1.4"));

    // Access control on payment history & detail
    const crossDetail = await request(app)
      .get(`/api/payments/${payId}`)
      .set("Cookie", tourist2.cookie);
    assert.equal(crossDetail.status, 403);

    const myPayments = await request(app)
      .get("/api/payments/my-payments")
      .set("Cookie", tourist1.cookie);
    assert.equal(myPayments.status, 200);
    assert.equal(myPayments.body.payments.length >= 3, true);

    // Farmer simulated earnings overview
    const earningsRes = await request(app)
      .get("/api/payments/farmer-earnings")
      .set("Cookie", farmer1.cookie);
    assert.equal(earningsRes.status, 200);
    assert.equal(earningsRes.body.earnings.isDemo, true);
    assert.equal(earningsRes.body.earnings.totalConfirmedValue, 1600);
    assert.equal(earningsRes.body.earnings.paidBookingsCount, 1);

    // Refund eligible SUCCESS payment -> cancels booking & releases capacity
    const refundRes = await request(app)
      .post(`/api/payments/${payId}/refund`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Plans changed" });
    assert.equal(refundRes.status, 200);
    assert.equal(refundRes.body.payment.status, "REFUNDED");
    assert.equal(refundRes.body.booking.status, "cancelled");

    const availAfterRefund = await Availability.findById(avail1._id).lean();
    assert.equal(availAfterRefund.bookedVisitors, 0);

    // Duplicate refund prevented (409)
    const dupRefund = await request(app)
      .post(`/api/payments/${payId}/refund`)
      .set("Cookie", tourist1.cookie);
    assert.equal(dupRefund.status, 409);

    // Admin transactions overview + refund request/approval workflow
    const adminUser = await createVerifiedUser({
      name: "Admin Pay",
      email: "admin.pay@example.in",
      password: "Password@123",
      role: "admin",
    });

    const nonAdminAll = await request(app)
      .get("/api/payments/admin/all")
      .set("Cookie", tourist1.cookie);
    assert.equal(nonAdminAll.status, 403);

    const adminAll = await request(app)
      .get("/api/payments/admin/all")
      .set("Cookie", adminUser.cookie);
    assert.equal(adminAll.status, 200);
    assert.equal(adminAll.body.summary.totalTransactions >= 3, true);
    assert.equal(adminAll.body.summary.failedCount >= 1, true);
    assert.equal(adminAll.body.summary.refundedCount >= 1, true);

    // Tourist submits refund request -> Admin approves
    const bk3 = await Booking.create({
      bookingCode: "BK-20261221-PAY003",
      customer: tourist1.user._id,
      farmer: booking2.farmer,
      farm: booking2.farm,
      availability: avail1._id,
      bookingDate: booking2.bookingDate,
      timeSlot: booking2.timeSlot,
      visitors: 1,
      pricePerVisitor: 800,
      totalAmount: 800,
      status: "pending",
    });
    const p3Create = await request(app)
      .post("/api/payments/create")
      .set("Cookie", tourist1.cookie)
      .send({ bookingId: bk3._id.toString(), paymentMethod: "UPI" });
    assert.equal(p3Create.status, 201);
    const p3Id = p3Create.body.payment._id;
    await request(app)
      .post(`/api/payments/${p3Id}/process`)
      .set("Cookie", tourist1.cookie)
      .send({ outcome: "SUCCESS" });

    const reqRefund = await request(app)
      .post(`/api/payments/${p3Id}/request-refund`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Need to reschedule" });
    assert.equal(reqRefund.status, 200);
    assert.equal(reqRefund.body.payment.refundRequestStatus, "REQUESTED");

    const adminApproveRefund = await request(app)
      .patch(`/api/payments/${p3Id}/refund-decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "APPROVE", decisionReason: "Approved in demo" });
    assert.equal(adminApproveRefund.status, 200);
    assert.equal(adminApproveRefund.body.payment.status, "REFUNDED");
    assert.equal(adminApproveRefund.body.payment.refundRequestStatus, "APPROVED");
  });
});
