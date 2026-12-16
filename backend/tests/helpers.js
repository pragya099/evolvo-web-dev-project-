/* global process */
import express from "express";
import mongoose from "mongoose";
import request from "supertest";

import authRoutes from "../routes/authRoutes.js";
import productRoutes from "../routes/productRoutes.js";
import cartRoutes from "../routes/cartRoutes.js";
import wishlistRoutes from "../routes/wishlistRoutes.js";
import orderRoutes from "../routes/orderRoutes.js";
import couponRoutes from "../routes/couponRoutes.js";
import reviewRoutes from "../routes/reviewRoutes.js";
import resaleRoutes from "../routes/resaleRoutes.js";
import shippingRoutes from "../routes/shippingRoutes.js";
import notificationRoutes from "../routes/notificationRoutes.js";
import adminRoutes from "../routes/adminRoutes.js";
import User from "../models/User.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-test-secret-123";

// Set TEST_USE_APP=1 to run the same suite against the real app.js
export const buildApp = async () => {
  if (process.env.TEST_USE_APP === "1") {
    return (await import("../app.js")).default;
  }

  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/cart", cartRoutes);
  app.use("/api/wishlist", wishlistRoutes);
  app.use("/api/orders", orderRoutes);
  app.use("/api/coupons", couponRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/resale", resaleRoutes);
  app.use("/api/shipping", shippingRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => res.status(err.status || 500).json({ success: false, message: err.message }));
  return app;
};

export const connectTestDb = async () => {
  await mongoose.connect(process.env.TEST_MONGO_URI || "mongodb://127.0.0.1:27017/?directConnection=true", {
    dbName: "evolvo_test",
  });
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};

export const disconnectTestDb = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

let counter = 0;
export const makeUser = async (api, { admin = false } = {}) => {
  counter += 1;
  const email = `user${counter}_${Date.now()}@test.com`;
  const password = "Passw0rd!";
  if (admin) {
    await User.create({ name: "Admin Tester", email, password, role: "admin" });
    const login = await request(api).post("/api/auth/login").send({ email, password });
    return { token: login.body.token, id: login.body.user.id, email, password };
  }
  const res = await request(api).post("/api/auth/register").send({ name: `Tester ${counter}`, email, password, phone: "9876543210" });
  return { token: res.body.token, id: res.body.user.id, email, password };
};

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export const address = {
  fullName: "Test Buyer",
  phone: "9876543210",
  addressLine: "12 MG Road",
  city: "Ghaziabad",
  state: "Uttar Pradesh",
  postalCode: "201206",
  country: "India",
};
