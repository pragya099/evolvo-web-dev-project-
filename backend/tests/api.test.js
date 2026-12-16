/* global process */
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import mongoose from "mongoose";
import { buildApp, connectTestDb, disconnectTestDb, makeUser, auth, address } from "./helpers.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import Notification from "../models/Notification.js";

let api, admin, alice, bob, carol;
let lamp, scarce;

const placeOrder = (user, body = {}) =>
  request(api).post("/api/orders").set(auth(user.token)).send({ shippingAddress: address, paymentMethod: "cod", ...body });

const addToCart = (user, productId, quantity = 1) =>
  request(api).post("/api/cart").set(auth(user.token)).send({ productId, quantity });

const advance = async (orderId, steps) => {
  for (const [orderStatus, trackingNumber] of steps) {
    const res = await request(api)
      .patch(`/api/orders/admin/${orderId}/status`)
      .set(auth(admin.token))
      .send({ orderStatus, ...(trackingNumber ? { trackingNumber } : {}) });
    assert.equal(res.status, 200, `${orderStatus}: ${res.body.message}`);
  }
};

const deliver = (orderId) =>
  advance(orderId, [["confirmed"], ["processing"], ["shipped", "TRK123"], ["out_for_delivery"], ["delivered"]]);

describe("EVOLVO API", () => {
before(async () => {
  await connectTestDb();
  api = await buildApp();
  admin = await makeUser(api, { admin: true });
  alice = await makeUser(api);
  bob = await makeUser(api);
  carol = await makeUser(api);
});
after(disconnectTestDb);

describe("auth & security", () => {
  it("rejects weak passwords and bad types", async () => {
    const weak = await request(api).post("/api/auth/register").send({ name: "X Y", email: "weak@test.com", password: "short" });
    assert.equal(weak.status, 400);
    const typed = await request(api).post("/api/auth/register").send({ name: "X Y", email: { $ne: 1 }, password: "Passw0rd!" });
    assert.equal(typed.status, 400);
  });

  it("blocks NoSQL operator injection on login", async () => {
    const res = await request(api).post("/api/auth/login").send({ email: { $ne: null }, password: { $ne: null } });
    assert.equal(res.status, 400);
  });

  it("rejects duplicate email and wrong password", async () => {
    const dup = await request(api).post("/api/auth/register").send({ name: "Dup", email: alice.email, password: "Passw0rd!" });
    assert.equal(dup.status, 409);
    const wrong = await request(api).post("/api/auth/login").send({ email: alice.email, password: "Nope12345" });
    assert.equal(wrong.status, 401);
  });

  it("never returns the password hash", async () => {
    const res = await request(api).get("/api/auth/me").set(auth(alice.token));
    assert.equal(res.status, 200);
    assert.equal(res.body.user.password, undefined);
    assert.equal(res.body.user.email, alice.email);
  });

  it("protects routes without a token / with a forged token", async () => {
    assert.equal((await request(api).get("/api/cart")).status, 401);
    assert.equal((await request(api).get("/api/cart").set(auth("garbage"))).status, 401);
  });

  it("customer cannot reach admin routes", async () => {
    assert.equal((await request(api).get("/api/admin/dashboard").set(auth(alice.token))).status, 403);
    assert.equal((await request(api).post("/api/products").set(auth(alice.token)).send({})).status, 403);
  });

  it("updates profile and changes password", async () => {
    const upd = await request(api).patch("/api/auth/me").set(auth(alice.token)).send({ name: "Alice Updated", phone: "9123456780" });
    assert.equal(upd.status, 200);
    assert.equal(upd.body.user.name, "Alice Updated");
    const bad = await request(api).patch("/api/auth/change-password").set(auth(alice.token)).send({ currentPassword: "wrong", newPassword: "NewPassw0rd!" });
    assert.equal(bad.status, 401);
    const ok = await request(api).patch("/api/auth/change-password").set(auth(alice.token)).send({ currentPassword: alice.password, newPassword: "NewPassw0rd!" });
    assert.equal(ok.status, 200);
    const login = await request(api).post("/api/auth/login").send({ email: alice.email, password: "NewPassw0rd!" });
    assert.equal(login.status, 200);
  });
});

describe("products", () => {
  it("admin can create products; validation rejects bad price", async () => {
    const bad = await request(api).post("/api/products").set(auth(admin.token)).send({ name: "Bad", category: "Electronics", price: "abc", description: "x" });
    assert.equal(bad.status, 400);

    const mk = (body) => request(api).post("/api/products").set(auth(admin.token)).send(body);
    lamp = (await mk({ name: "Desk Lamp", category: "Study & Office", price: 900, stock: 10, description: "A lamp" })).body.product;
    scarce = (await mk({ name: "Last One Gadget", category: "Electronics", price: 500, stock: 1, description: "Only one" })).body.product;
    await mk({ name: "Headphones", category: "Electronics", price: 1500, stock: 5, description: "Sound" });
    assert.ok(lamp._id && scarce._id);
  });

  it("search handles regex characters safely (no injection / crash)", async () => {
    for (const q of ["(", "[a-", ".*", "(a+)+$", "\\"]) {
      const res = await request(api).get("/api/products").query({ q });
      assert.equal(res.status, 200, `q=${q}`);
    }
    const found = await request(api).get("/api/products").query({ q: "lamp" });
    assert.equal(found.body.products.length, 1);
  });

  it("filters, sorts, paginates and lists categories", async () => {
    const res = await request(api).get("/api/products").query({ category: "Electronics", sort: "price_desc", limit: 1 });
    assert.equal(res.body.products[0].name, "Headphones");
    assert.equal(res.body.pagination.total, 2);
    assert.equal((await request(api).get("/api/products").query({ minPrice: "abc" })).status, 400);
    const cats = await request(api).get("/api/products/categories");
    assert.deepEqual(cats.body.categories.map((c) => c.name).sort(), ["Electronics", "Study & Office"]);
  });

  it("invalid id → 400, unknown id → 404", async () => {
    assert.equal((await request(api).get("/api/products/not-an-id")).status, 400);
    assert.equal((await request(api).get(`/api/products/${new mongoose.Types.ObjectId()}`)).status, 404);
  });
});

describe("cart & wishlist", () => {
  it("returns the same shape from every cart endpoint and enforces stock", async () => {
    const add = await addToCart(alice, lamp._id, 2);
    const get = await request(api).get("/api/cart").set(auth(alice.token));
    for (const res of [add, get]) {
      assert.equal(res.status, 200);
      assert.equal(res.body.totalItems, 2);
      assert.equal(res.body.subtotal, 1800);
      assert.equal(res.body.cart.items.length, 1);
    }
    assert.equal((await addToCart(alice, lamp._id, 99)).status, 400);
    assert.equal((await addToCart(alice, lamp._id, 1.5)).status, 400);

    const upd = await request(api).patch(`/api/cart/${lamp._id}`).set(auth(alice.token)).send({ quantity: 3 });
    assert.equal(upd.body.totalItems, 3);
    const del = await request(api).delete(`/api/cart/${lamp._id}`).set(auth(alice.token));
    assert.equal(del.body.totalItems, 0);
    assert.equal(del.body.subtotal, 0);
  });

  it("wishlist add/remove and invalid id handling", async () => {
    const add = await request(api).post("/api/wishlist").set(auth(alice.token)).send({ productId: lamp._id });
    assert.equal(add.body.products.length, 1);
    await request(api).post("/api/wishlist").set(auth(alice.token)).send({ productId: lamp._id });
    assert.equal((await request(api).get("/api/wishlist").set(auth(alice.token))).body.products.length, 1);
    assert.equal((await request(api).delete("/api/wishlist/xyz").set(auth(alice.token))).status, 400);
    const rem = await request(api).delete(`/api/wishlist/${lamp._id}`).set(auth(alice.token));
    assert.equal(rem.body.products.length, 0);
  });
});

describe("orders, coupons & stock", () => {
  it("rejects empty cart, bad address and unavailable online payment", async () => {
    assert.equal((await placeOrder(alice)).status, 400);
    await addToCart(alice, lamp._id, 1);
    assert.equal((await placeOrder(alice, { shippingAddress: { fullName: "x" } })).status, 400);
    assert.equal((await placeOrder(alice, { paymentMethod: "online" })).status, 501);
    assert.equal((await placeOrder(alice, { paymentMethod: "bitcoin" })).status, 400);
    await request(api).delete("/api/cart/clear").set(auth(alice.token));
  });

  it("applies a coupon on the server, tracks usage, enforces per-user limit", async () => {
    const created = await request(api).post("/api/coupons").set(auth(admin.token)).send({
      code: "save10", discountType: "percentage", discountValue: 10, minOrderAmount: 500,
      maxDiscount: 150, usageLimit: 5, perUserLimit: 1, expiresAt: new Date(Date.now() + 86400000).toISOString(),
    });
    assert.equal(created.status, 201);

    await addToCart(bob, lamp._id, 2); // 1800
    const validate = await request(api).post("/api/coupons/validate").set(auth(bob.token)).send({ code: "SAVE10", subtotal: 999999 });
    assert.equal(validate.body.subtotal, 1800, "subtotal comes from the server cart, not the client");
    assert.equal(validate.body.discountAmount, 150, "capped by maxDiscount");

    const order = await placeOrder(bob, { couponCode: "save10" });
    assert.equal(order.status, 201);
    assert.equal(order.body.order.totalAmount, 1650);
    assert.equal(order.body.order.discountAmount, 150);
    assert.equal((await Coupon.findOne({ code: "SAVE10" })).usageCount, 1);
    assert.equal((await Product.findById(lamp._id)).stock, 8);

    await addToCart(bob, lamp._id, 1);
    const again = await placeOrder(bob, { couponCode: "SAVE10" });
    assert.equal(again.status, 400, "per-user limit now actually works");
    await request(api).delete("/api/cart/clear").set(auth(bob.token));

    // customer cancellation restores stock and coupon usage
    const cancel = await request(api).patch(`/api/orders/${order.body.order._id}/cancel`).set(auth(bob.token));
    assert.equal(cancel.status, 200);
    assert.equal((await Product.findById(lamp._id)).stock, 10);
    assert.equal((await Coupon.findOne({ code: "SAVE10" })).usageCount, 0);
    assert.equal((await request(api).patch(`/api/orders/${order.body.order._id}/cancel`).set(auth(bob.token))).status, 400);
  });

  it("cannot oversell: two buyers race for the last unit", async () => {
    await addToCart(alice, scarce._id, 1);
    await addToCart(bob, scarce._id, 1);
    const [a, b] = await Promise.all([placeOrder(alice), placeOrder(bob)]);
    const codes = [a.status, b.status].sort();
    assert.deepEqual(codes, [201, 409]);
    assert.equal((await Product.findById(scarce._id)).stock, 0);
    await request(api).delete("/api/cart/clear").set(auth(alice.token));
    await request(api).delete("/api/cart/clear").set(auth(bob.token));
  });

  it("a customer cannot read someone else's order; order-placed notification exists", async () => {
    await addToCart(carol, lamp._id, 1);
    const order = (await placeOrder(carol)).body.order;
    assert.equal((await request(api).get(`/api/orders/${order._id}`).set(auth(alice.token))).status, 404);
    assert.equal((await request(api).get(`/api/orders/${order._id}`).set(auth(carol.token))).status, 200);
    assert.ok(await Notification.findOne({ user: carol.id, title: "Order placed" }));
    await request(api).patch(`/api/orders/${order._id}/cancel`).set(auth(carol.token));
  });

  it("enforces the order status state machine and marks COD paid on delivery", async () => {
    await addToCart(carol, lamp._id, 1);
    const order = (await placeOrder(carol)).body.order;
    const set = (orderStatus, extra = {}) =>
      request(api).patch(`/api/orders/admin/${order._id}/status`).set(auth(admin.token)).send({ orderStatus, ...extra });

    assert.equal((await set("shipped")).status, 400, "cannot skip steps");
    assert.equal((await set("confirmed")).status, 200);
    assert.equal((await set("processing")).status, 200);
    assert.equal((await set("shipped")).status, 400, "tracking number required");
    assert.equal((await set("shipped", { trackingNumber: "ABC123" })).status, 200);
    assert.equal((await request(api).patch(`/api/orders/${order._id}/cancel`).set(auth(carol.token))).status, 400, "shipped orders can't be cancelled");
    assert.equal((await set("confirmed")).status, 400, "no going backwards");
    assert.equal((await set("out_for_delivery")).status, 200);
    const done = await set("delivered");
    assert.equal(done.body.order.paymentStatus, "paid");
    assert.ok(done.body.order.deliveredAt);
    assert.equal((await set("processing")).status, 400, "delivered is final");

    const track = await request(api).get(`/api/shipping/track/${order._id}`).set(auth(carol.token));
    assert.equal(track.body.tracking.status, "delivered");
    assert.equal(track.body.tracking.trackingNumber, "ABC123");
    assert.ok(track.body.tracking.history.length >= 6);
    assert.ok(await Notification.findOne({ user: carol.id, title: "Order delivered" }));
  });
});

describe("reviews", () => {
  it("only buyers with a delivered order can review; ratings are aggregated", async () => {
    const before = await request(api).post("/api/reviews").set(auth(bob.token)).send({ productId: lamp._id, rating: 5 });
    assert.equal(before.status, 403);

    const can = await request(api).get(`/api/reviews/can-review/${lamp._id}`).set(auth(carol.token));
    assert.equal(can.body.canReview, true);

    assert.equal((await request(api).post("/api/reviews").set(auth(carol.token)).send({ productId: lamp._id, rating: 9 })).status, 400);
    const ok = await request(api).post("/api/reviews").set(auth(carol.token)).send({ productId: lamp._id, rating: 4, comment: "Nice lamp" });
    assert.equal(ok.status, 201);

    // Second customer with a delivered order
    await addToCart(alice, lamp._id, 1);
    const o = (await placeOrder(alice)).body.order;
    await deliver(o._id);
    await request(api).post("/api/reviews").set(auth(alice.token)).send({ productId: lamp._id, rating: 2 });

    let list = await request(api).get(`/api/reviews/product/${lamp._id}`);
    assert.equal(list.body.summary.count, 2);
    assert.equal(list.body.summary.average, 3);

    // reviewing again updates instead of duplicating
    await request(api).post("/api/reviews").set(auth(alice.token)).send({ productId: lamp._id, rating: 4 });
    list = await request(api).get(`/api/reviews/product/${lamp._id}`);
    assert.equal(list.body.summary.count, 2);
    assert.equal(list.body.summary.average, 4);

    // admin hides one → average recalculated
    const hide = await request(api).patch(`/api/reviews/${ok.body.review._id}/status`).set(auth(admin.token)).send({ status: "hidden" });
    assert.equal(hide.status, 200);
    list = await request(api).get(`/api/reviews/product/${lamp._id}`);
    assert.equal(list.body.summary.count, 1);
    assert.equal((await request(api).patch(`/api/reviews/${ok.body.review._id}/status`).set(auth(alice.token)).send({ status: "approved" })).status, 403);
  });
});

describe("resale: ownership, moderation, purchase, transfer", () => {
  let listing, aliceOrderId;

  it("only delivered, owned items are eligible", async () => {
    const before = await request(api).get("/api/resale/eligible").set(auth(bob.token));
    assert.equal(before.body.count, 0, "bob owns nothing delivered");

    const eligible = await request(api).get("/api/resale/eligible").set(auth(alice.token));
    assert.equal(eligible.body.count, 1);
    aliceOrderId = eligible.body.items[0].orderId;
  });

  it("rejects listing items the seller does not own or at inflated prices", async () => {
    const body = { orderId: aliceOrderId, productId: lamp._id, condition: "good", askingPrice: 500, description: "Works great" };
    assert.equal((await request(api).post("/api/resale").set(auth(bob.token)).send(body)).status, 403, "not bob's order");
    assert.equal((await request(api).post("/api/resale").set(auth(alice.token)).send({ ...body, askingPrice: 99999 })).status, 400);
    assert.equal((await request(api).post("/api/resale").set(auth(alice.token)).send({ ...body, condition: "mint" })).status, 400);
    assert.equal((await request(api).post("/api/resale").set(auth(alice.token)).send({ ...body, images: ["javascript:alert(1)"] })).status, 400);
  });

  it("creates a pending listing, hidden until admin approves", async () => {
    const res = await request(api).post("/api/resale").set(auth(alice.token)).send({
      orderId: aliceOrderId, productId: lamp._id, condition: "like_new", askingPrice: 500, description: "Barely used",
      images: ["data:image/jpeg;base64,/9j/4AAQSkZJRg=="],
    });
    assert.equal(res.status, 201);
    listing = res.body.listing;
    assert.equal(listing.status, "pending_review");

    assert.equal((await request(api).get("/api/resale")).body.total, 0);
    assert.equal((await request(api).get(`/api/resale/${listing._id}`)).status, 404);
    // same unit cannot be listed twice
    const dup = await request(api).post("/api/resale").set(auth(alice.token)).send({
      orderId: aliceOrderId, productId: lamp._id, condition: "good", askingPrice: 400, description: "again",
    });
    assert.equal(dup.status, 409);
    assert.equal((await request(api).get("/api/resale/eligible").set(auth(alice.token))).body.count, 0);
  });

  it("moderation: rejection needs a reason; approval notifies the seller", async () => {
    assert.equal((await request(api).get("/api/resale/admin/pending").set(auth(alice.token))).status, 403);
    assert.equal((await request(api).patch(`/api/resale/${listing._id}/review`).set(auth(admin.token)).send({ decision: "rejected" })).status, 400);
    const ok = await request(api).patch(`/api/resale/${listing._id}/review`).set(auth(admin.token)).send({ decision: "approved" });
    assert.equal(ok.status, 200);
    assert.ok(await Notification.findOne({ user: alice.id, title: "Listing approved" }));
    const pub = await request(api).get("/api/resale");
    assert.equal(pub.body.total, 1);
    assert.equal(pub.body.listings[0].images.length, 1);
  });

  it("seller cannot buy their own listing; buyer purchase is atomic", async () => {
    const stockBefore = (await Product.findById(lamp._id)).stock;
    const buy = (user) => request(api).post(`/api/resale/${listing._id}/buy`).set(auth(user.token)).send({ shippingAddress: address, paymentMethod: "cod" });
    assert.equal((await buy(alice)).status, 400);
    assert.equal((await request(api).post(`/api/resale/${listing._id}/buy`).set(auth(bob.token)).send({ shippingAddress: address, paymentMethod: "online" })).status, 501);

    const [b1, b2] = await Promise.all([buy(bob), buy(carol)]);
    assert.deepEqual([b1.status, b2.status].sort(), [201, 409]);
    const winner = b1.status === 201 ? { user: bob, res: b1 } : { user: carol, res: b2 };

    assert.equal(winner.res.body.order.totalAmount, 500);
    assert.equal((await request(api).get("/api/resale")).body.total, 0, "sold items leave the marketplace");
    assert.ok(await Notification.findOne({ user: alice.id, title: "Your item sold!" }));

    // cancelling the buyer's order puts the item back on sale
    const cancel = await request(api).patch(`/api/orders/${winner.res.body.order._id}/cancel`).set(auth(winner.user.token));
    assert.equal(cancel.status, 200);
    assert.equal((await request(api).get("/api/resale")).body.total, 1);
    assert.equal((await Product.findById(lamp._id)).stock, stockBefore, "resale orders never touch catalogue stock");

    // buy again and let it be delivered → ownership transfers
    const again = await buy(bob);
    assert.equal(again.status, 201);
    await deliver(again.body.order._id);

    const bobEligible = await request(api).get("/api/resale/eligible").set(auth(bob.token));
    assert.equal(bobEligible.body.count, 1, "buyer now owns the item and can resell it");
    const aliceEligible = await request(api).get("/api/resale/eligible").set(auth(alice.token));
    assert.equal(aliceEligible.body.count, 0, "seller no longer owns it");
  });
});

describe("admin", () => {
  it("dashboard, users and product management work", async () => {
    const dash = await request(api).get("/api/admin/dashboard").set(auth(admin.token));
    assert.equal(dash.status, 200);
    assert.ok(dash.body.stats.orders.total > 0);
    assert.ok(dash.body.stats.paidRevenue > 0);

    const users = await request(api).get("/api/admin/users").set(auth(admin.token)).query({ search: "(" });
    assert.equal(users.status, 200);

    const all = await request(api).get("/api/products/admin/all").set(auth(admin.token));
    assert.equal(all.body.products.length, 3);

    const del = await request(api).delete(`/api/products/${scarce._id}`).set(auth(admin.token));
    assert.equal(del.status, 200);
    assert.equal((await request(api).get(`/api/products/${scarce._id}`)).status, 404);
    assert.equal((await request(api).get("/api/products/admin/all").set(auth(admin.token))).body.products.length, 3, "archived products stay visible to admin");
  });

  it("admins cannot deactivate themselves; deactivated users are locked out", async () => {
    assert.equal((await request(api).patch(`/api/admin/users/${admin.id}/status`).set(auth(admin.token)).send({ isActive: false })).status, 400);
    const off = await request(api).patch(`/api/admin/users/${carol.id}/status`).set(auth(admin.token)).send({ isActive: false });
    assert.equal(off.status, 200);
    assert.equal((await request(api).get("/api/auth/me").set(auth(carol.token))).status, 403);
  });

  it("notifications: list, mark read, delete", async () => {
    const list = await request(api).get("/api/notifications").set(auth(alice.token));
    assert.ok(list.body.unreadCount > 0);
    const first = list.body.notifications[0];
    assert.equal((await request(api).patch(`/api/notifications/${first._id}/read`).set(auth(alice.token))).status, 200);
    assert.equal((await request(api).patch(`/api/notifications/${first._id}/read`).set(auth(bob.token))).status, 404, "cannot touch others' notifications");
    assert.equal((await request(api).patch("/api/notifications/read-all").set(auth(alice.token))).status, 200);
    assert.equal((await request(api).get("/api/notifications").set(auth(alice.token))).body.unreadCount, 0);
  });
});

it("order totals in DB are consistent", async () => {
  const orders = await Order.find();
  for (const o of orders) {
    const items = o.items.reduce((s, i) => s + i.price * i.quantity, 0);
    assert.equal(o.subtotal, items);
    assert.equal(o.totalAmount, Math.round((o.subtotal - o.discountAmount + o.shippingFee) * 100) / 100);
  }
});

});

describe("app.js wiring & error handling", () => {
  before(async () => {
    await connectTestDb();
    api = await buildApp();
  });
  after(disconnectTestDb);

  it("health check and unknown routes", async () => {
    if (process.env.TEST_USE_APP !== "1") return;
    assert.equal((await request(api).get("/api/health")).status, 200);
    assert.equal((await request(api).get("/api/nope")).status, 404);
  });

  it("malformed JSON → 400, product validation error → 400 (not 500)", async () => {
    if (process.env.TEST_USE_APP !== "1") return;
    const bad = await request(api).post("/api/auth/login").set("Content-Type", "application/json").send("{bad json");
    assert.equal(bad.status, 400);
    const adminLogin = await makeUser(api, { admin: true });
    const short = await request(api).post("/api/products").set(auth(adminLogin.token)).send({ name: "A", category: "X", price: 10, description: "d" });
    assert.equal(short.status, 400);
  });

  it("strips Mongo operators from request bodies", async () => {
    if (process.env.TEST_USE_APP !== "1") return;
    const res = await request(api).post("/api/auth/login").send({ email: { $gt: "" }, password: "x" });
    assert.equal(res.status, 400);
  });
});
