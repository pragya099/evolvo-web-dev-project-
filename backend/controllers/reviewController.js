import mongoose from "mongoose";
import Review from "../models/Review.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// Recalculate a product's average rating from its approved reviews.
const refreshProductRating = async (productId) => {
  const [stats] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId), status: "approved" } },
    { $group: { _id: "$product", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  await Product.updateOne(
    { _id: productId },
    {
      ratingAverage: stats ? Math.round(stats.average * 10) / 10 : 0,
      ratingCount: stats ? stats.count : 0,
    }
  );
};

// GET /api/reviews/product/:productId — public
export const getProductReviews = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const filter = { product: productId, status: "approved" };

    const [reviews, total, product] = await Promise.all([
      Review.find(filter)
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(filter),
      Product.findById(productId).select("ratingAverage ratingCount").lean(),
    ]);

    res.status(200).json({
      success: true,
      reviews,
      summary: { average: product?.ratingAverage || 0, count: product?.ratingCount || 0 },
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/can-review/:productId — has this user received the product?
export const canReview = async (req, res, next) => {
  try {
    const { productId } = req.params;

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    const [delivered, existing] = await Promise.all([
      Order.exists({ user: req.user._id, orderStatus: "delivered", "items.product": productId }),
      Review.findOne({ user: req.user._id, product: productId }).lean(),
    ]);

    res.status(200).json({ success: true, canReview: Boolean(delivered), review: existing || null });
  } catch (error) {
    next(error);
  }
};

// POST /api/reviews — only customers with a delivered order for the product.
// Posting again updates the customer's existing review.
export const createOrUpdateReview = async (req, res, next) => {
  try {
    const { productId, comment = "" } = req.body;
    const rating = Number(req.body.rating);

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: "Invalid product ID" });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: "Rating must be a whole number from 1 to 5" });
    }

    if (typeof comment !== "string" || comment.length > 1000) {
      return res.status(400).json({ success: false, message: "Comment cannot exceed 1000 characters" });
    }

    const order = await Order.findOne({
      user: req.user._id,
      orderStatus: "delivered",
      "items.product": productId,
    }).select("_id");

    if (!order) {
      return res.status(403).json({
        success: false,
        message: "You can review a product only after your order has been delivered.",
      });
    }

    const review = await Review.findOneAndUpdate(
      { product: productId, user: req.user._id },
      { $set: { rating, comment: comment.trim(), status: "approved" }, $setOnInsert: { order: order._id } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );

    await refreshProductRating(productId);

    res.status(201).json({ success: true, message: "Thank you for your review", review });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/reviews/:id — author or admin
export const deleteReview = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid review ID" });
    }

    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.user = req.user._id;

    const review = await Review.findOneAndDelete(filter);

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    await refreshProductRating(review.product);

    res.status(200).json({ success: true, message: "Review deleted" });
  } catch (error) {
    next(error);
  }
};

// GET /api/reviews/admin/all — admin moderation list
export const getAllReviews = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
    const filter = ["approved", "hidden"].includes(req.query.status) ? { status: req.query.status } : {};

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("user", "name email")
        .populate("product", "name")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Review.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      reviews,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/reviews/:id/status — admin hides or restores a review
export const moderateReview = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid review ID" });
    }
    if (!["approved", "hidden"].includes(status)) {
      return res.status(400).json({ success: false, message: "Status must be approved or hidden" });
    }

    const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });

    if (!review) {
      return res.status(404).json({ success: false, message: "Review not found" });
    }

    await refreshProductRating(review.product);

    res.status(200).json({ success: true, message: `Review ${status}`, review });
  } catch (error) {
    next(error);
  }
};
