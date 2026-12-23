process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");

let mongoServer;

describe("Farmer Profile Management API — 9 QA Scenarios", () => {
  const farmer1Agent = request.agent(app);
  const farmer2Agent = request.agent(app);
  const touristAgent = request.agent(app);

  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());

    const f1Reg = await farmer1Agent.post("/api/auth/register").send({
      name: "Raghavendra Gowda",
      email: "raghavendra.qa@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1Agent.post("/api/auth/verify-email").send({
      email: "raghavendra.qa@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2Agent.post("/api/auth/register").send({
      name: "Devika Chauhan",
      email: "devika.qa@example.in",
      phone: "+91 94180 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2Agent.post("/api/auth/verify-email").send({
      email: "devika.qa@example.in",
      otp: f2Reg.body.devOtp,
    });

    const tReg = await touristAgent.post("/api/auth/register").send({
      name: "Ananya Tourist",
      email: "ananya.qa@example.in",
      phone: "+91 98450 32109",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await touristAgent.post("/api/auth/verify-email").send({
      email: "ananya.qa@example.in",
      otp: tReg.body.devOtp,
    });
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("4. returns 404 when getting farmer profile before one exists", async () => {
    const res = await farmer1Agent.get("/api/farmers/profile");
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
    assert.equal(res.body.accountDefaults.mobileNumber, "+91 94481 77654");
  });

  it("1. creates farmer profile successfully (201) using verified User mobileNumber", async () => {
    const res = await farmer1Agent.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      email: "raghavendra.qa@example.in",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 42, Misty Ridge",
      pincode: "571201",
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.fullName, "Raghavendra Gowda");
    assert.equal(res.body.data.mobileNumber, "+91 94481 77654");
    assert.equal(res.body.data.profileCompleted, true);
  });

  it("2. prevents duplicate farmer profile creation (400)", async () => {
    const res = await farmer1Agent.post("/api/farmers/profile").send({
      fullName: "Raghavendra Duplicate",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 42, Misty Ridge",
      pincode: "571201",
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it("3. gets existing farmer profile (200) without exposing sensitive fields", async () => {
    const res = await farmer1Agent.get("/api/farmers/profile");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.state, "Karnataka");
    assert.equal(res.body.data.userId.password, undefined);
    assert.equal(res.body.data.userId.emailOtpHash, undefined);
  });

  it("5 & 8. updates profile (200) and ignores attempts to modify userId or verified mobileNumber", async () => {
    const res = await farmer1Agent.put("/api/farmers/profile").send({
      userId: "000000000000000000000000",
      mobileNumber: "+91 00000 00000",
      fullName: "Raghavendra K. Gowda",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 42, Block B, Misty Ridge",
      pincode: "571201",
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.data.fullName, "Raghavendra K. Gowda");
    assert.equal(res.body.data.mobileNumber, "+91 94481 77654");
    assert.notEqual(res.body.data.userId, "000000000000000000000000");
    assert.equal(res.body.data.profileCompleted, true);
  });

  it("6. rejects access without JWT (401)", async () => {
    const res = await request(app).get("/api/farmers/profile");
    assert.equal(res.status, 401);
  });

  it("7. rejects access with invalid JWT (401)", async () => {
    const res = await request(app)
      .get("/api/farmers/profile")
      .set("Cookie", `${env.cookieName}=invalid.token.here`);
    assert.equal(res.status, 401);
  });

  it("9. prevents non-farmer access (403) and isolates profiles per authenticated farmer", async () => {
    const touristRes = await touristAgent.get("/api/farmers/profile");
    assert.equal(touristRes.status, 403);

    // Farmer 2 has no profile yet -> 404 (cannot read Farmer 1's profile)
    const farmer2Res = await farmer2Agent.get("/api/farmers/profile");
    assert.equal(farmer2Res.status, 404);
  });
});
