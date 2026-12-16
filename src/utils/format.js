export const formatPrice = (value) => {
  const amount = Number(value || 0);
  const decimals = Number.isInteger(amount) ? 0 : 2;
  return `₹${amount.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: 2 })}`;
};

export const formatDate = (value, withTime = false) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
};

export const shortId = (id) => String(id || "").slice(-6).toUpperCase();

export const CONDITION_LABELS = { like_new: "Like New", good: "Good", fair: "Fair" };

export const ORDER_STATUS_LABELS = {
  placed: "Order placed",
  confirmed: "Confirmed",
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const LISTING_STATUS_LABELS = {
  pending_review: "Under review",
  approved: "Live",
  rejected: "Rejected",
  sold: "Sold",
  removed: "Removed",
};

// Statuses an admin may move an order to next (mirrors the backend state machine)
export const NEXT_ORDER_STATUSES = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

export const CATEGORY_EMOJI = {
  Electronics: "🎧",
  "Study & Office": "💡",
  Fashion: "🎒",
  "Home & Living": "🏠",
};

// Shrinks an image file in the browser so it fits the API's size limit.
export const compressImage = (file, maxSide = 720, quality = 0.72) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("This file is not a valid image."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
