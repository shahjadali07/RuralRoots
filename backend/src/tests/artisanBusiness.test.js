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

describe("Handloom & Artisan Business Registration API", () => {
  const owner1 = request.agent(app);
  const owner2 = request.agent(app);
  const tourist = request.agent(app);
  const admin = request.agent(app);

  let businessId;
  let rejectedBusinessId;

  const pngBuffer = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
    "base64"
  );

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const o1Reg = await owner1.post("/api/auth/register").send({
      name: "Abdul Rahim",
      email: "abdul.artisan@example.in",
      phone: "+91 94481 11101",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await owner1.post("/api/auth/verify-email").send({
      email: "abdul.artisan@example.in",
      otp: o1Reg.body.devOtp,
    });

    const o2Reg = await owner2.post("/api/auth/register").send({
      name: "Other Weaver",
      email: "other.artisan@example.in",
      phone: "+91 94481 11102",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await owner2.post("/api/auth/verify-email").send({
      email: "other.artisan@example.in",
      otp: o2Reg.body.devOtp,
    });

    const tReg = await tourist.post("/api/auth/register").send({
      name: "Kavya Buyer",
      email: "kavya.artisan@example.in",
      phone: "+91 98450 11103",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "kavya.artisan@example.in",
      otp: tReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("validates required fields and blocks tourist registration of artisan business", async () => {
    const touristRes = await tourist.post("/api/artisan-businesses").send({
      businessName: "Invalid Tourist Studio",
    });
    assert.equal(touristRes.status, 403);

    const invalidRes = await owner1.post("/api/artisan-businesses").send({
      businessName: "A",
      pincode: "123",
    });
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidRes.body.success, false);
  });

  it("registers an artisan business with multi-field image uploads without requiring farm profile", async () => {
    const res = await owner1
      .post("/api/artisan-businesses")
      .field("businessName", "Kashi Zari Handloom Studio")
      .field("ownerName", "Haji Abdul Rahim")
      .field(
        "businessDescription",
        "Three-generation Banarasi silk weaving studio crafting bridal Katan and Organza sarees."
      )
      .field("establishmentYear", "1988")
      .field("state", "Uttar Pradesh")
      .field("district", "Varanasi")
      .field("villageOrCity", "Madanpura")
      .field("address", "House 42, Weaver Lane, Madanpura")
      .field("pincode", "221001")
      .field(
        "productCategories",
        JSON.stringify(["Banarasi Saree", "Katan Silk Saree"])
      )
      .field("materialsUsed", "Pure Katan Silk, Silver Zari")
      .field("monthlyCapacity", "35")
      .field("minPrice", "5500")
      .field("maxPrice", "42000")
      .field("customOrdersAvailable", "true")
      .field("numberOfArtisans", "8")
      .field("traditionalHandloomAvailable", "true")
      .field(
        "workshopDescription",
        "Traditional pit-loom weaving studio open for guided heritage demonstrations."
      )
      .field(
        "manufacturingProcess",
        "Hand-dyed mulberry silk yarn woven on jacquard pit looms with authentic zari brocade."
      )
      .field("yearsOfExperience", "36")
      .attach("businessLogo", pngBuffer, "logo.png")
      .attach("workshopImages", pngBuffer, "loom1.png")
      .attach("productImages", pngBuffer, "saree1.png")
      .attach("productImages", pngBuffer, "saree2.png");

    assert.equal(res.status, 201, JSON.stringify(res.body));
    assert.equal(res.body.business.verificationStatus, "Pending");
    assert.ok(res.body.business.businessLogo.startsWith("/uploads/"));
    assert.equal(res.body.business.workshopImages.length, 1);
    assert.equal(res.body.business.productImages.length, 2);
    businessId = res.body.business._id;
  });

  it("enforces ownership on viewing, editing, and deleting artisan businesses", async () => {
    const myRes = await owner1.get("/api/artisan-businesses/my-businesses");
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.businesses.length, 1);

    // Public cannot view Pending business
    const publicPending = await request(app).get(
      `/api/artisan-businesses/${businessId}`
    );
    assert.equal(publicPending.status, 403);

    // Other owner cannot edit or delete
    const otherEdit = await owner2
      .put(`/api/artisan-businesses/${businessId}`)
      .send({ businessName: "Hijacked Studio" });
    assert.equal(otherEdit.status, 403);

    const otherDelete = await owner2.delete(
      `/api/artisan-businesses/${businessId}`
    );
    assert.equal(otherDelete.status, 403);

    // Owner updates price & retains 1 product image
    const existingSaree = myRes.body.businesses[0].productImages[0];
    const editRes = await owner1
      .put(`/api/artisan-businesses/${businessId}`)
      .field("maxPrice", "45000")
      .field("retainedProductImages", JSON.stringify([existingSaree]));
    assert.equal(editRes.status, 200);
    assert.equal(editRes.body.business.maxPrice, 45000);
    assert.equal(editRes.body.business.productImages.length, 1);
  });

  it("handles admin verification and public Handloom & Artisan marketplace visibility", async () => {
    // Register a second business to test rejection
    const secondRes = await owner2.post("/api/artisan-businesses").send({
      businessName: "Incomplete Loom Unit",
      ownerName: "Other Weaver",
      businessDescription: "Small weaving unit with incomplete details.",
      establishmentYear: 2020,
      state: "Uttar Pradesh",
      district: "Bhadohi",
      villageOrCity: "Gyanpur",
      address: "Main Road, Gyanpur",
      pincode: "221304",
      productCategories: ["Cotton Handloom"],
      materialsUsed: ["Cotton Yarn"],
      monthlyCapacity: 20,
      minPrice: 1500,
      maxPrice: 5000,
      numberOfArtisans: 3,
      workshopDescription: "Handloom workshop with cotton looms.",
      manufacturingProcess: "Cotton yarn spinning and handloom weaving.",
      yearsOfExperience: 4,
    });
    assert.equal(secondRes.status, 201);
    rejectedBusinessId = secondRes.body.business._id;

    // Before approval: public marketplace returns 0
    const publicBefore = await request(app).get(
      "/api/artisan-businesses/public"
    );
    assert.equal(publicBefore.status, 200);
    assert.equal(publicBefore.body.businesses.length, 0);

    // Admin lists pending businesses via both /pending and ?status=Pending
    const adminPending = await admin.get("/api/admin/artisan-businesses/pending");
    assert.equal(adminPending.status, 200);
    assert.equal(adminPending.body.businesses.length, 2);

    const adminDetail = await admin.get(
      `/api/admin/artisan-businesses/${businessId}`
    );
    assert.equal(adminDetail.status, 200);
    assert.equal(adminDetail.body.business.businessName, "Kashi Zari Handloom Studio");

    const touristDenied = await tourist.get(
      "/api/admin/artisan-businesses/pending"
    );
    assert.equal(touristDenied.status, 403);

    const adminList = await admin.get(
      "/api/admin/artisan-businesses?status=pending"
    );
    assert.equal(adminList.status, 200);
    assert.equal(adminList.body.businesses.length, 2);

    // Admin approves businessId and rejects rejectedBusinessId
    const approveRes = await admin.patch(
      `/api/admin/artisan-businesses/${businessId}/approve`
    );
    assert.equal(approveRes.status, 200, JSON.stringify(approveRes.body));
    assert.equal(approveRes.body.business.verificationStatus, "Approved");

    const rejectRes = await admin
      .patch(`/api/admin/artisan-businesses/${rejectedBusinessId}/reject`)
      .send({ rejectionReason: "Upload clear workshop and loom photographs." });
    assert.equal(rejectRes.status, 200, JSON.stringify(rejectRes.body));
    assert.equal(rejectRes.body.business.verificationStatus, "Rejected");

    // Public marketplace now shows only the approved Banarasi saree studio
    const publicAfter = await request(app).get(
      "/api/artisan-businesses/public?category=Banarasi%20Saree&search=Varanasi"
    );
    assert.equal(publicAfter.status, 200);
    assert.equal(publicAfter.body.businesses.length, 1);
    assert.equal(publicAfter.body.businesses[0]._id, businessId);

    // Tourist can view approved profile and send inquiry
    const detailRes = await request(app).get(
      `/api/artisan-businesses/${businessId}`
    );
    assert.equal(detailRes.status, 200);

    const contactRes = await tourist
      .post(`/api/artisan-businesses/${businessId}/contact`)
      .send({ message: "Interested in bridal Katan silk saree custom order." });
    assert.equal(contactRes.status, 201);

    // Owner can delete their business
    const delRes = await owner2.delete(
      `/api/artisan-businesses/${rejectedBusinessId}`
    );
    assert.equal(delRes.status, 200);
  });

  it("supports generic multi-category Artisan & Handicraft businesses (Pottery & Woodcraft) end-to-end", async () => {
    const potteryRes = await owner2
      .post("/api/artisan-businesses")
      .field("businessCategory", "Artisan & Handicraft Business")
      .field("businessName", "Nizamabad Black Pottery Collective")
      .field("ownerName", "Ramesh Prajapati")
      .field("businessPhone", "+91 94481 11102")
      .field(
        "businessDescription",
        "Traditional black terracotta cookware and decorative pottery studio."
      )
      .field("establishmentYear", "2008")
      .field("state", "Uttar Pradesh")
      .field("district", "Azamgarh")
      .field("villageOrCity", "Nizamabad")
      .field("address", "Potter Lane 5, Nizamabad")
      .field("pincode", "276206")
      .field(
        "productCategories",
        JSON.stringify(["Pottery & Terracotta", "Woodcraft"])
      )
      .field(
        "products",
        JSON.stringify([
          {
            name: "Clay Pots",
            description: "Hand-thrown earthenware pots",
            materials: ["River Clay", "Mustard Oil Polish"],
            manufacturingMethod: "Wheel-thrown & smoke-fired",
          },
        ])
      )
      .field("materialsUsed", "River Clay, Natural Mineral Glaze")
      .field("monthlyCapacity", "150")
      .field("productionUnit", "Pieces")
      .field("minPrice", "250")
      .field("maxPrice", "3500")
      .field("workshopName", "Prajapati Terracotta Karkhana")
      .field("workshopSize", "1200 sq ft")
      .field("numberOfArtisans", "5")
      .field("traditionalToolsUsed", "Potter's Wheel, Kiln")
      .field(
        "workshopDescription",
        "Open-air pottery studio with traditional wood-fired kiln."
      )
      .field(
        "manufacturingProcess",
        "Clay kneading, wheel throwing, sun drying, and smoke firing."
      )
      .field("yearsOfExperience", "18")
      .attach("processImages", pngBuffer, "kiln.png");

    assert.equal(potteryRes.status, 201, JSON.stringify(potteryRes.body));
    const potteryId = potteryRes.body.business._id;
    assert.equal(potteryRes.body.business.productionUnit, "Pieces");
    assert.equal(potteryRes.body.business.products.length, 1);
    assert.equal(potteryRes.body.business.processImages.length, 1);

    // Approve via unified admin applications API
    const appsRes = await admin.get(
      "/api/admin/applications?status=pending&search=Nizamabad"
    );
    assert.equal(appsRes.status, 200);
    const appId = appsRes.body.applications[0]._id;
    assert.equal(
      (await admin.patch(`/api/admin/applications/${appId}/approve`)).status,
      200
    );

    // Discoverable in unified marketplace filtered by Pottery & Terracotta
    const marketRes = await request(app).get(
      "/api/marketplace/listings?category=Artisan%20%26%20Handicraft%20Business&artisanCategory=Pottery%20%26%20Terracotta"
    );
    assert.equal(marketRes.status, 200);
    assert.equal(marketRes.body.listings.length, 1);
    assert.equal(marketRes.body.listings[0]._id, potteryId);
    assert.equal(marketRes.body.listings[0].details.soilType, undefined);
  });
});
