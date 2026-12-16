
import mongoose from "mongoose";
import Coupon from "../models/Coupon.js";
import Cart from "../models/Cart.js";
import {
  normalizeCode,
  evaluateCouponForUser,
} from "../Services/couponService.js";

// POST /api/coupons/validate
// The discount is always calculated from the logged-in user's server-side cart,
// never from a client-supplied amount.
export const validateCoupon = async (req, res, next) => {
  try {
    const code = normalizeCode(req.body.code);

    if (!code) {
      return res.status(400).json({ success: false, message: "Coupon code is required" });
    }

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product", "price isActive");
    const subtotal = (cart?.items || []).reduce(
      (sum, item) => (item.product?.isActive ? sum + item.product.price * item.quantity : sum),
      0
    );

    if (subtotal <= 0) {
      return res.status(400).json({ success: false, message: "Your cart is empty" });
    }

    const result = await evaluateCouponForUser({ code, userId: req.user._id, subtotal });

    if (result.error) {
      return res.status(400).json({ success: false, message: result.error });
    }

    const { coupon, discountAmount } = result;

    res.status(200).json({
      success: true,
      message: "Coupon applied successfully",
      coupon: {
        code: coupon.code,
        description: coupon.description,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
      },
      subtotal,
      discountAmount,
      discountedSubtotal: Math.round((subtotal - discountAmount) * 100) / 100,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/coupons — admin
export const createCoupon = async (req, res, next) => {
  try {
    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscount,
      usageLimit,
      perUserLimit,
      startsAt,
      expiresAt,
      isActive,
    } = req.body;

    const normalizedCode = normalizeCode(code);

    if (!/^[A-Z0-9_-]{3,40}$/.test(normalizedCode)) {
      return res.status(400).json({
        success: false,
        message: "Code must be 3–40 characters using letters, numbers, _ or -",
      });
    }

    if (!["percentage", "fixed"].includes(discountType)) {
      return res.status(400).json({
        success: false,
        message: "discountType must be percentage or fixed",
      });
    }

    const value = Number(discountValue);
    const minimum = minOrderAmount === undefined ? 0 : Number(minOrderAmount);
    const maximum = maxDiscount == null ? null : Number(maxDiscount);
    const limit = usageLimit == null ? null : Number(usageLimit);
    const userLimit = perUserLimit === undefined ? 1 : Number(perUserLimit);
    const start = startsAt ? new Date(startsAt) : new Date();
    const expiry = new Date(expiresAt);

    if (!Number.isFinite(value) || value <= 0 ||
        (discountType === "percentage" && value > 100)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount value",
      });
    }

    if (!Number.isFinite(minimum) || minimum < 0 ||
        (maximum !== null && (!Number.isFinite(maximum) || maximum < 0)) ||
        (limit !== null && (!Number.isInteger(limit) || limit < 1)) ||
        (!Number.isInteger(userLimit) || userLimit < 1) ||
        Number.isNaN(start.getTime()) ||
        Number.isNaN(expiry.getTime()) ||
        expiry <= start) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid coupon limits and dates",
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      description,
      discountType,
      discountValue: value,
      minOrderAmount: minimum,
      maxDiscount: maximum,
      usageLimit: limit,
      perUserLimit: userLimit,
      startsAt: start,
      expiresAt: expiry,
      isActive: isActive !== false,
    });

    res.status(201).json({
      success: true,
      message: "Coupon created successfully",
      coupon,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A coupon with this code already exists",
      });
    }
    next(error);
  }
};

// GET /api/coupons — admin
export const getAllCoupons = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 20, 1),
      100
    );

    const [coupons, total] = await Promise.all([
      Coupon.find()
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Coupon.countDocuments(),
    ]);

    res.status(200).json({
      success: true,
      coupons,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/coupons/:id — admin
export const updateCoupon = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID",
      });
    }

    const allowedFields = [
      "description",
      "discountType",
      "discountValue",
      "minOrderAmount",
      "maxDiscount",
      "usageLimit",
      "perUserLimit",
      "startsAt",
      "expiresAt",
      "isActive",
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (updates.discountType &&
        !["percentage", "fixed"].includes(updates.discountType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid discount type",
      });
    }

    const existing = await Coupon.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: "Coupon not found" });
    }

    const finalType = updates.discountType ?? existing.discountType;

    if (updates.discountValue !== undefined || updates.discountType !== undefined) {
      const value = Number(updates.discountValue ?? existing.discountValue);
      if (!Number.isFinite(value) || value <= 0 || (finalType === "percentage" && value > 100)) {
        return res.status(400).json({ success: false, message: "Invalid discount value" });
      }
      updates.discountValue = value;
    }

    for (const field of ["minOrderAmount", "maxDiscount", "usageLimit", "perUserLimit"]) {
      if (updates[field] !== undefined && updates[field] !== null) {
        updates[field] = Number(updates[field]);
        if (!Number.isFinite(updates[field]) || updates[field] < 0) {
          return res.status(400).json({ success: false, message: `Invalid ${field}` });
        }
      }
    }

    if (updates.isActive !== undefined && typeof updates.isActive !== "boolean") {
      return res.status(400).json({ success: false, message: "isActive must be true or false" });
    }

    const startsAt = new Date(updates.startsAt ?? existing.startsAt);
    const expiresAt = new Date(updates.expiresAt ?? existing.expiresAt);
    if (Number.isNaN(startsAt.getTime()) || Number.isNaN(expiresAt.getTime()) || expiresAt <= startsAt) {
      return res.status(400).json({ success: false, message: "Please provide valid coupon dates" });
    }

    const coupon = await Coupon.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Coupon updated successfully",
      coupon,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/coupons/:id — admin
export const deleteCoupon = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID",
      });
    }

    const coupon = await Coupon.findByIdAndDelete(req.params.id);

    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Coupon deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
