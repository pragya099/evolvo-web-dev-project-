import express from "express";
import protect from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";
import {
  getProductReviews,
  canReview,
  createOrUpdateReview,
  deleteReview,
  getAllReviews,
  moderateReview,
} from "../controllers/reviewController.js";

const router = express.Router();

// Public
router.get("/product/:productId", getProductReviews);

// Customer
router.get("/can-review/:productId", protect, canReview);
router.post("/", protect, createOrUpdateReview);
router.delete("/:id", protect, deleteReview);

// Admin
router.get("/admin/all", protect, adminOnly, getAllReviews);
router.patch("/:id/status", protect, adminOnly, moderateReview);

export default router;
