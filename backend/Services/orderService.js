import mongoose from "mongoose";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import Coupon from "../models/Coupon.js";
import ResaleListing from "../models/ResaleListing.js";
import { createNotification } from "./notificationService.js";

export const httpError = (status, message) =>
  Object.assign(new Error(message), { status });

// Allowed forward moves of an order. Anything else is rejected.
export const ORDER_TRANSITIONS = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

const STATUS_LABELS = {
  confirmed: "confirmed",
  processing: "being prepared",
  shipped: "shipped",
  out_for_delivery: "out for delivery",
  delivered: "delivered",
  cancelled: "cancelled",
};

// A notification must never break the business operation that triggered it.
export const notifySafe = async (payload) => {
  try {
    await createNotification(payload);
  } catch (error) {
    console.error("Notification failed:", error.message);
  }
};

// Undo everything an order reserved: stock, coupon use, resale listing.
export const cancelOrderInSession = async (order, session, by = "customer") => {
  if (order.resaleListing) {
    await ResaleListing.updateOne(
      { _id: order.resaleListing, status: "sold" },
      { $set: { status: "approved", buyer: null, buyerOrder: null, soldAt: null } },
      { session }
    );
  } else {
    for (const item of order.items) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: item.quantity } },
        { session }
      );
    }
  }

  if (order.coupon) {
    await Coupon.updateOne(
      { _id: order.coupon, usageCount: { $gt: 0 } },
      { $inc: { usageCount: -1 } },
      { session }
    );
  }

  order.orderStatus = "cancelled";
  order.cancelledAt = new Date();
  order.statusHistory.push({ status: "cancelled", note: `Cancelled by ${by}` });
  await order.save({ session });
};

// Single place where an admin/shipping update changes an order's status.
export const changeOrderStatus = async (orderId, nextStatus, { trackingNumber, by = "admin" } = {}) => {
  const session = await mongoose.startSession();
  let result;

  try {
    await session.withTransaction(async () => {
      const order = await Order.findById(orderId).session(session);
      if (!order) throw httpError(404, "Order not found.");

      if (["cancelled", "delivered"].includes(order.orderStatus)) {
        throw httpError(400, `This order is already ${order.orderStatus}.`);
      }

      if (trackingNumber !== undefined) {
        order.trackingNumber = String(trackingNumber).trim();
      }

      if (nextStatus && nextStatus !== order.orderStatus) {
        if (!ORDER_TRANSITIONS[order.orderStatus]?.includes(nextStatus)) {
          throw httpError(
            400,
            `An order that is "${order.orderStatus}" cannot move to "${nextStatus}".`
          );
        }

        if (nextStatus === "shipped" && !order.trackingNumber) {
          throw httpError(400, "Add a tracking number before marking the order as shipped.");
        }

        if (nextStatus === "cancelled") {
          await cancelOrderInSession(order, session, by);
        } else {
          order.orderStatus = nextStatus;
          order.statusHistory.push({ status: nextStatus, note: `Updated by ${by}` });

          if (nextStatus === "delivered") {
            order.deliveredAt = new Date();
            // Cash on delivery is collected at the door.
            if (order.paymentMethod === "cod" && order.paymentStatus === "pending") {
              order.paymentStatus = "paid";
              order.paidAt = new Date();
            }
          }
          await order.save({ session });
        }
      } else {
        await order.save({ session });
      }

      result = order;
    });
  } finally {
    await session.endSession();
  }

  if (nextStatus && STATUS_LABELS[nextStatus]) {
    await notifySafe({
      userId: result.user,
      type: "order",
      title: `Order ${STATUS_LABELS[nextStatus]}`,
      message: `Your order #${String(result._id).slice(-6).toUpperCase()} is ${STATUS_LABELS[nextStatus]}.`,
      link: "/orders",
    });
  }

  return result;
};
