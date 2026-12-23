const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

process.env.JWT_SECRET =
  process.env.JWT_SECRET || "ruralroots_lifecycle_secret_1234567890";
process.env.NODE_ENV = "test";

const app = require("../app");
const { User } = require("../models/User");
const { FarmerProfile } = require("../models/FarmerProfile");
const { Farm } = require("../models/Farm");
const { Availability } = require("../models/Availability");
const { Booking } = require("../models/Booking");
const { Payment } = require("../models/Payment");
const { Notification } = require("../models/Notification");
const { assertValidTransition } = require("../services/lifecycleService");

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

function addDaysYmd(days) {
  return new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);
}

describe("Cancellation, Refund Management & Booking Lifecycle API", () => {
  let tourist1;
  let tourist2;
  let farmer1;
  let farmer2;
  let adminUser;
  let farm1;
  let availFar; // +12 days (100% refund)
  let availMid; // +5 days (50% refund)
  let availNear; // +1 day (0% refund)
  let availMod; // +15 days (for modification)

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    tourist1 = await createVerifiedUser({
      name: "Diya Tourist",
      email: "diya.lc@example.in",
      password: "Password@123",
      role: "tourist",
    });
    tourist2 = await createVerifiedUser({
      name: "Kabir Tourist",
      email: "kabir.lc@example.in",
      password: "Password@123",
      role: "tourist",
    });
    farmer1 = await createVerifiedUser({
      name: "Raghav Host",
      email: "raghav.lc@example.in",
      password: "Password@123",
      role: "farmer",
    });
    farmer2 = await createVerifiedUser({
      name: "Other Host",
      email: "other.lc@example.in",
      password: "Password@123",
      role: "farmer",
    });
    adminUser = await createVerifiedUser({
      name: "Shajju Admin",
      email: "shajju.lc@example.in",
      password: "Password@123",
      role: "admin",
    });

    const fp1 = await FarmerProfile.create({
      userId: farmer1.user._id,
      fullName: "Raghav Host",
      mobileNumber: "+919876543210",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Farm",
      pincode: "221007",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    await FarmerProfile.create({
      userId: farmer2.user._id,
      fullName: "Other Host",
      mobileNumber: "+919876543211",
      state: "Kerala",
      district: "Wayanad",
      village: "Kalpetta",
      address: "Hill Road",
      pincode: "673121",
      verificationStatus: "Verified",
      profileCompleted: true,
    });

    farm1 = await Farm.create({
      farmerId: fp1._id,
      farmName: "Kashi Lifecycle Farm",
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

    const makeAvail = (dateStr, price = 1000) =>
      Availability.create({
        farm: farm1._id,
        farmer: fp1._id,
        date: dateStr,
        maximumCapacity: 8,
        bookedVisitors: 2,
        pricePerVisitor: price,
        isAvailable: true,
        timeSlots: [
          {
            slotLabel: "Morning",
            maxCapacity: 8,
            bookedVisitors: 2,
            isSlotAvailable: true,
          },
        ],
      });

    availFar = await makeAvail(addDaysYmd(12), 1000);
    availMid = await makeAvail(addDaysYmd(5), 1000);
    availNear = await makeAvail(addDaysYmd(1), 1000);
    availMod = await Availability.create({
      farm: farm1._id,
      farmer: fp1._id,
      date: addDaysYmd(15),
      maximumCapacity: 8,
      bookedVisitors: 0,
      pricePerVisitor: 1200,
      isAvailable: true,
      timeSlots: [
        {
          slotLabel: "Morning",
          maxCapacity: 8,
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

  async function createPaidBooking(availDoc, suffix) {
    const bk = await Booking.create({
      bookingCode: `BK-LC-${suffix}`,
      customer: tourist1.user._id,
      farmer: availDoc.farmer,
      farm: availDoc.farm,
      availability: availDoc._id,
      bookingDate: availDoc.date,
      timeSlot: "Morning",
      visitors: 2,
      pricePerVisitor: availDoc.pricePerVisitor,
      totalAmount: availDoc.pricePerVisitor * 2,
      status: "confirmed",
      paymentStatus: "paid",
    });
    const pay = await Payment.create({
      userId: tourist1.user._id,
      bookingId: bk._id,
      farmerId: availDoc.farmer,
      farmId: availDoc.farm,
      paymentReference: `PAY-LC-${suffix}`,
      amount: bk.totalAmount,
      currency: "INR",
      paymentMethod: "UPI",
      status: "SUCCESS",
      paidAt: new Date(),
    });
    return { bk, pay };
  }

  it("enforces valid lifecycle transitions and blocks ineligible or unauthorized cancellations", async () => {
    assert.throws(() => assertValidTransition("COMPLETED", "CANCELLED"), /Invalid booking lifecycle transition/);

    const { bk } = await createPaidBooking(availFar, "001");

    // Unauthorized tourist blocked
    const unauth = await request(app)
      .post(`/api/bookings/${bk._id}/request-cancellation`)
      .set("Cookie", tourist2.cookie)
      .send({ reason: "Change of plans" });
    assert.equal(unauth.status, 403);

    // Non-owning farmer blocked
    const wrongFarmer = await request(app)
      .post(`/api/bookings/${bk._id}/farmer-cancellation`)
      .set("Cookie", farmer2.cookie)
      .send({ reason: "Weather issue" });
    assert.equal(wrongFarmer.status, 403);

    // Completed booking ineligible
    const completedBk = await Booking.create({
      bookingCode: "BK-LC-DONE",
      customer: tourist1.user._id,
      farmer: availFar.farmer,
      farm: availFar.farm,
      availability: availFar._id,
      bookingDate: availFar.date,
      timeSlot: "Morning",
      visitors: 1,
      pricePerVisitor: 1000,
      totalAmount: 1000,
      status: "completed",
    });
    const compAttempt = await request(app)
      .post(`/api/bookings/${completedBk._id}/request-cancellation`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Late cancel" });
    assert.equal(compAttempt.status, 400);
  });

  it("processes 100% full refund (>7 days), 50% partial refund (3-7 days), and 0% zero refund (<3 days) via Admin approval", async () => {
    // 1) >7 days => 100% refund
    const { bk: bkFull, pay: payFull } = await createPaidBooking(availFar, "FULL");
    const qFull = await request(app)
      .get(`/api/bookings/${bkFull._id}/cancellation-quote`)
      .set("Cookie", tourist1.cookie);
    assert.equal(qFull.status, 200);
    assert.equal(qFull.body.quote.policy.refundPercentage, 100);
    assert.equal(qFull.body.quote.policy.refundAmount, 2000);

    const reqFull = await request(app)
      .post(`/api/bookings/${bkFull._id}/request-cancellation`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Schedule conflict", comments: "Please refund" });
    assert.equal(reqFull.status, 200);
    assert.equal(reqFull.body.booking.lifecycleStatus, "CANCELLATION_REQUESTED");

    // Duplicate request blocked (409)
    const dupReq = await request(app)
      .post(`/api/bookings/${bkFull._id}/request-cancellation`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Again" });
    assert.equal(dupReq.status, 409);

    // Admin marks UNDER_REVIEW then APPROVE
    const reviewRes = await request(app)
      .patch(`/api/admin/cancellations/${bkFull._id}/decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "UNDER_REVIEW" });
    assert.equal(reviewRes.status, 200);
    assert.equal(reviewRes.body.booking.lifecycleStatus, "UNDER_REVIEW");

    const approveFull = await request(app)
      .patch(`/api/admin/cancellations/${bkFull._id}/decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "APPROVE", adminDecisionReason: "Eligible >7 days" });
    assert.equal(approveFull.status, 200);
    assert.equal(approveFull.body.booking.lifecycleStatus, "CANCELLED");
    assert.equal(approveFull.body.payment.refundStatus, "FULL_SIMULATED");
    assert.equal(approveFull.body.payment.refundAmount, 2000);

    // Duplicate refund prevented
    const dupRefund = await request(app)
      .post(`/api/payments/${payFull._id}/refund`)
      .set("Cookie", tourist1.cookie);
    assert.equal(dupRefund.status, 409);

    // 2) 3-7 days => 50% partial refund
    const { bk: bkPart } = await createPaidBooking(availMid, "PART");
    await request(app)
      .post(`/api/bookings/${bkPart._id}/request-cancellation`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Family emergency" });

    const approvePart = await request(app)
      .patch(`/api/admin/cancellations/${bkPart._id}/decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "APPROVE", adminDecisionReason: "3-7 day tier" });
    assert.equal(approvePart.status, 200);
    assert.equal(approvePart.body.payment.refundStatus, "PARTIAL_SIMULATED");
    assert.equal(approvePart.body.payment.refundAmount, 1000);

    // 3) <3 days => 0% zero refund
    const { bk: bkZero } = await createPaidBooking(availNear, "ZERO");
    await request(app)
      .post(`/api/bookings/${bkZero._id}/request-cancellation`)
      .set("Cookie", tourist1.cookie)
      .send({ reason: "Last minute" });

    const approveZero = await request(app)
      .patch(`/api/admin/cancellations/${bkZero._id}/decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "APPROVE", adminDecisionReason: "<3 day tier" });
    assert.equal(approveZero.status, 200);
    assert.equal(approveZero.body.payment.refundStatus, "ZERO_POLICY");
    assert.equal(approveZero.body.payment.refundAmount, 0);

    // Verify notifications were created
    const touristNotifs = await Notification.find({
      recipientId: tourist1.user._id,
    }).lean();
    assert.ok(touristNotifs.some((n) => n.title.includes(bkFull.bookingCode)));
  });

  it("supports farmer cancellation + admin rejection and booking modification with availability validation", async () => {
    const { bk } = await createPaidBooking(availFar, "MOD");

    // Farmer cancellation requires mandatory reason
    const noReason = await request(app)
      .post(`/api/bookings/${bk._id}/farmer-cancellation`)
      .set("Cookie", farmer1.cookie)
      .send({ reason: "" });
    assert.equal(noReason.status, 400);

    const farmerReq = await request(app)
      .post(`/api/bookings/${bk._id}/farmer-cancellation`)
      .set("Cookie", farmer1.cookie)
      .send({ reason: "Farm maintenance" });
    assert.equal(farmerReq.status, 200);

    // Admin rejects cancellation -> booking returns to CONFIRMED
    const rejectRes = await request(app)
      .patch(`/api/admin/cancellations/${bk._id}/decision`)
      .set("Cookie", adminUser.cookie)
      .send({ decision: "REJECT", adminDecisionReason: "Alternate host arranged" });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.booking.lifecycleStatus, "CONFIRMED");

    // Modification to unavailable date fails (400)
    const badMod = await request(app)
      .post(`/api/bookings/${bk._id}/modification-quote`)
      .set("Cookie", tourist1.cookie)
      .send({ requestedCheckInDate: addDaysYmd(40), requestedVisitors: 3 });
    assert.equal(badMod.status, 400);

    // Valid modification quote & request to availMod (+15 days, ₹1200/visitor)
    const modQuote = await request(app)
      .post(`/api/bookings/${bk._id}/modification-quote`)
      .set("Cookie", tourist1.cookie)
      .send({ requestedCheckInDate: availMod.date, requestedVisitors: 3 });
    assert.equal(modQuote.status, 200);
    assert.equal(modQuote.body.quote.newTotalAmount, 3600);
    assert.equal(modQuote.body.quote.priceDifference, 1600);

    const modReq = await request(app)
      .post(`/api/bookings/${bk._id}/request-modification`)
      .set("Cookie", tourist1.cookie)
      .send({
        requestedCheckInDate: availMod.date,
        requestedVisitors: 3,
        confirm: true,
        reason: "Bringing one more guest",
      });
    assert.equal(modReq.status, 200);

    // Farmer approves modification -> updates date, visitors, price & swaps slot capacity
    const modApprove = await request(app)
      .patch(`/api/bookings/${bk._id}/modification-decision`)
      .set("Cookie", farmer1.cookie)
      .send({ decision: "APPROVE", decisionReason: "Welcome!" });
    assert.equal(modApprove.status, 200);
    assert.equal(modApprove.body.booking.bookingDate, availMod.date);
    assert.equal(modApprove.body.booking.visitors, 3);
    assert.equal(modApprove.body.booking.totalAmount, 3600);

    const updatedAvailMod = await Availability.findById(availMod._id).lean();
    assert.equal(updatedAvailMod.bookedVisitors, 3);
  });
});
