import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true },
    rating: { type: Number, required: [true, "Rating is required"], min: 1, max: 5, validate: { validator: Number.isInteger, message: "Rating must be a whole number" } },
    comment: { type: String, trim: true, maxlength: [1000, "Comment cannot exceed 1000 characters"], default: "" },
    status: { type: String, enum: ["approved", "hidden"], default: "approved", index: true },
  },
  { timestamps: true }
);

// One review per customer per product
reviewSchema.index({ product: 1, user: 1 }, { unique: true });

export default mongoose.model("Review", reviewSchema);
