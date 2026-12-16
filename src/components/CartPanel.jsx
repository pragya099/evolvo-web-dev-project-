import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useShop } from "../context/shop";
import { formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { CartIcon, CloseIcon, MinusIcon, PlusIcon, TrashIcon } from "./ui/Icons";

export default function CartPanel() {
  const { cart, cartOpen, setCartOpen, updateQuantity, removeFromCart, busyIds } = useShop();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartOpen) return undefined;
    const onKey = (event) => event.key === "Escape" && setCartOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [cartOpen, setCartOpen]);

  const goCheckout = () => {
    setCartOpen(false);
    navigate("/checkout");
  };

  return (
    <>
      <div className={`drawer-backdrop ${cartOpen ? "show" : ""}`} onClick={() => setCartOpen(false)} aria-hidden="true" />
      <aside className={`drawer ${cartOpen ? "open" : ""}`} aria-label="Shopping cart" aria-hidden={!cartOpen} inert={!cartOpen}>
        <div className="drawer-head">
          <h2>Your cart <small>({cart.totalItems})</small></h2>
          <button type="button" className="icon-btn" aria-label="Close cart" onClick={() => setCartOpen(false)}>
            <CloseIcon />
          </button>
        </div>

        {cart.items.length === 0 ? (
          <div className="drawer-empty">
            <CartIcon size={40} />
            <h3>Your cart is empty</h3>
            <p>Add a few things you love and they’ll show up here.</p>
            <Link to="/products" className="btn btn-primary" onClick={() => setCartOpen(false)}>Start shopping</Link>
          </div>
        ) : (
          <>
            <ul className="drawer-items">
              {cart.items.map(({ product, quantity }) => (
                <li key={product._id} className="cart-line">
                  <ProductImage src={product.image} emoji={product.emoji} alt={product.name} className="cart-thumb" />
                  <div className="cart-line-info">
                    <Link to={`/products/${product._id}`} onClick={() => setCartOpen(false)}>{product.name}</Link>
                    <span className="muted">{formatPrice(product.price)}</span>
                    <div className="qty">
                      <button type="button" aria-label={`Decrease quantity of ${product.name}`} disabled={busyIds.includes(product._id)} onClick={() => updateQuantity(product._id, quantity - 1)}>
                        <MinusIcon size={14} />
                      </button>
                      <span aria-live="polite">{quantity}</span>
                      <button type="button" aria-label={`Increase quantity of ${product.name}`} disabled={busyIds.includes(product._id) || quantity >= product.stock} onClick={() => updateQuantity(product._id, quantity + 1)}>
                        <PlusIcon size={14} />
                      </button>
                    </div>
                  </div>
                  <div className="cart-line-end">
                    <strong>{formatPrice(product.price * quantity)}</strong>
                    <button type="button" className="icon-btn" aria-label={`Remove ${product.name}`} onClick={() => removeFromCart(product._id)}>
                      <TrashIcon size={18} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="drawer-foot">
              <div className="row-between">
                <span>Subtotal</span>
                <strong>{formatPrice(cart.subtotal)}</strong>
              </div>
              <small className="muted">Discounts and delivery are shown at checkout.</small>
              <button type="button" className="btn btn-primary btn-block" onClick={goCheckout}>Checkout</button>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
