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

describe("Product Details & Produce Management API", () => {
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const buyer = request.agent(app);
  const admin = request.agent(app);

  let farm1Id;
  let product1Id;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Raghavendra Gowda",
      email: "ragha.prod@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "ragha.prod@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Devika Chauhan",
      email: "devika.prod@example.in",
      phone: "+91 94180 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "devika.prod@example.in",
      otp: f2Reg.body.devOtp,
    });

    const bReg = await buyer.post("/api/auth/register").send({
      name: "Ananya Buyer",
      email: "ananya.prod@example.in",
      phone: "+91 98450 32109",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await buyer.post("/api/auth/verify-email").send({
      email: "ananya.prod@example.in",
      otp: bReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Raghavendra Gowda",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Devika Chauhan",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Orchard Lane",
      pincode: "175123",
    });

    const f1 = await farmer1.post("/api/farms").send({
      farmName: "Misty Ridge Coffee Farm",
      landArea: 10,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Survey 42",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Coffee"],
    });
    farm1Id = f1.body.farm._id;
    await admin.patch(`/api/admin/farms/${farm1Id}/approve`);
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("creates a product with image upload and blocks non-owners", async () => {
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64"
    );

    const res = await farmer1
      .post("/api/products")
      .field("farmId", farm1Id)
      .field("productName", "Single-Estate Arabica Coffee")
      .field("description", "Shade-grown sun-dried Arabica beans from Coorg.")
      .field("category", "Spices & Plantation")
      .field("quantity", "30")
      .field("unit", "quintal")
      .field("minimumOrderQuantity", "2")
      .field("price", "28000")
      .field("qualityGrade", "Grade A")
      .field("organicStatus", "Organic")
      .field("harvestDate", "2026-12-01")
      .field("availabilityDate", "2026-12-05")
      .attach("images", pngBuffer, "coffee.png");

    assert.equal(res.status, 201);
    assert.equal(res.body.product.availabilityStatus, "Available");
    assert.equal(res.body.product.images.length, 1);
    product1Id = res.body.product._id;

    // Farmer 2 cannot add product to Farmer 1's farm -> 403
    const hijackAdd = await farmer2.post("/api/products").send({
      farmId: farm1Id,
      productName: "Hijack Product",
      description: "Attempted unauthorized farm product.",
      category: "Grains & Millets",
      quantity: 10,
      unit: "kg",
      price: 100,
      qualityGrade: "Grade A",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-05",
    });
    assert.equal(hijackAdd.status, 403);
  });

  it("filters, searches, sorts, and paginates GET /api/products", async () => {
    const res = await request(app).get(
      "/api/products?category=Spices%20%26%20Plantation&organicStatus=Organic&sort=price_desc"
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.products.length, 1);
    assert.equal(res.body.pagination.total, 1);

    const locRes = await request(app).get("/api/products?location=Kodagu");
    assert.equal(locRes.status, 200);
    assert.equal(locRes.body.products.length, 1);
  });

  it("fetches product details, increments views, and records buyer inquiries", async () => {
    const detail = await request(app).get(`/api/products/${product1Id}`);
    assert.equal(detail.status, 200);
    assert.equal(detail.body.product.viewsCount, 1);
    assert.equal(detail.body.product.farmerId.mobileNumber, undefined);

    const inq = await buyer
      .post(`/api/products/${product1Id}/inquire`)
      .send({ message: "Need 5 quintals for January delivery." });
    assert.equal(inq.status, 201);

    const myProds = await farmer1.get("/api/products/my-products");
    assert.equal(myProds.status, 200);
    assert.equal(myProds.body.performance.totalProducts, 1);
    assert.equal(myProds.body.performance.totalInquiries, 1);
  });

  it("updates availability, rejects negative quantities (400), and enforces ownership", async () => {
    const negRes = await farmer1
      .patch(`/api/products/${product1Id}/availability`)
      .send({ quantity: -5 });
    assert.equal(negRes.status, 400);

    const outRes = await farmer1
      .patch(`/api/products/${product1Id}/availability`)
      .send({ quantity: 0 });
    assert.equal(outRes.status, 200);
    assert.equal(outRes.body.product.availabilityStatus, "Out of Stock");

    const hijackEdit = await farmer2
      .put(`/api/products/${product1Id}`)
      .send({ price: 1 });
    assert.equal(hijackEdit.status, 403);
  });

  it("deletes product only by owning farmer", async () => {
    const hijackDel = await farmer2.delete(`/api/products/${product1Id}`);
    assert.equal(hijackDel.status, 403);

    const delRes = await farmer1.delete(`/api/products/${product1Id}`);
    assert.equal(delRes.status, 200);
  });
});
