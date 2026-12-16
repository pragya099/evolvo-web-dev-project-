import express from "express";
import protect from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

import {
  getApprovedListings,
  getListingById,
  getEligibleItems,
  createListing,
  getMyListings,
  updateMyListing,
  removeMyListing,
  buyListing,
  getPendingListings,
  getAllListingsAdmin,
  reviewListing,
} from "../controllers/resaleController.js";

const router = express.Router();

// Public
router.get("/", getApprovedListings);

// Seller (static paths first so they are not captured by "/:id")
router.get("/eligible", protect, getEligibleItems);
router.get("/my-listings", protect, getMyListings);
router.post("/", protect, createListing);

// Admin
router.get("/admin/pending", protect, adminOnly, getPendingListings);
router.get("/admin/all", protect, adminOnly, getAllListingsAdmin);
router.patch("/:id/review", protect, adminOnly, reviewListing);

// Single listing / buyer / seller actions
router.get("/:id", getListingById);
router.post("/:id/buy", protect, buyListing);
router.patch("/:id", protect, updateMyListing);
router.delete("/:id", protect, removeMyListing);

export default router;
