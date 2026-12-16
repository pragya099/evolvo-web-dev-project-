import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ShopContext } from "./shop";
import { useAuth } from "./auth";
import { useToast } from "./toast";
import * as api from "../services/api";

const EMPTY_CART = { items: [], subtotal: 0, totalItems: 0 };

const normalizeCart = (data) => ({
  items: data?.cart?.items || [],
  subtotal: data?.subtotal || 0,
  totalItems: data?.totalItems || 0,
});

// Cart and wishlist live on the server; this keeps the UI in sync with them.
export default function ShopProvider({ children }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlist, setWishlist] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [busyIds, setBusyIds] = useState([]);

  const userId = user?.id;

  useEffect(() => {
    let cancelled = false;

    if (!userId) {
      // Signed out: drop everything that belonged to the previous user.
      Promise.resolve().then(() => {
        if (cancelled) return;
        setCart(EMPTY_CART);
        setWishlist([]);
      });
      return () => {
        cancelled = true;
      };
    }

    Promise.all([api.fetchCart(), api.fetchWishlist()])
      .then(([cartData, wishData]) => {
        if (cancelled) return;
        setCart(normalizeCart(cartData));
        setWishlist(wishData.products || []);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const requireLogin = useCallback(
    (message) => {
      toast.info(message);
      navigate("/login", { state: { from: location.pathname + location.search } });
    },
    [navigate, location, toast]
  );

  const withBusy = useCallback(async (id, action) => {
    setBusyIds((ids) => [...ids, id]);
    try {
      return await action();
    } finally {
      setBusyIds((ids) => ids.filter((value) => value !== id));
    }
  }, []);

  const addToCart = useCallback(
    async (product, quantity = 1, { openDrawer = true } = {}) => {
      if (!userId) return requireLogin("Please log in to add items to your cart.");
      return withBusy(product._id, async () => {
        try {
          const data = await api.addCartItem(product._id, quantity);
          setCart(normalizeCart(data));
          if (openDrawer) setCartOpen(true);
          else toast.success(`${product.name} added to cart`);
        } catch (error) {
          toast.error(error.message);
        }
      });
    },
    [userId, requireLogin, withBusy, toast]
  );

  const updateQuantity = useCallback(
    (productId, quantity) =>
      withBusy(productId, async () => {
        try {
          const data =
            quantity < 1 ? await api.removeCartItem(productId) : await api.updateCartItem(productId, quantity);
          setCart(normalizeCart(data));
        } catch (error) {
          toast.error(error.message);
        }
      }),
    [withBusy, toast]
  );

  const removeFromCart = useCallback((productId) => updateQuantity(productId, 0), [updateQuantity]);

  const toggleWishlist = useCallback(
    async (product) => {
      if (!userId) return requireLogin("Please log in to save items to your wishlist.");
      const saved = wishlist.some((item) => item._id === product._id);
      try {
        const data = saved
          ? await api.removeWishlistItem(product._id)
          : await api.addWishlistItem(product._id);
        setWishlist(data.products || []);
        toast.success(saved ? "Removed from wishlist" : "Saved to wishlist");
      } catch (error) {
        toast.error(error.message);
      }
    },
    [userId, wishlist, requireLogin, toast]
  );

  const refreshCart = useCallback(async () => {
    if (!userId) return;
    try {
      setCart(normalizeCart(await api.fetchCart()));
    } catch {
      /* keep the last known cart */
    }
  }, [userId]);

  const value = useMemo(
    () => ({
      cart,
      wishlist,
      cartOpen,
      setCartOpen,
      busyIds,
      addToCart,
      updateQuantity,
      removeFromCart,
      toggleWishlist,
      refreshCart,
      isWishlisted: (id) => wishlist.some((item) => item._id === id),
    }),
    [cart, wishlist, cartOpen, busyIds, addToCart, updateQuantity, removeFromCart, toggleWishlist, refreshCart]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
