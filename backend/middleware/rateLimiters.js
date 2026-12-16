/* global process */
import { rateLimit } from "express-rate-limit";

const skipInTests = () => process.env.NODE_ENV === "test";

const message = (text) => ({ success: false, message: text });

// Brute-force protection for login / register / password change
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: message("Too many attempts. Please try again in 15 minutes."),
});

// General API protection
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTests,
  message: message("Too many requests. Please slow down."),
});
