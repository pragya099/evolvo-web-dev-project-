/* global process */

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import couponRoutes from "./routes/couponRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import resaleRoutes from "./routes/resaleRoutes.js";
import shippingRoutes from "./routes/shippingRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";

import { sanitizeInput } from "./middleware/security.js";
import { apiLimiter } from "./middleware/rateLimiters.js";

const app = express();

// Needed so rate limiting sees the real client IP behind a hosting proxy
app.set("trust proxy", 1);

// Security middleware
app.use(helmet());

// CLIENT_URL may hold several comma-separated origins
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use("/api", apiLimiter);

// Request parsing (1 MB: resale listings carry up to 4 small compressed images)
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(sanitizeInput);

// Development logging
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// API routes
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

// Health check
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "EVOLVO backend is running successfully!",
    environment: process.env.NODE_ENV || "development",
  });
});

// Unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

// Central error handler: turns known errors into clean 4xx responses
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(", ");
  } else if (err.name === "CastError") {
    status = 400;
    message = "Invalid identifier or value supplied";
  } else if (err.code === 11000) {
    status = 409;
    message = "A record with these details already exists";
  } else if (err.type === "entity.too.large") {
    status = 413;
    message = "Request is too large";
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Malformed JSON in request body";
  }

  if (status >= 500) {
    console.error(err);
    if (process.env.NODE_ENV === "production") message = "Internal server error";
  }

  res.status(status).json({
    success: false,
    message: message || "Something went wrong",
  });
});

export default app;
