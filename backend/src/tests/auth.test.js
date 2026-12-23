process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { User } = require("../models/User");
const { ensureSeededAdmin } = require("../seed/seedAdmin");

let mongoServer;

function extractCookie(setCookieHeader, cookieName) {
  const cookies = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  return cookies.find((c) => c.startsWith(`${cookieName}=`));
}

let touristOtp = "";
let farmerOtp = "";
let providerOtp = "";

describe("RuralRoots Auth & Role Management — Full QA Suite", () => {
  before(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe("1. Registration Testing", () => {
    it("registers a new tourist (and defaults to tourist when role omitted)", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Aarav Sharma",
        email: "aarav.tourist@example.in",
        phone: "+91 98765 43210",
        password: "Password@123",
        confirmPassword: "Password@123",
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.success, true);
      assert.equal(res.body.user.role, "tourist");
      assert.equal(res.body.user.isVerified, false);
      assert.equal(res.body.user.accountStatus, "active");
      const cookie = extractCookie(res.headers["set-cookie"], env.cookieName);
      assert.equal(cookie, undefined, "Registration must not set an auth cookie before OTP verification");
      assert.ok(res.body.devOtp, "Test environment should return devOtp");
      touristOtp = res.body.devOtp;
    });

    it("registers a new farmer", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Kaveri Devi",
        email: "kaveri.farmer@example.in",
        phone: "+91 98111 22233",
        password: "Password@123",
        confirmPassword: "Password@123",
        role: "farmer",
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, "farmer");
      assert.equal(res.body.user.isVerified, false);
      farmerOtp = res.body.devOtp;
    });

    it("registers a new service provider", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Suresh Transport",
        email: "suresh.provider@example.in",
        phone: "+91 98222 33344",
        password: "Password@123",
        confirmPassword: "Password@123",
        role: "service_provider",
      });

      assert.equal(res.status, 201);
      assert.equal(res.body.user.role, "service_provider");
      assert.equal(res.body.user.isVerified, false);
      providerOtp = res.body.devOtp;
    });

    it("rejects duplicate email registration (400)", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Duplicate Aarav",
        email: "aarav.tourist@example.in",
        phone: "+91 98765 43210",
        password: "Password@123",
        confirmPassword: "Password@123",
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it("rejects invalid email and weak/mismatched passwords (400)", async () => {
      const badEmail = await request(app).post("/api/auth/register").send({
        name: "Bad Email",
        email: "not-an-email",
        phone: "+91 98765 43210",
        password: "Password@123",
        confirmPassword: "Password@123",
      });
      assert.equal(badEmail.status, 400);

      const weakPwd = await request(app).post("/api/auth/register").send({
        name: "Weak Pass",
        email: "weak@example.in",
        phone: "+91 98765 43210",
        password: "123",
        confirmPassword: "123",
      });
      assert.equal(weakPwd.status, 400);

      const mismatchPwd = await request(app).post("/api/auth/register").send({
        name: "Mismatch Pass",
        email: "mismatch@example.in",
        phone: "+91 98765 43210",
        password: "Password@123",
        confirmPassword: "Password@999",
      });
      assert.equal(mismatchPwd.status, 400);
    });

    it("blocks public registration with admin role (403)", async () => {
      const res = await request(app).post("/api/auth/register").send({
        name: "Rogue Admin",
        email: "rogue.admin@example.in",
        phone: "+91 99999 00000",
        password: "Password@123",
        confirmPassword: "Password@123",
        role: "admin",
      });

      assert.equal(res.status, 403);
      assert.equal(res.body.success, false);
    });
  });

  describe("1b. Email OTP Verification & Access Gate Testing", () => {
    it("denies login without email verification (403)", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      assert.equal(res.status, 403);
      assert.equal(res.body.success, false);
      assert.equal(res.body.errors?.code, "EMAIL_NOT_VERIFIED");
      const cookie = extractCookie(res.headers["set-cookie"], env.cookieName);
      assert.equal(cookie, undefined);
    });

    it("returns HTTP 403 when calling dashboard API with JWT of an unverified user", async () => {
      const unverifiedUser = await User.findOne({
        email: "aarav.tourist@example.in",
      });
      const unverifiedJwt = jwt.sign(
        {
          sub: unverifiedUser._id.toString(),
          role: unverifiedUser.role,
          email: unverifiedUser.email,
        },
        env.jwtSecret,
        { expiresIn: "1h" }
      );

      const dashRes = await request(app)
        .get("/api/users/dashboard/tourist")
        .set("Cookie", `${env.cookieName}=${unverifiedJwt}`);
      assert.equal(dashRes.status, 403);
    });

    it("rejects incorrect OTP (400)", async () => {
      const badOtp = touristOtp === "000000" ? "111111" : "000000";
      const res = await request(app).post("/api/auth/verify-email").send({
        email: "aarav.tourist@example.in",
        otp: badOtp,
      });

      assert.equal(res.status, 400);
      assert.equal(res.body.success, false);
    });

    it("rejects expired OTP (400)", async () => {
      await User.updateOne(
        { email: "aarav.tourist@example.in" },
        { emailOtpExpiresAt: new Date(Date.now() - 60 * 1000) }
      );

      const res = await request(app).post("/api/auth/verify-email").send({
        email: "aarav.tourist@example.in",
        otp: touristOtp,
      });

      assert.equal(res.status, 400);
      assert.match(res.body.message, /expired/i);
    });

    it("resends OTP, verifies email with new OTP, and rejects reusing verified OTP", async () => {
      const resendRes = await request(app).post("/api/auth/resend-otp").send({
        email: "aarav.tourist@example.in",
      });

      assert.equal(resendRes.status, 200);
      assert.ok(resendRes.body.devOtp);
      const freshOtp = resendRes.body.devOtp;

      const verifyRes = await request(app).post("/api/auth/verify-email").send({
        email: "aarav.tourist@example.in",
        otp: freshOtp,
      });

      assert.equal(verifyRes.status, 200);
      assert.equal(verifyRes.body.user.isVerified, true);
      const cookie = extractCookie(
        verifyRes.headers["set-cookie"],
        env.cookieName
      );
      assert.ok(cookie, "Auth cookie must be set after OTP verification");

      // Reusing previously verified OTP must be rejected
      const reuseRes = await request(app).post("/api/auth/verify-email").send({
        email: "aarav.tourist@example.in",
        otp: freshOtp,
      });
      assert.equal(reuseRes.status, 400);

      // Verify farmer and service provider for subsequent RBAC tests
      const fVerify = await request(app).post("/api/auth/verify-email").send({
        email: "kaveri.farmer@example.in",
        otp: farmerOtp,
      });
      assert.equal(fVerify.status, 200);

      const pVerify = await request(app).post("/api/auth/verify-email").send({
        email: "suresh.provider@example.in",
        otp: providerOtp,
      });
      assert.equal(pVerify.status, 200);
    });
  });

  describe("2. Login Testing", () => {
    it("logs in with valid credentials (200) and sets HTTP-only cookie", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.success, true);
      assert.equal(res.body.user.email, "aarav.tourist@example.in");
      const cookie = extractCookie(res.headers["set-cookie"], env.cookieName);
      assert.ok(cookie, "Auth cookie must be set");
      assert.match(cookie, /HttpOnly/i);
      assert.match(cookie, /SameSite=Lax/i);
    });

    it("rejects incorrect password (401)", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "WrongPassword@123",
      });

      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it("rejects unregistered email address (401)", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "nobody@example.in",
        password: "Password@123",
      });

      assert.equal(res.status, 401);
      assert.equal(res.body.success, false);
    });

    it("blocks suspended and inactive accounts on login (403)", async () => {
      const user = await User.findOne({ email: "aarav.tourist@example.in" });

      user.accountStatus = "suspended";
      await user.save();
      const suspendedRes = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });
      assert.equal(suspendedRes.status, 403);

      user.accountStatus = "inactive";
      await user.save();
      const inactiveRes = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });
      assert.equal(inactiveRes.status, 403);

      // Restore active for subsequent tests
      user.accountStatus = "active";
      await user.save();
    });
  });

  describe("3. JWT & Cookie Session Testing", () => {
    it("authenticates valid JWT cookie via GET /api/auth/me (200)", async () => {
      const agent = request.agent(app);
      await agent.post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      const meRes = await agent.get("/api/auth/me");
      assert.equal(meRes.status, 200);
      assert.equal(meRes.body.user.email, "aarav.tourist@example.in");
    });

    it("rejects missing JWT token (401)", async () => {
      const res = await request(app).get("/api/auth/me");
      assert.equal(res.status, 401);
    });

    it("rejects invalid/tampered JWT token (401)", async () => {
      const res = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${env.cookieName}=invalid.jwt.token`);
      assert.equal(res.status, 401);
    });

    it("rejects expired JWT token (401)", async () => {
      const user = await User.findOne({ email: "aarav.tourist@example.in" });
      const expiredToken = jwt.sign(
        { sub: user._id.toString(), role: user.role, email: user.email },
        env.jwtSecret,
        { expiresIn: -10 }
      );

      const res = await request(app)
        .get("/api/auth/me")
        .set("Cookie", `${env.cookieName}=${expiredToken}`);
      assert.equal(res.status, 401);
    });

    it("clears HTTP-only cookie on logout", async () => {
      const agent = request.agent(app);
      await agent.post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      const logoutRes = await agent.post("/api/auth/logout");
      assert.equal(logoutRes.status, 200);

      const meAfterLogout = await agent.get("/api/auth/me");
      assert.equal(meAfterLogout.status, 401);
    });
  });

  describe("4. Role Authorization (RBAC) Testing", () => {
    it("allows admin to access admin APIs (200)", async () => {
      const adminAgent = request.agent(app);
      const loginRes = await adminAgent.post("/api/auth/login").send({
        email: env.adminEmail,
        password: env.adminPassword,
      });
      assert.equal(loginRes.status, 200);

      const usersRes = await adminAgent.get("/api/admin/users");
      assert.equal(usersRes.status, 200);
      assert.ok(Array.isArray(usersRes.body.users));
    });

    it("prevents tourist from accessing farmer and admin APIs (403)", async () => {
      const touristAgent = request.agent(app);
      await touristAgent.post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      assert.equal(
        (await touristAgent.get("/api/users/dashboard/tourist")).status,
        200
      );
      assert.equal(
        (await touristAgent.get("/api/users/dashboard/farmer")).status,
        403
      );
      assert.equal((await touristAgent.get("/api/admin/users")).status, 403);
    });

    it("prevents farmer from accessing admin and service-provider APIs (403)", async () => {
      const farmerAgent = request.agent(app);
      await farmerAgent.post("/api/auth/login").send({
        email: "kaveri.farmer@example.in",
        password: "Password@123",
      });

      assert.equal(
        (await farmerAgent.get("/api/users/dashboard/farmer")).status,
        200
      );
      assert.equal((await farmerAgent.get("/api/admin/users")).status, 403);
      assert.equal(
        (await farmerAgent.get("/api/users/dashboard/service-provider")).status,
        403
      );
    });

    it("prevents service provider from accessing tourist-specific APIs (403)", async () => {
      const providerAgent = request.agent(app);
      await providerAgent.post("/api/auth/login").send({
        email: "suresh.provider@example.in",
        password: "Password@123",
      });

      assert.equal(
        (await providerAgent.get("/api/users/dashboard/service-provider"))
          .status,
        200
      );
      assert.equal(
        (await providerAgent.get("/api/users/dashboard/tourist")).status,
        403
      );
      assert.equal((await providerAgent.get("/api/admin/users")).status, 403);
    });
  });

  describe("5. Security & Input Validation Testing", () => {
    it("hashes passwords with bcryptjs and never exposes sensitive fields in responses", async () => {
      const dbUser = await User.findOne({
        email: "aarav.tourist@example.in",
      }).select("+password +emailOtpHash");

      assert.notEqual(dbUser.password, "Password@123");
      assert.ok(dbUser.password.startsWith("$2"));
      assert.equal(await dbUser.comparePassword("Password@123"), true);

      const loginRes = await request(app).post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      assert.equal(loginRes.body.user.password, undefined);
      assert.equal(loginRes.body.user.emailOtpHash, undefined);
      assert.equal(loginRes.body.user.resetPasswordTokenHash, undefined);
    });

    it("prevents mass-assignment of role/isVerified on profile update", async () => {
      const touristAgent = request.agent(app);
      await touristAgent.post("/api/auth/login").send({
        email: "aarav.tourist@example.in",
        password: "Password@123",
      });

      const res = await touristAgent.put("/api/users/profile").send({
        name: "Aarav Updated",
        role: "admin",
        isVerified: true,
        accountStatus: "suspended",
      });

      assert.equal(res.status, 200);
      assert.equal(res.body.user.name, "Aarav Updated");
      assert.equal(res.body.user.role, "tourist");
      assert.equal(res.body.user.isVerified, true);
      assert.equal(res.body.user.accountStatus, "active");
    });

    it("returns 400 on invalid ObjectId or invalid status in admin status update", async () => {
      const adminAgent = request.agent(app);
      await adminAgent.post("/api/auth/login").send({
        email: env.adminEmail,
        password: env.adminPassword,
      });

      const badIdRes = await adminAgent
        .put("/api/admin/users/not-a-valid-id/status")
        .send({ accountStatus: "suspended" });
      assert.equal(badIdRes.status, 400);

      const badStatusRes = await adminAgent
        .put("/api/admin/users/not-a-valid-id/status")
        .send({ accountStatus: "deleted" });
      assert.equal(badStatusRes.status, 400);
    });
  });
});
