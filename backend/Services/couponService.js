import Coupon from "../models/Coupon.js";
import Order from "../models/Order.js";

export const normalizeCode = (code) =>
  typeof code === "string" ? code.trim().toUpperCase() : "";

export const calculateDiscount = (coupon, subtotal) => {
  let discount =
    coupon.discountType === "percentage"
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
    discount = Math.min(discount, coupon.maxDiscount);
  }

  return Math.min(Math.round(discount * 100) / 100, subtotal);
};

// Returns an error message, or null when the coupon can be used.
export const getCouponProblem = (coupon, subtotal) => {
  const now = new Date();

  if (!coupon || !coupon.isActive) return "This coupon is not available";
  if (now < coupon.startsAt) return "This coupon is not active yet";
  if (now > coupon.expiresAt) return "This coupon has expired";

  if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
    return "This coupon has reached its usage limit";
  }

  if (subtotal < coupon.minOrderAmount) {
    return `Minimum order amount is ₹${coupon.minOrderAmount}`;
  }

  if (coupon.discountType === "percentage" && coupon.discountValue > 100) {
    return "Invalid coupon discount configuration";
  }

  return null;
};

// Full check including the per-user limit. Throws {status,message} style error.
export const evaluateCouponForUser = async ({ code, userId, subtotal, session }) => {
  const normalized = normalizeCode(code);
  if (!normalized) return { error: "Coupon code is required" };

  const coupon = await Coupon.findOne({ code: normalized }).session(session || null);
  const problem = getCouponProblem(coupon, subtotal);
  if (problem) return { error: problem };

  const userUsage = await Order.countDocuments({
    user: userId,
    coupon: coupon._id,
    orderStatus: { $ne: "cancelled" },
  }).session(session || null);

  if (userUsage >= coupon.perUserLimit) {
    return { error: "You have already used this coupon the maximum number of times" };
  }

  return { coupon, discountAmount: calculateDiscount(coupon, subtotal) };
};

// Atomically reserve one use of a coupon (respects usageLimit under concurrency).
export const reserveCouponUse = async (couponId, session) => {
  const updated = await Coupon.findOneAndUpdate(
    {
      _id: couponId,
      $or: [
        { usageLimit: null },
        { $expr: { $lt: ["$usageCount", "$usageLimit"] } },
      ],
    },
    { $inc: { usageCount: 1 } },
    { session, new: true }
  );
  return Boolean(updated);
};
