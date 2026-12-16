import mongoose from "mongoose";
import ResaleListing from "../models/ResaleListing.js";
import Order from "../models/Order.js";
import { cleanShippingAddress } from "./orderController.js";
import { httpError, notifySafe } from "../Services/orderService.js";

const allowedConditions = ["like_new", "good", "fair"];
const ACTIVE_STATUSES = ["pending_review", "approved", "sold"];
const MAX_IMAGES = 4;
const MAX_IMAGE_LENGTH = 200 * 1024; // ~150 KB image once base64-encoded

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidImage = (image) =>
  typeof image === "string" &&
  image.length <= MAX_IMAGE_LENGTH &&
  (/^https?:\/\//i.test(image) || /^data:image\/(png|jpe?g|webp);base64,/i.test(image));

const validateListingFields = ({ condition, askingPrice, description, images }) => {
  if (!allowedConditions.includes(condition)) return "Please choose a valid condition.";
  if (typeof description !== "string" || !description.trim() || description.length > 2000) {
    return "Please add a description (up to 2000 characters).";
  }
  if (askingPrice === undefined || askingPrice === "" || !Number.isFinite(Number(askingPrice)) || Number(askingPrice) <= 0) {
    return "Please provide a valid asking price.";
  }
  if (images !== undefined) {
    if (!Array.isArray(images) || images.length > MAX_IMAGES || !images.every(isValidImage)) {
      return `Provide up to ${MAX_IMAGES} valid images (each under 150 KB).`;
    }
  }
  return null;
};

// How many units of (order, product) are not yet in an active listing by this seller
const countAvailableUnits = async (userId, orderId, productId, orderedQty) => {
  const used = await ResaleListing.countDocuments({
    seller: userId,
    sourceOrder: orderId,
    product: productId,
    status: { $in: ACTIVE_STATUSES },
  });
  return orderedQty - used;
};

// ---------- Public ----------

// GET /api/resale?q=&category=&condition=&minPrice=&maxPrice=&sort=&page=&limit=
export const getApprovedListings = async (req, res, next) => {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(30, Math.max(1, Number.parseInt(req.query.limit, 10) || 12));

    const filter = { status: "approved" };

    if (typeof req.query.category === "string" && req.query.category.trim() && req.query.category !== "All") {
      filter.category = { $regex: `^${escapeRegex(req.query.category.trim())}$`, $options: "i" };
    }
    if (allowedConditions.includes(req.query.condition)) filter.condition = req.query.condition;
    if (typeof req.query.q === "string" && req.query.q.trim()) {
      filter.title = { $regex: escapeRegex(req.query.q.trim().slice(0, 100)), $options: "i" };
    }

    const min = req.query.minPrice ? Number(req.query.minPrice) : null;
    const max = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    if (min !== null || max !== null) {
      filter.askingPrice = {};
      if (min !== null && Number.isFinite(min)) filter.askingPrice.$gte = min;
      if (max !== null && Number.isFinite(max)) filter.askingPrice.$lte = max;
    }

    const sorts = {
      newest: { createdAt: -1 },
      price_asc: { askingPrice: 1 },
      price_desc: { askingPrice: -1 },
    };

    const [listings, total, categories] = await Promise.all([
      ResaleListing.find(filter)
        .select({ images: { $slice: 1 }, reviewNote: 0, reviewedBy: 0 })
        .populate("seller", "name")
        .sort(sorts[req.query.sort] || sorts.newest)
        .skip((page - 1) * limit)
        .limit(limit),
      ResaleListing.countDocuments(filter),
      ResaleListing.distinct("category", { status: "approved" }),
    ]);

    res.status(200).json({
      success: true,
      page,
      pages: Math.ceil(total / limit),
      total,
      categories: categories.sort(),
      listings,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/resale/:id — one approved listing with all images
export const getListingById = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid listing ID." });
    }

    const listing = await ResaleListing.findOne({ _id: req.params.id, status: "approved" })
      .select("-reviewNote -reviewedBy")
      .populate("seller", "name");

    if (!listing) {
      return res.status(404).json({ success: false, message: "Listing not found." });
    }

    res.status(200).json({ success: true, listing });
  } catch (error) {
    next(error);
  }
};

// ---------- Seller ----------

// GET /api/resale/eligible — delivered items the user owns and has not already listed
export const getEligibleItems = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id, orderStatus: "delivered" })
      .populate("items.product", "name category emoji image isActive")
      .sort({ deliveredAt: -1 });

    const eligible = [];

    for (const order of orders) {
      for (const item of order.items) {
        if (!item.product) continue;
        const available = await countAvailableUnits(req.user._id, order._id, item.product._id, item.quantity);
        if (available > 0) {
          eligible.push({
            orderId: order._id,
            deliveredAt: order.deliveredAt,
            product: item.product,
            name: item.name,
            purchasePrice: item.price,
            available,
          });
        }
      }
    }

    res.status(200).json({ success: true, count: eligible.length, items: eligible });
  } catch (error) {
    next(error);
  }
};

// POST /api/resale — list an item the user owns (ownership checked against delivered orders)
export const createListing = async (req, res, next) => {
  try {
    const { orderId, productId, condition, askingPrice, description, images } = req.body;

    if (!mongoose.isValidObjectId(orderId) || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: "Choose one of your delivered products to resell." });
    }

    const validationError = validateListingFields({ condition, askingPrice, description, images });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const order = await Order.findOne({ _id: orderId, user: req.user._id, orderStatus: "delivered" })
      .populate("items.product", "name category");

    const item = order?.items.find((entry) => String(entry.product?._id) === String(productId));

    if (!item) {
      return res.status(403).json({
        success: false,
        message: "You can only resell products from your delivered orders.",
      });
    }

    if ((await countAvailableUnits(req.user._id, order._id, productId, item.quantity)) <= 0) {
      return res.status(409).json({ success: false, message: "This product is already listed for resale." });
    }

    if (Number(askingPrice) > item.price) {
      return res.status(400).json({
        success: false,
        message: `Asking price cannot be higher than the price you paid (₹${item.price}).`,
      });
    }

    const title =
      typeof req.body.title === "string" && req.body.title.trim().length >= 3
        ? req.body.title.trim().slice(0, 150)
        : item.product.name;

    const listing = await ResaleListing.create({
      seller: req.user._id,
      product: productId,
      sourceOrder: order._id,
      originalPrice: item.price,
      title,
      category: item.product.category,
      description: description.trim(),
      condition,
      askingPrice: Number(askingPrice),
      images: images || [],
      status: "pending_review",
    });

    res.status(201).json({
      success: true,
      message: "Listing submitted for admin approval.",
      listing,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/resale/my-listings
export const getMyListings = async (req, res, next) => {
  try {
    const listings = await ResaleListing.find({ seller: req.user._id })
      .select({ images: { $slice: 1 } })
      .populate("product", "emoji")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/resale/:id — edit own listing (sent back for review)
export const updateMyListing = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid listing ID." });
    }

    const listing = await ResaleListing.findOne({ _id: req.params.id, seller: req.user._id });

    if (!listing) {
      return res.status(404).json({ success: false, message: "Listing not found." });
    }

    if (!["pending_review", "rejected", "approved"].includes(listing.status)) {
      return res.status(400).json({ success: false, message: "This listing cannot be edited." });
    }

    const merged = {
      condition: req.body.condition ?? listing.condition,
      askingPrice: req.body.askingPrice ?? listing.askingPrice,
      description: req.body.description ?? listing.description,
      images: req.body.images ?? listing.images,
    };

    const validationError = validateListingFields(merged);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    if (Number(merged.askingPrice) > listing.originalPrice) {
      return res.status(400).json({
        success: false,
        message: `Asking price cannot be higher than the price you paid (₹${listing.originalPrice}).`,
      });
    }

    listing.condition = merged.condition;
    listing.askingPrice = Number(merged.askingPrice);
    listing.description = String(merged.description).trim();
    listing.images = merged.images;

    if (typeof req.body.title === "string" && req.body.title.trim().length >= 3) {
      listing.title = req.body.title.trim().slice(0, 150);
    }

    // Any seller edit must be reviewed again.
    listing.status = "pending_review";
    listing.reviewNote = "";
    listing.reviewedBy = null;
    listing.reviewedAt = null;

    await listing.save();

    res.status(200).json({
      success: true,
      message: "Listing updated and submitted for review.",
      listing,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/resale/:id — withdraw own listing
export const removeMyListing = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid listing ID." });
    }

    const listing = await ResaleListing.findOne({ _id: req.params.id, seller: req.user._id });

    if (!listing) {
      return res.status(404).json({ success: false, message: "Listing not found." });
    }

    if (listing.status === "sold") {
      return res.status(400).json({ success: false, message: "A sold listing cannot be removed." });
    }

    listing.status = "removed";
    await listing.save();

    res.status(200).json({ success: true, message: "Listing removed successfully." });
  } catch (error) {
    next(error);
  }
};

// ---------- Buyer ----------

// POST /api/resale/:id/buy — buyer purchases an approved listing.
// The listing is claimed atomically so two buyers can never get the same item.
export const buyListing = async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: "Invalid listing ID." });
  }

  const { address, error } = cleanShippingAddress(req.body.shippingAddress);
  if (error) {
    return res.status(400).json({ success: false, message: error });
  }

  if (req.body.paymentMethod === "online") {
    return res.status(501).json({
      success: false,
      message: "Online payment is not available yet. Please choose Cash on Delivery.",
    });
  }
  if (req.body.paymentMethod !== "cod") {
    return res.status(400).json({ success: false, message: "Invalid payment method." });
  }

  const session = await mongoose.startSession();

  try {
    let order;
    let sold;

    await session.withTransaction(async () => {
      const listing = await ResaleListing.findById(req.params.id).session(session);

      if (!listing || listing.status !== "approved") {
        throw httpError(409, "This item is no longer available.");
      }
      if (String(listing.seller) === String(req.user._id)) {
        throw httpError(400, "You cannot buy your own listing.");
      }

      // Atomic claim: only one buyer can flip approved -> sold
      sold = await ResaleListing.findOneAndUpdate(
        { _id: listing._id, status: "approved" },
        { $set: { status: "sold", buyer: req.user._id, soldAt: new Date() } },
        { session, new: true }
      );

      if (!sold) throw httpError(409, "This item was just purchased by someone else.");

      [order] = await Order.create(
        [
          {
            user: req.user._id,
            items: [
              {
                product: sold.product,
                name: sold.title,
                image: /^https?:\/\//i.test(sold.images?.[0] || "") ? sold.images[0] : "",
                quantity: 1,
                price: sold.askingPrice,
              },
            ],
            shippingAddress: address,
            subtotal: sold.askingPrice,
            shippingFee: 0,
            totalAmount: sold.askingPrice,
            paymentMethod: "cod",
            paymentStatus: "pending",
            orderStatus: "placed",
            resaleListing: sold._id,
            statusHistory: [{ status: "placed", note: "Resale purchase placed" }],
          },
        ],
        { session }
      );

      sold.buyerOrder = order._id;
      await sold.save({ session });
    });

    await Promise.all([
      notifySafe({
        userId: req.user._id,
        type: "order",
        title: "Resale order placed",
        message: `You bought "${sold.title}" for ₹${sold.askingPrice}.`,
        link: "/orders",
      }),
      notifySafe({
        userId: sold.seller,
        type: "resale",
        title: "Your item sold!",
        message: `"${sold.title}" was purchased for ₹${sold.askingPrice}.`,
        link: "/my-resale",
      }),
    ]);

    res.status(201).json({
      success: true,
      message: "Resale order placed successfully.",
      order,
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  } finally {
    await session.endSession();
  }
};

// ---------- Admin ----------

// GET /api/resale/admin/pending
export const getPendingListings = async (req, res, next) => {
  try {
    const listings = await ResaleListing.find({ status: "pending_review" })
      .populate("seller", "name email")
      .populate("product", "name emoji")
      .sort({ createdAt: 1 });

    res.status(200).json({ success: true, count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

// GET /api/resale/admin/all?status=
export const getAllListingsAdmin = async (req, res, next) => {
  try {
    const filter = {};
    if (["pending_review", "approved", "rejected", "sold", "removed"].includes(req.query.status)) {
      filter.status = req.query.status;
    }

    const listings = await ResaleListing.find(filter)
      .select({ images: { $slice: 1 } })
      .populate("seller", "name email")
      .populate("buyer", "name email")
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json({ success: true, count: listings.length, listings });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/resale/:id/review
export const reviewListing = async (req, res, next) => {
  try {
    const { decision, reviewNote = "" } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid listing ID." });
    }

    if (!["approved", "rejected"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Decision must be approved or rejected." });
    }

    if (typeof reviewNote !== "string" || reviewNote.length > 500) {
      return res.status(400).json({ success: false, message: "Review note cannot exceed 500 characters." });
    }

    if (decision === "rejected" && !reviewNote.trim()) {
      return res.status(400).json({ success: false, message: "Please give the seller a reason for rejecting." });
    }

    const listing = await ResaleListing.findOne({ _id: req.params.id, status: "pending_review" });

    if (!listing) {
      return res.status(404).json({ success: false, message: "Pending listing not found." });
    }

    listing.status = decision;
    listing.reviewNote = reviewNote.trim();
    listing.reviewedBy = req.user._id;
    listing.reviewedAt = new Date();

    await listing.save();

    await notifySafe({
      userId: listing.seller,
      type: "resale",
      title: decision === "approved" ? "Listing approved" : "Listing rejected",
      message:
        decision === "approved"
          ? `"${listing.title}" is now live on the marketplace.`
          : `"${listing.title}" was rejected: ${listing.reviewNote}`,
      link: "/my-resale",
    });

    res.status(200).json({
      success: true,
      message: `Listing ${decision} successfully.`,
      listing,
    });
  } catch (error) {
    next(error);
  }
};
