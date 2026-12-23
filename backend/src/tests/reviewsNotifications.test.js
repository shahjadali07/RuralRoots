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

describe("Reviews & Notifications System API", () => {
  const tourist1 = request.agent(app);
  const tourist2 = request.agent(app);
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const admin = request.agent(app);

  let farmId;
  let pendingBookingId;
  let completedBookingId;
  let reviewId;
  let touristNotifId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const t1Reg = await tourist1.post("/api/auth/register").send({
      name: "Meera Tourist",
      email: "meera.rev@example.in",
      phone: "+91 98450 66551",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist1.post("/api/auth/verify-email").send({
      email: "meera.rev@example.in",
      otp: t1Reg.body.devOtp,
    });

    const t2Reg = await tourist2.post("/api/auth/register").send({
      name: "Rohan Tourist",
      email: "rohan.rev@example.in",
      phone: "+91 98450 66552",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist2.post("/api/auth/verify-email").send({
      email: "rohan.rev@example.in",
      otp: t2Reg.body.devOtp,
    });

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Kavitha Farmer",
      email: "kavitha.rev@example.in",
      phone: "+91 94481 66553",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "kavitha.rev@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Other Farmer",
      email: "other.rev@example.in",
      phone: "+91 94481 66554",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "other.rev@example.in",
      otp: f2Reg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Kavitha Farmer",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Hill",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Other Farmer",
      state: "Kerala",
      district: "Wayanad",
      village: "Meppadi",
      address: "Spice Hill",
      pincode: "673577",
    });

    const fRes = await farmer1.post("/api/farms").send({
      farmName: "Coorg Review Estate",
      landArea: 8,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Hill",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Coffee"],
    });
    farmId = fRes.body.farm._id;
    await admin.patch(`/api/admin/farms/${farmId}/approve`);

    await farmer1.post("/api/availability").send({
      farmId,
      date: "2026-12-27",
      pricePerVisitor: 500,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 10 }],
    });

    // Pending booking (cannot be reviewed yet)
    const pb = await tourist1.post("/api/bookings").send({
      farmId,
      bookingDate: "2026-12-27",
      timeSlot: "09:00 AM - 12:00 PM",
      visitors: 2,
    });
    pendingBookingId = pb.body.booking._id;

    // Completed booking (can be reviewed once)
    const cb = await tourist1.post("/api/bookings").send({
      farmId,
      bookingDate: "2026-12-27",
      timeSlot: "09:00 AM - 12:00 PM",
      visitors: 2,
    });
    completedBookingId = cb.body.booking._id;
    await farmer1
      .patch(`/api/bookings/${completedBookingId}/status`)
      .send({ status: "confirmed" });
    await farmer1
      .patch(`/api/bookings/${completedBookingId}/status`)
      .send({ status: "completed" });
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("enforces completed booking rule, 1 review per booking, edit/delete ownership, and farmer reply", async () => {
    // Cannot review without completed booking
    const notCompleted = await tourist1.post("/api/reviews").send({
      farmId,
      bookingId: pendingBookingId,
      rating: 5,
      comment: "Trying to review before visit completes.",
    });
    assert.equal(notCompleted.status, 400);

    // Tourist2 cannot review Tourist1's completed booking (403)
    const hijack = await tourist2.post("/api/reviews").send({
      farmId,
      bookingId: completedBookingId,
      rating: 5,
      comment: "Not my booking!",
    });
    assert.equal(hijack.status, 403);

    // Tourist1 submits review for completed booking
    const ok = await tourist1.post("/api/reviews").send({
      farmId,
      bookingId: completedBookingId,
      rating: 5,
      comment: "Amazing organic coffee walk and warm hospitality!",
    });
    assert.equal(ok.status, 201);
    reviewId = ok.body.review._id;

    // Duplicate review for same completed booking -> 409
    const dup = await tourist1.post("/api/reviews").send({
      farmId,
      bookingId: completedBookingId,
      rating: 4,
      comment: "Second attempt on same booking.",
    });
    assert.equal(dup.status, 409);

    // Tourist2 cannot edit Tourist1's review (403)
    const editForbidden = await tourist2
      .put(`/api/reviews/${reviewId}`)
      .send({ rating: 1, comment: "Hacked review" });
    assert.equal(editForbidden.status, 403);

    // Tourist1 edits own review
    const editOk = await tourist1
      .put(`/api/reviews/${reviewId}`)
      .send({ rating: 4, comment: "Updated: Very peaceful coffee estate!" });
    assert.equal(editOk.status, 200);
    assert.equal(editOk.body.review.rating, 4);

    // Other farmer cannot reply to Farmer1's farm review (403)
    const replyForbidden = await farmer2
      .patch(`/api/reviews/${reviewId}/reply`)
      .send({ farmerReply: "Wrong farmer" });
    assert.equal(replyForbidden.status, 403);

    // Farmer1 replies to review
    const replyOk = await farmer1
      .patch(`/api/reviews/${reviewId}/reply`)
      .send({ farmerReply: "Thank you for visiting Coorg Review Estate!" });
    assert.equal(replyOk.status, 200);
    assert.ok(replyOk.body.review.farmerReply.includes("Thank you"));

    // Public farm reviews summary
    const farmRev = await request(app).get(`/api/reviews/farm/${farmId}`);
    assert.equal(farmRev.status, 200);
    assert.equal(farmRev.body.summary.totalReviews, 1);
    assert.equal(farmRev.body.summary.averageRating, 4);
  });

  it("delivers persistent role notifications, enforces ownership, and supports read/unread/delete", async () => {
    // Tourist1 should have notifications from booking confirm, complete, and farmer reply
    const tNotifs = await tourist1.get("/api/notifications?filter=unread");
    assert.equal(tNotifs.status, 200);
    assert.ok(tNotifs.body.notifications.length >= 3);
    assert.equal(tNotifs.body.unreadCount, tNotifs.body.notifications.length);
    touristNotifId = tNotifs.body.notifications[0]._id;

    // Tourist2 cannot mark or delete Tourist1's notification (403)
    const crossRead = await tourist2.patch(
      `/api/notifications/${touristNotifId}/read`
    );
    assert.equal(crossRead.status, 403);

    const crossDel = await tourist2.delete(
      `/api/notifications/${touristNotifId}`
    );
    assert.equal(crossDel.status, 403);

    // Tourist1 marks one as read
    const readOne = await tourist1.patch(
      `/api/notifications/${touristNotifId}/read`
    );
    assert.equal(readOne.status, 200);
    assert.equal(readOne.body.notification.isRead, true);

    // Mark all read
    const readAll = await tourist1.patch("/api/notifications/read-all");
    assert.equal(readAll.status, 200);
    assert.equal(readAll.body.unreadCount, 0);

    // Delete one notification
    const delNotif = await tourist1.delete(
      `/api/notifications/${touristNotifId}`
    );
    assert.equal(delNotif.status, 200);

    // Farmer1 should have notifications from booking requests & new review
    const fNotifs = await farmer1.get("/api/notifications");
    assert.equal(fNotifs.status, 200);
    assert.ok(fNotifs.body.notifications.length >= 3);

    // Tourist1 deletes own review
    const delRev = await tourist1.delete(`/api/reviews/${reviewId}`);
    assert.equal(delRev.status, 200);
  });
});
