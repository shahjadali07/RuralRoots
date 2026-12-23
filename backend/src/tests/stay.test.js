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

describe("Farm Stay Management Module API", () => {
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const tourist = request.agent(app);
  const admin = request.agent(app);

  let approvedFarmId;
  let pendingFarmId;
  let stayId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Raghavendra Stay",
      email: "ragha.stay@example.in",
      phone: "+91 94481 77654",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "ragha.stay@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Other Farmer",
      email: "other.stay@example.in",
      phone: "+91 94180 11223",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "other.stay@example.in",
      otp: f2Reg.body.devOtp,
    });

    const tReg = await tourist.post("/api/auth/register").send({
      name: "Meera StayGuest",
      email: "meera.stay@example.in",
      phone: "+91 98450 32109",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await tourist.post("/api/auth/verify-email").send({
      email: "meera.stay@example.in",
      otp: tReg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Raghavendra Stay",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Other Farmer",
      state: "Kerala",
      district: "Wayanad",
      village: "Meppadi",
      address: "Spice Ridge",
      pincode: "673577",
    });

    const f1Res = await farmer1.post("/api/farms").send({
      farmName: "Coorg Canopy Estate",
      landArea: 10,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Misty Ridge Road",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Coffee", "Cardamom"],
    });
    approvedFarmId = f1Res.body.farm._id;
    await admin.patch(`/api/admin/farms/${approvedFarmId}/approve`);

    const f2Res = await farmer1.post("/api/farms").send({
      farmName: "Pending Hillside Plot",
      landArea: 4,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Virajpet",
      address: "Hillside Lane",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Rainfed",
      waterSources: ["Well"],
      cultivatedCrops: ["Pepper"],
    });
    pendingFarmId = f2Res.body.farm._id;
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it("creates a farm stay with image upload and blocks non-owners/tourists", async () => {
    // Tourist cannot create stay
    const touristRes = await tourist.post("/api/stays").send({
      stayName: "Unauthorized Stay",
      farmId: approvedFarmId,
      stayType: "Cottage",
      description: "Trying to create a stay as a tourist.",
      totalRooms: 2,
      maxGuests: 4,
      pricePerNight: 2500,
    });
    assert.equal(touristRes.status, 403);

    // Other farmer cannot attach stay to farmer1's farm
    const otherFarmerRes = await farmer2.post("/api/stays").send({
      stayName: "Hijacked Stay",
      farmId: approvedFarmId,
      stayType: "Cottage",
      description: "Trying to create a stay on another farmer farm.",
      totalRooms: 2,
      maxGuests: 4,
      pricePerNight: 2500,
    });
    assert.equal(otherFarmerRes.status, 403);

    // Owner farmer creates stay with multipart upload
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64"
    );
    const createRes = await farmer1
      .post("/api/stays")
      .field("stayName", "Canopy Coffee Cottage")
      .field("farmId", approvedFarmId)
      .field("stayType", "Cottage")
      .field(
        "description",
        "Timber cottage overlooking shade-grown Arabica coffee slopes."
      )
      .field("totalRooms", "3")
      .field("maxGuests", "6")
      .field("pricePerNight", "3200")
      .field("amenities", JSON.stringify(["Wi-Fi", "Organic Meals", "Hot Water"]))
      .field("checkInTime", "12:00 PM")
      .field("checkOutTime", "11:00 AM")
      .attach("images", pngBuffer, "cottage.png");

    assert.equal(createRes.status, 201, JSON.stringify(createRes.body));
    assert.equal(createRes.body.stay.stayName, "Canopy Coffee Cottage");
    assert.equal(createRes.body.stay.images.length, 1);
    assert.equal(createRes.body.stay.isAvailable, true);
    stayId = createRes.body.stay._id;
  });

  it("returns farmer stays with stats and enforces ownership on update & availability", async () => {
    const myRes = await farmer1.get("/api/stays/my-stays");
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.stays.length, 1);
    assert.equal(myRes.body.stats.totalRooms, 3);
    assert.equal(myRes.body.stats.availableStays, 1);

    // Other farmer cannot update or toggle availability
    const otherUpdate = await farmer2.put(`/api/stays/${stayId}`).send({
      stayName: "Tampered Stay",
    });
    assert.equal(otherUpdate.status, 403);

    const otherToggle = await farmer2
      .patch(`/api/stays/${stayId}/availability`)
      .send({ isAvailable: false });
    assert.equal(otherToggle.status, 403);

    // Owner updates stay details
    const updateRes = await farmer1.put(`/api/stays/${stayId}`).send({
      pricePerNight: 3600,
      totalRooms: 4,
    });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.stay.pricePerNight, 3600);
    assert.equal(updateRes.body.stay.totalRooms, 4);
  });

  it("exposes only available stays of approved farms to tourists", async () => {
    // Create stay on pending farm
    await farmer1.post("/api/stays").send({
      stayName: "Pending Farm Tent",
      farmId: pendingFarmId,
      stayType: "Tent",
      description: "Eco tent located on a farm awaiting admin approval.",
      totalRooms: 2,
      maxGuests: 4,
      pricePerNight: 1800,
    });

    // Pending farm returns 0 public stays
    const pendingPublic = await request(app).get(
      `/api/farms/${pendingFarmId}/stays`
    );
    assert.equal(pendingPublic.status, 200);
    assert.equal(pendingPublic.body.stays.length, 0);

    // Approved farm returns available stay
    const approvedPublic = await request(app).get(
      `/api/farms/${approvedFarmId}/stays`
    );
    assert.equal(approvedPublic.status, 200);
    assert.equal(approvedPublic.body.stays.length, 1);
    assert.equal(approvedPublic.body.stays[0].stayName, "Canopy Coffee Cottage");

    // Disable stay -> hidden from public farm stays
    const disableRes = await farmer1
      .patch(`/api/stays/${stayId}/availability`)
      .send({ isAvailable: false });
    assert.equal(disableRes.status, 200);
    assert.equal(disableRes.body.stay.isAvailable, false);

    const afterDisable = await request(app).get(
      `/api/farms/${approvedFarmId}/stays`
    );
    assert.equal(afterDisable.status, 200);
    assert.equal(afterDisable.body.stays.length, 0);

    // Re-enable and delete
    await farmer1
      .patch(`/api/stays/${stayId}/availability`)
      .send({ isAvailable: true });
    const delOther = await farmer2.delete(`/api/stays/${stayId}`);
    assert.equal(delOther.status, 403);

    const delOwner = await farmer1.delete(`/api/stays/${stayId}`);
    assert.equal(delOwner.status, 200);
  });
});
