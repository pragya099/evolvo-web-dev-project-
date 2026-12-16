const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const TOKEN_KEY = "evolvo_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const toQuery = (params = {}) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== false) {
      search.set(key, String(value));
    }
  });
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const apiRequest = async (endpoint, options = {}) => {
  const token = getToken();
  const { body, headers, ...rest } = options;

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...rest,
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: typeof body === "string" ? body : JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError("Cannot reach the EVOLVO server. Check your connection and try again.", 0);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    // An expired/invalid session: let the app log the user out
    if (response.status === 401 && token) {
      window.dispatchEvent(new CustomEvent("evolvo:unauthorized"));
    }
    throw new ApiError(data.message || "Something went wrong", response.status);
  }

  return data;
};

const get = (path, params) => apiRequest(`${path}${toQuery(params)}`);
const send = (method) => (path, body) => apiRequest(path, { method, body: body ?? {} });
const post = send("POST");
const patch = send("PATCH");
const del = (path) => apiRequest(path, { method: "DELETE" });

// ---------- Auth ----------
export const registerUser = (userData) => post("/auth/register", userData);
export const loginUser = (credentials) => post("/auth/login", credentials);
export const getCurrentUser = () => get("/auth/me");
export const updateProfile = (data) => patch("/auth/me", data);
export const changePassword = (data) => patch("/auth/change-password", data);

// ---------- Catalogue ----------
export const fetchProducts = (params) => get("/products", params);
export const fetchCategories = () => get("/products/categories");
export const fetchProduct = (id) => get(`/products/${id}`);

// ---------- Cart / wishlist ----------
export const fetchCart = () => get("/cart");
export const addCartItem = (productId, quantity = 1) => post("/cart", { productId, quantity });
export const updateCartItem = (productId, quantity) => patch(`/cart/${productId}`, { quantity });
export const removeCartItem = (productId) => del(`/cart/${productId}`);

export const fetchWishlist = () => get("/wishlist");
export const addWishlistItem = (productId) => post("/wishlist", { productId });
export const removeWishlistItem = (productId) => del(`/wishlist/${productId}`);

// ---------- Orders / shipping / coupons ----------
export const placeOrder = (payload) => post("/orders", payload);
export const fetchMyOrders = () => get("/orders/my-orders");
export const cancelMyOrder = (id) => patch(`/orders/${id}/cancel`);
export const trackOrder = (id) => get(`/shipping/track/${id}`);
export const validateCoupon = (code) => post("/coupons/validate", { code });

// ---------- Reviews ----------
export const fetchProductReviews = (productId, params) => get(`/reviews/product/${productId}`, params);
export const fetchCanReview = (productId) => get(`/reviews/can-review/${productId}`);
export const submitReview = (data) => post("/reviews", data);

// ---------- Resale ----------
export const fetchResaleListings = (params) => get("/resale", params);
export const fetchResaleListing = (id) => get(`/resale/${id}`);
export const fetchEligibleItems = () => get("/resale/eligible");
export const fetchMyListings = () => get("/resale/my-listings");
export const createResaleListing = (data) => post("/resale", data);
export const updateResaleListing = (id, data) => patch(`/resale/${id}`, data);
export const removeResaleListing = (id) => del(`/resale/${id}`);
export const buyResaleListing = (id, data) => post(`/resale/${id}/buy`, data);

// ---------- Notifications ----------
export const fetchNotifications = (params) => get("/notifications", params);
export const markNotificationRead = (id) => patch(`/notifications/${id}/read`);
export const markAllNotificationsRead = () => patch("/notifications/read-all");
export const deleteNotification = (id) => del(`/notifications/${id}`);

// ---------- Admin ----------
export const adminDashboard = () => get("/admin/dashboard");
export const adminUsers = (params) => get("/admin/users", params);
export const adminSetUserStatus = (id, isActive) => patch(`/admin/users/${id}/status`, { isActive });
export const adminOrders = (params) => get("/orders/admin/all", params);
export const adminSetOrderStatus = (id, data) => patch(`/orders/admin/${id}/status`, data);
export const adminProducts = (params) => get("/products/admin/all", params);
export const adminCreateProduct = (data) => post("/products", data);
export const adminUpdateProduct = (id, data) => patch(`/products/${id}`, data);
export const adminPendingListings = () => get("/resale/admin/pending");
export const adminReviewListing = (id, data) => patch(`/resale/${id}/review`, data);
export const adminReviews = (params) => get("/reviews/admin/all", params);
export const adminModerateReview = (id, status) => patch(`/reviews/${id}/status`, { status });
export const adminCoupons = (params) => get("/coupons", params);
export const adminCreateCoupon = (data) => post("/coupons", data);
export const adminUpdateCoupon = (id, data) => patch(`/coupons/${id}`, data);
export const adminDeleteCoupon = (id) => del(`/coupons/${id}`);
