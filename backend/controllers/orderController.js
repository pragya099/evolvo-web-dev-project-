import mongoose from "mongoose";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import {
  evaluateCouponForUser,
  reserveCouponUse,
} from "../Services/couponService.js";
import {
  httpError,
  notifySafe,
  cancelOrderInSession,
  changeOrderStatus,
  ORDER_TRANSITIONS,
} from "../Services/orderService.js";

const ADDRESS_FIELDS = ["fullName", "phone", "addressLine", "city", "state", "postalCode", "country"];

// Validates and cleans a shipping address. Returns { address } or { error }.
export const cleanShippingAddress = (input) => {
  if (!input || typeof input !== "object") {
    return { error: "Complete shipping address is required." };
  }

  const address = {};
  for (const field of ADDRESS_FIELDS) {
    const value = typeof input[field] === "string" ? input[field].trim() : "";
    if (!value) return { error: "Complete shipping address is required." };
    if (value.length > 200) return { error: `${field} is too long.` };
    address[field] = value;
  }

  if (!/^\+?[0-9\s-]{7,15}$/.test(address.phone)) {
    return { error: "Please enter a valid phone number." };
  }
  if (!/^[A-Za-z0-9\s-]{4,10}$/.test(address.postalCode)) {
    return { error: "Please enter a valid postal code." };
  }

  return { address };
};

export const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { shippingAddress, paymentMethod, couponCode } = req.body;

    const { address, error } = cleanShippingAddress(shippingAddress);
    if (error) {
      return res.status(400).json({ success: false, message: error });
    }

    if (paymentMethod === "online") {
      // No payment gateway is integrated yet; never pretend a payment happened.
      return res.status(501).json({
        success: false,
        message: "Online payment is not available yet. Please choose Cash on Delivery.",
      });
    }

    if (paymentMethod !== "cod") {
      return res.status(400).json({ success: false, message: "Invalid payment method." });
    }

    let createdOrder;

    await session.withTransaction(async () => {
      const cart = await Cart.findOne({ user: req.user._id })
        .populate("items.product")
        .session(session);

      if (!cart || !cart.items.length) {
        throw httpError(400, "Your cart is empty.");
      }

      const orderItems = [];
      let subtotal = 0;

      for (const item of cart.items) {
        const product = item.product;

        if (!product || !product.isActive) {
          throw httpError(400, "A product in your cart is unavailable.");
        }
        if (product.stock < item.quantity) {
          throw httpError(409, `${product.name} has insufficient stock.`);
        }

        subtotal += product.price * item.quantity;

        orderItems.push({
          product: product._id,
          name: product.name,
          image: product.image || "",
          quantity: item.quantity,
          price: product.price,
        });

        const stockUpdate = await Product.updateOne(
          { _id: product._id, isActive: true, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } },
          { session }
        );

        if (stockUpdate.modifiedCount !== 1) {
          throw httpError(409, `${product.name} stock changed. Please try again.`);
        }
      }

      // Optional coupon, always re-validated and priced on the server.
      let coupon = null;
      let discountAmount = 0;

      if (couponCode) {
        const result = await evaluateCouponForUser({
          code: couponCode,
          userId: req.user._id,
          subtotal,
          session,
        });
        if (result.error) throw httpError(400, result.error);

        if (!(await reserveCouponUse(result.coupon._id, session))) {
          throw httpError(400, "This coupon has reached its usage limit");
        }
        coupon = result.coupon;
        discountAmount = result.discountAmount;
      }

      const shippingFee = 0;
      const totalAmount = Math.round((subtotal - discountAmount + shippingFee) * 100) / 100;

      const [order] = await Order.create(
        [
          {
            user: req.user._id,
            items: orderItems,
            shippingAddress: address,
            subtotal,
            shippingFee,
            discountAmount,
            coupon: coupon?._id || null,
            couponCode: coupon?.code || "",
            totalAmount,
            paymentMethod,
            paymentStatus: "pending",
            orderStatus: "placed",
            statusHistory: [{ status: "placed", note: "Order placed" }],
          },
        ],
        { session }
      );

      cart.items = [];
      await cart.save({ session });

      createdOrder = order;
    });

    await notifySafe({
      userId: req.user._id,
      type: "order",
      title: "Order placed",
      message: `Your order #${String(createdOrder._id).slice(-6).toUpperCase()} of ₹${createdOrder.totalAmount} was placed successfully.`,
      link: "/orders",
    });

    return res.status(201).json({
      success: true,
      message: "Order placed successfully.",
      order: createdOrder,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  } finally {
    await session.endSession();
  }
};

export const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("items.product", "name emoji image category")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: orders.length, orders });
  } catch (error) {
    next(error);
  }
};

export const getOrderById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.user = req.user._id;

    const order = await Order.findOne(filter)
      .populate("items.product", "name emoji image category")
      .populate("user", "name email");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found." });
    }

    res.status(200).json({ success: true, order });
  } catch (error) {
    next(error);
  }
};

export const cancelOrder = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid order ID." });
  }

  const session = await mongoose.startSession();

  try {
    let cancelledOrder;

    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).session(session);

      if (!order) throw httpError(404, "Order not found.");

      if (!["placed", "confirmed"].includes(order.orderStatus)) {
        throw httpError(400, "This order can no longer be cancelled.");
      }

      await cancelOrderInSession(order, session, "customer");
      cancelledOrder = order;
    });

    await notifySafe({
      userId: req.user._id,
      type: "order",
      title: "Order cancelled",
      message: `Your order #${String(cancelledOrder._id).slice(-6).toUpperCase()} was cancelled.`,
      link: "/orders",
    });

    res.status(200).json({
      success: true,
      message:
        cancelledOrder.paymentStatus === "paid"
          ? "Order cancelled. A refund must be processed manually — automated refunds are not integrated yet."
          : "Order cancelled successfully.",
      order: cancelledOrder,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  } finally {
    await session.endSession();
  }
};

export const getAllOrders = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);

    const filter = {};
    if (Object.keys(ORDER_TRANSITIONS).includes(req.query.status)) {
      filter.orderStatus = req.query.status;
    }

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateOrderStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID." });
    }

    const { orderStatus, trackingNumber } = req.body;

    if (!Object.keys(ORDER_TRANSITIONS).includes(orderStatus) || orderStatus === "placed") {
      return res.status(400).json({ success: false, message: "Invalid order status." });
    }

    if (
      trackingNumber !== undefined &&
      (typeof trackingNumber !== "string" || trackingNumber.trim().length > 120)
    ) {
      return res.status(400).json({
        success: false,
        message: "Tracking number must be a string of at most 120 characters.",
      });
    }

    const order = await changeOrderStatus(req.params.id, orderStatus, { trackingNumber });

    res.status(200).json({ success: true, message: "Order status updated.", order });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};
