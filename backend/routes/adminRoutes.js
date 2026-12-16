
import express from "express";
import protect from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

import {
  getDashboardStats,
  getAdminUsers,
  updateUserStatus,
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, adminOnly);

router.get("/dashboard", getDashboardStats);
router.get("/users", getAdminUsers);
router.patch("/users/:userId/status", updateUserStatus);

export default router;
