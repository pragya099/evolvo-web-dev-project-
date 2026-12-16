import express from "express";

import { registerUser, loginUser } from "../controllers/authController.js";
import { getMe, updateMe, changePassword } from "../controllers/userController.js";
import protect from "../middleware/authMiddleware.js";
import { authLimiter } from "../middleware/rateLimiters.js";

const router = express.Router();

// Register a new user
router.post("/register", authLimiter, registerUser);

// Login an existing user
router.post("/login", authLimiter, loginUser);

// Currently logged-in user
router.get("/me", protect, getMe);
router.patch("/me", protect, updateMe);
router.patch("/change-password", protect, authLimiter, changePassword);

export default router;
