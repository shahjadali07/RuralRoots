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

describe("Shopping Cart & Order Management API", () => {
  const buyer = request.agent(app);
  const farmer1 = request.agent(app);
  const farmer2 = request.agent(app);
  const admin = request.agent(app);

  let product1Id;
  let product2Id;
  let multiOrderId;
  let singleOrderId;

  before(async () => {
    mongoServer = await MongoMemoryServer.create({
      instance: { launchTimeout: 30000 },
    });
    await connectDB(mongoServer.getUri());
    await ensureSeededAdmin();

    const bReg = await buyer.post("/api/auth/register").send({
      name: "Aarav Buyer",
      email: "aarav.orders@example.in",
      phone: "+91 98450 55443",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "tourist",
    });
    await buyer.post("/api/auth/verify-email").send({
      email: "aarav.orders@example.in",
      otp: bReg.body.devOtp,
    });

    const f1Reg = await farmer1.post("/api/auth/register").send({
      name: "Kaveri Farmer",
      email: "kaveri.orders@example.in",
      phone: "+91 94481 55441",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer1.post("/api/auth/verify-email").send({
      email: "kaveri.orders@example.in",
      otp: f1Reg.body.devOtp,
    });

    const f2Reg = await farmer2.post("/api/auth/register").send({
      name: "Devika Farmer",
      email: "devika.orders@example.in",
      phone: "+91 94180 55442",
      password: "Password@123",
      confirmPassword: "Password@123",
      role: "farmer",
    });
    await farmer2.post("/api/auth/verify-email").send({
      email: "devika.orders@example.in",
      otp: f2Reg.body.devOtp,
    });

    await admin.post("/api/auth/login").send({
      email: env.adminEmail,
      password: env.adminPassword,
    });

    await farmer1.post("/api/farmers/profile").send({
      fullName: "Kaveri Farmer",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Estate 1",
      pincode: "571201",
    });

    await farmer2.post("/api/farmers/profile").send({
      fullName: "Devika Farmer",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Orchard 2",
      pincode: "175123",
    });

    const f1 = await farmer1.post("/api/farms").send({
      farmName: "Kaveri Spice Farm",
      landArea: 6,
      landAreaUnit: "Acre",
      state: "Karnataka",
      district: "Kodagu",
      village: "Madikeri",
      address: "Estate 1",
      soilType: "Red Loamy",
      farmingType: "Organic",
      irrigationType: "Drip Irrigation",
      waterSources: ["Stream"],
      cultivatedCrops: ["Pepper"],
    });
    const farm1Id = f1.body.farm._id;
    await admin.patch(`/api/admin/farms/${farm1Id}/approve`);

    const f2 = await farmer2.post("/api/farms").send({
      farmName: "Tirthan Apple Orchard",
      landArea: 4,
      landAreaUnit: "Acre",
      state: "Himachal Pradesh",
      district: "Kullu",
      village: "Tirthan",
      address: "Orchard 2",
      soilType: "Alluvial",
      farmingType: "Organic",
      irrigationType: "Sprinkler",
      waterSources: ["River"],
      cultivatedCrops: ["Apples"],
    });
    const farm2Id = f2.body.farm._id;
    await admin.patch(`/api/admin/farms/${farm2Id}/approve`);

    const p1 = await farmer1.post("/api/products").send({
      farmId: farm1Id,
      productName: "Organic Black Pepper",
      description: "Tellicherry grade pepper from Kodagu.",
      category: "Spices & Plantation",
      quantity: 20,
      unit: "kg",
      price: 600,
      minimumOrderQuantity: 2,
      qualityGrade: "Grade A",
      organicStatus: "Organic",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-05",
    });
    product1Id = p1.body.product._id;

    const p2 = await farmer2.post("/api/products").send({
      farmId: farm2Id,
      productName: "Kinnaur Royal Apples",
      description: "Crisp high-altitude Himalayan apples.",
      category: "Fruits",
      quantity: 15,
      unit: "kg",
      price: 250,
      minimumOrderQuantity: 2,
      qualityGrade: "Grade A",
      organicStatus: "Organic",
      harvestDate: "2026-12-01",
      availabilityDate: "2026-12-05",
    });
    product2Id = p2.body.product._id;
  });

  after(async () => {
    await disconnectDB();
    if (mongoServer) await mongoServer.stop();
  });

  it("validates stock and manages shopping cart across multiple farmers", async () => {
    // Rejects exceeding stock
    const tooMuch = await buyer.post("/api/cart").send({
      productId: product1Id,
      quantity: 50,
    });
    assert.equal(tooMuch.status, 400);

    // Rejects below MOQ
    const tooLow = await buyer.post("/api/cart").send({
      productId: product1Id,
      quantity: 1,
    });
    assert.equal(tooLow.status, 400);

    // Add both products
    const add1 = await buyer.post("/api/cart").send({
      productId: product1Id,
      quantity: 3,
    });
    assert.equal(add1.status, 201);

    const add2 = await buyer.post("/api/cart").send({
      productId: product2Id,
      quantity: 2,
    });
    assert.equal(add2.status, 201);
    assert.equal(add2.body.cart.items.length, 2);
    // 3*600 + 2*250 = 2300 (>= 1000 => free delivery)
    assert.equal(add2.body.cart.subtotal, 2300);
    assert.equal(add2.body.cart.deliveryFee, 0);
    assert.equal(add2.body.cart.totalAmount, 2300);

    // Update item quantity
    const item2Id = add2.body.cart.items[1]._id;
    const upd = await buyer.put(`/api/cart/${item2Id}`).send({ quantity: 4 });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.cart.subtotal, 2800);
  });

  it("places a multi-farmer order atomically, prevents duplicate idempotency key, and decrements inventory", async () => {
    const payload = {
      buyerName: "Aarav Buyer",
      mobileNumber: "+91 98450 55443",
      completeAddress: "14 MG Road, Indiranagar",
      state: "Karnataka",
      district: "Bengaluru Urban",
      pincode: "560038",
      instructions: "Call on arrival",
      paymentMethod: "UPI",
      idempotencyKey: "idem-order-1",
    };

    const res = await buyer.post("/api/orders").send(payload);
    assert.equal(res.status, 201);
    assert.ok(res.body.order.orderId.startsWith("RR-"));
    assert.equal(res.body.order.farmerFulfillments.length, 2);
    assert.equal(res.body.order.totalAmount, 2800);
    multiOrderId = res.body.order.orderId;

    // Duplicate idempotencyKey returns existing order without creating a second one
    const dup = await buyer.post("/api/orders").send(payload);
    assert.equal(dup.status, 200);
    assert.equal(dup.body.order.orderId, multiOrderId);

    // Cart is now empty
    const cartRes = await buyer.get("/api/cart");
    assert.equal(cartRes.body.cart.items.length, 0);

    // Inventory decremented: 20 - 3 = 17, 15 - 4 = 11
    const p1Check = await request(app).get(`/api/products/${product1Id}`);
    assert.equal(p1Check.body.product.quantity, 17);
    const p2Check = await request(app).get(`/api/products/${product2Id}`);
    assert.equal(p2Check.body.product.quantity, 11);
  });

  it("enforces farmer fulfillment isolation, valid transitions, shipment updates, and tracking", async () => {
    const f1Orders = await farmer1.get("/api/farmer/orders");
    assert.equal(f1Orders.status, 200);
    assert.equal(f1Orders.body.orders.length, 1);
    assert.equal(f1Orders.body.orders[0].fulfillment.subtotal, 1800);

    // Invalid transition Pending -> Delivered
    const invalid = await farmer1
      .patch(`/api/farmer/orders/${multiOrderId}/status`)
      .send({ status: "Delivered" });
    assert.equal(invalid.status, 400);

    // Valid transitions for farmer1
    for (const status of [
      "Confirmed",
      "Processing",
      "Ready for Dispatch",
      "Shipped",
      "Delivered",
    ]) {
      const step = await farmer1
        .patch(`/api/farmer/orders/${multiOrderId}/status`)
        .send({
          status,
          carrier: status === "Shipped" ? "India Post Parcel" : "",
          trackingNumber: status === "Shipped" ? "IP-998877" : "",
        });
      assert.equal(step.status, 200);
    }

    // Farmer2 hasn't confirmed yet, so parent order status remains Pending
    const trackBefore = await buyer.get(`/api/orders/${multiOrderId}/tracking`);
    assert.equal(trackBefore.status, 200);
    assert.equal(trackBefore.body.tracking.currentStatus, "Pending");

    // Complete farmer2 fulfillment -> parent becomes Delivered & Paid
    for (const status of [
      "Confirmed",
      "Processing",
      "Ready for Dispatch",
      "Shipped",
      "Delivered",
    ]) {
      const step = await farmer2
        .patch(`/api/farmer/orders/${multiOrderId}/status`)
        .send({ status });
      assert.equal(step.status, 200);
    }

    const trackAfter = await buyer.get(`/api/orders/${multiOrderId}/tracking`);
    assert.equal(trackAfter.status, 200);
    assert.equal(trackAfter.body.tracking.currentStatus, "Delivered");
    assert.equal(trackAfter.body.tracking.paymentStatus, "Paid");
    assert.ok(trackAfter.body.tracking.timeline.length >= 11);
  });

  it("allows buyer to cancel a pending order and restores product inventory", async () => {
    await buyer.post("/api/cart").send({ productId: product1Id, quantity: 2 });
    const orderRes = await buyer.post("/api/orders").send({
      buyerName: "Aarav Buyer",
      mobileNumber: "+91 98450 55443",
      completeAddress: "14 MG Road, Indiranagar",
      state: "Karnataka",
      district: "Bengaluru Urban",
      pincode: "560038",
      paymentMethod: "Cash on Delivery",
    });
    assert.equal(orderRes.status, 201);
    singleOrderId = orderRes.body.order.orderId;

    // Farmer2 cannot access Farmer1's single-farmer order
    const crossFarmer = await farmer2.get(`/api/farmer/orders/${singleOrderId}`);
    assert.equal(crossFarmer.status, 403);

    // Stock should be 17 - 2 = 15
    const beforeCancel = await request(app).get(`/api/products/${product1Id}`);
    assert.equal(beforeCancel.body.product.quantity, 15);

    const cancelRes = await buyer.patch(`/api/orders/${singleOrderId}/cancel`);
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.body.order.orderStatus, "Cancelled");

    // Stock restored to 17
    const afterCancel = await request(app).get(`/api/products/${product1Id}`);
    assert.equal(afterCancel.body.product.quantity, 17);
  });
});
