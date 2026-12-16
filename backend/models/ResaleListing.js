
import mongoose from "mongoose";

const resaleListingSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Seller is required"],
      index: true,
    },
    // Ownership proof: the delivered order + catalogue product being resold
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    sourceOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    originalPrice: { type: Number, required: true, min: 0 },
    buyer: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    buyerOrder: { type: mongoose.Schema.Types.ObjectId, ref: "Order", default: null },
    title: {
      type: String,
      required: [true, "Listing title is required"],
      trim: true,
      minlength: [3, "Title must contain at least 3 characters"],
      maxlength: [150, "Title cannot exceed 150 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    condition: {
      type: String,
      enum: ["like_new", "good", "fair"],
      required: [true, "Product condition is required"],
    },
    askingPrice: {
      type: Number,
      required: [true, "Asking price is required"],
      min: [0, "Price cannot be negative"],
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 4,
        message: "A listing can have at most 4 images",
      },
    },
    status: {
      type: String,
      enum: ["pending_review", "approved", "rejected", "sold", "removed"],
      default: "pending_review",
      index: true,
    },
    reviewNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Review note cannot exceed 500 characters"],
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    soldAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const ResaleListing = mongoose.model("ResaleListing", resaleListingSchema);

export default ResaleListing;
