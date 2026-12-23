process.env.NODE_ENV = "test";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const request = require("supertest");
const { MongoMemoryServer } = require("mongodb-memory-server");

const app = require("../app");
const env = require("../config/env");
const { connectDB, disconnectDB } = require("../config/db");
const { ensureSeededAdmin } = require("../seed/seedAdmin");
const { geminiChatResponseSchema } = require("../services/aiPlannerService");

let mongoServer;

describe("Context-Aware Conversational AI System", () => {
  const tourist1 = request.agent(app);
  const tourist2 = request.agent(app);
  const farmer = request.agent(app);
  const admin = request.agent(app);

  let convId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const t1Reg = await tourist1.post("/api/auth/register").send({
      name: "Aarti Chat",
      email: "aarti.chat@example.in",
      phone: "+91 98450 99001",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist1.post("/api/auth/verify-email").send({
      email: "aarti.chat@example.in",
      otp: t1Reg.body.devOtp,
    });

    const t2Reg = await tourist2.post("/api/auth/register").send({
      name: "Karan Intruder",
      email: "karan.chat@example.in",
      phone: "+91 98450 99002",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist2.post("/api/auth/verify-email").send({
      email: "karan.chat@example.in",
      otp: t2Reg.body.devOtp,
    });

    const fReg = await farmer.post("/api/auth/register").send({
      name: "Kashi Grower",
      email: "kashi.chat@example.in",
      phone: "+91 94481 99003",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer.post("/api/auth/verify-email").send({
      email: "kashi.chat@example.in",
      otp: fReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer.post("/api/farmers/profile").send({
      fullName: "Kashi Grower",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank",
      pincode: "221112",
    });

    // Farm 1 in Varanasi (650/visitor)
    const f1 = await farmer.post("/api/farms").send({
      farmName: "Ganga Guava Heritage Farm",
      landArea: 6,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Chiraigaon",
      address: "Ganga Bank",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["River"],
      cultivatedCrops: ["Langda Mango", "Pink Guava"],
    });
    await admin.patch(`/api/admin/farms/${f1.body.farm._id}/approve`);
    await farmer.post("/api/availability").send({
      farmId: f1.body.farm._id,
      date: "2026-12-28",
      pricePerVisitor: 650,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 8 }],
    });

    // Farm 2 in Varanasi (400/visitor — cheapest)
    const f2 = await farmer.post("/api/farms").send({
      farmName: "Sarnath Marigold Homestead",
      landArea: 4,
      landAreaUnit: "Acre",
      state: "Uttar Pradesh",
      district: "Varanasi",
      village: "Sarnath",
      address: "Sarnath Road",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Well",
      waterSources: ["Well"],
      cultivatedCrops: ["Marigold", "Jasmine"],
    });
    await admin.patch(`/api/admin/farms/${f2.body.farm._id}/approve`);
    await farmer.post("/api/availability").send({
      farmId: f2.body.farm._id,
      date: "2026-12-28",
      pricePerVisitor: 400,
      isAvailable: true,
      timeSlots: [{ slotLabel: "09:00 AM - 12:00 PM", maxCapacity: 8 }],
    });

    // Farm 3 in Kodagu
    const f3 = await farmer.post("/api/farms").send({
      farmName: "Kodagu Mist Coffee Farm",
      landArea: 10,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Coffee Ridge",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Arabica Coffee", "Black Pepper"],
    });
    await admin.patch(`/api/admin/farms/${f3.body.farm._id}/approve`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("remembers context, resolves cheapest/activities/accommodation, and handles destination switch", async () => {
    // 1. Ask for farms in Varanasi
    const r1 = await tourist1.post("/api/ai/chat").send({
      message: "Recommend organic farms in Varanasi",
    });
    assert.equal(r1.status, 200);
    assert.ok(r1.body.conversationId);
    assert.ok(r1.body.reply.includes("Varanasi"));
    assert.ok(r1.body.suggestedQuestions.length >= 2);
    convId = r1.body.conversationId;

    // 2. Ask which farm is cheapest -> resolves Sarnath Marigold Homestead (₹400)
    const r2 = await tourist1.post("/api/ai/chat").send({
      conversationId: convId,
      message: "Which one is cheapest?",
    });
    assert.equal(r2.status, 200);
    assert.ok(r2.body.reply.includes("Sarnath Marigold Homestead"));
    assert.ok(r2.body.reply.includes("400"));

    // 3. Ask about activities there -> resolves focused farm's real crops
    const r3 = await tourist1.post("/api/ai/chat").send({
      conversationId: convId,
      message: "What activities are available there?",
    });
    assert.equal(r3.status, 200);
    assert.ok(r3.body.reply.includes("Marigold"));

    // 4. Ask about accommodation there -> reports truthfully when not listed
    const r4 = await tourist1.post("/api/ai/chat").send({
      conversationId: convId,
      message: "What about accommodation?",
    });
    assert.equal(r4.status, 200);
    assert.ok(r4.body.reply.includes("Sarnath Marigold Homestead"));

    // 5. Switch destination to Kodagu
    const r5 = await tourist1.post("/api/ai/chat").send({
      conversationId: convId,
      message: "Actually show me farms in Kodagu",
    });
    assert.equal(r5.status, 200);
    assert.ok(r5.body.reply.includes("Kodagu Mist Coffee Farm"));
  });

  it("manages conversations (list, continue, clear, delete), blocks cross-user access, and validates AI schema", async () => {
    // 6. List & retrieve existing conversation history
    const listRes = await tourist1.get("/api/ai/conversations");
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.conversations.length, 1);
    assert.equal(listRes.body.conversations[0].messageCount, 10);

    const getRes = await tourist1.get(`/api/ai/conversations/${convId}`);
    assert.equal(getRes.status, 200);
    assert.equal(getRes.body.conversation.messages.length, 10);

    // 9. Another user cannot view, clear, or delete tourist1's conversation (403)
    const crossGet = await tourist2.get(`/api/ai/conversations/${convId}`);
    assert.equal(crossGet.status, 403);

    const crossDel = await tourist2.delete(`/api/ai/conversations/${convId}`);
    assert.equal(crossDel.status, 403);

    // 7. Start new conversation & clear old one
    const newConv = await tourist1
      .post("/api/ai/conversations")
      .send({ title: "Second Trip Chat" });
    assert.equal(newConv.status, 201);

    const clearRes = await tourist1.patch(`/api/ai/conversations/${convId}/clear`);
    assert.equal(clearRes.status, 200);
    assert.equal(clearRes.body.conversation.messages.length, 0);

    // 8. Delete conversation
    const delRes = await tourist1.delete(`/api/ai/conversations/${convId}`);
    assert.equal(delRes.status, 200);

    // 10. Validate Gemini chat schema rejects malformed AI output
    const badSchema = geminiChatResponseSchema.safeParse({ reply: "" });
    assert.equal(badSchema.success, false);
  });
});
