
import express from "express";
import protect from "../middleware/authMiddleware.js";
import { adminOnly } from "../middleware/adminMiddleware.js";

import {
  trackMyOrder,
  updateShipment,
} from "../controllers/shippingController.js";

const router = express.Router();

router.get("/track/:orderId", protect, trackMyOrder);
router.patch("/admin/:orderId", protect, adminOnly, updateShipment);

export default router;
