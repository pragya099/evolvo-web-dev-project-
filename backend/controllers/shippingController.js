import mongoose from "mongoose";
import Order from "../models/Order.js";
import { changeOrderStatus } from "../Services/orderService.js";

const SHIPPING_STATUSES = ["shipped", "out_for_delivery", "delivered"];

// GET /api/shipping/track/:orderId
// A customer can only view tracking for their own order.
// Tracking data is entered manually by an admin; no courier API is integrated.
export const trackMyOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id })
      .select("orderStatus trackingNumber createdAt updatedAt items shippingAddress statusHistory totalAmount paymentMethod paymentStatus")
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.status(200).json({
      success: true,
      tracking: {
        orderId: order._id,
        status: order.orderStatus,
        trackingNumber: order.trackingNumber || "",
        placedAt: order.createdAt,
        lastUpdatedAt: order.updatedAt,
        history: order.statusHistory || [],
        items: order.items,
        shippingAddress: order.shippingAddress,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        carrierIntegration: false,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/shipping/admin/:orderId
export const updateShipment = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { trackingNumber, orderStatus } = req.body;

    if (!mongoose.isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    if (orderStatus !== undefined && !SHIPPING_STATUSES.includes(orderStatus)) {
      return res.status(400).json({
        success: false,
        message: `orderStatus must be one of: ${SHIPPING_STATUSES.join(", ")}`,
      });
    }

    if (
      trackingNumber !== undefined &&
      (typeof trackingNumber !== "string" || trackingNumber.trim().length > 120)
    ) {
      return res.status(400).json({
        success: false,
        message: "Tracking number must be a string of at most 120 characters",
      });
    }

    const order = await changeOrderStatus(orderId, orderStatus, { trackingNumber });

    res.status(200).json({
      success: true,
      message: "Shipment updated successfully",
      shipment: {
        orderId: order._id,
        orderStatus: order.orderStatus,
        trackingNumber: order.trackingNumber,
        updatedAt: order.updatedAt,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};
