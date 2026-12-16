import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useShop } from "../context/shop";
import { useToast } from "../context/toast";
import { placeOrder, validateCoupon } from "../services/api";
import { formatPrice, shortId } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { EmptyState } from "./ui/States";
import { Field } from "./ui/Misc";
import { CheckIcon } from "./ui/Icons";

const ADDRESS_KEY = "evolvo_last_address";

const loadAddress = (user) => {
  try {
    const saved = JSON.parse(localStorage.getItem(ADDRESS_KEY) || "null");
    if (saved) return saved;
  } catch {
    /* ignore corrupt data */
  }
  return { fullName: user?.name || "", phone: user?.phone || "", addressLine: "", city: "", state: "", postalCode: "", country: "India" };
};

export default function CheckoutPage() {
  const { user } = useAuth();
  const { cart, refreshCart } = useShop();
  const toast = useToast();

  const [address, setAddress] = useState(() => loadAddress(user));
  const [errors, setErrors] = useState({});
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [couponBusy, setCouponBusy] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [placed, setPlaced] = useState(null);

  // A discount was calculated for a specific cart; drop it if the cart changes.
  useEffect(() => {
    Promise.resolve().then(() => setCoupon(null));
  }, [cart.subtotal]);

  if (placed) {
    return (
      <div className="page narrow">
        <div className="state-box success">
          <div className="success-mark"><CheckIcon size={32} /></div>
          <h1>Order placed!</h1>
          <p>Thank you. Your order <strong>#{shortId(placed._id)}</strong> of {formatPrice(placed.totalAmount)} is confirmed. Pay in cash when it arrives.</p>
          <div className="btn-row">
            <Link to={`/orders/${placed._id}/track`} className="btn btn-primary">Track order</Link>
            <Link to="/products" className="btn btn-outline">Continue shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="page narrow">
        <EmptyState icon="🛒" title="Your cart is empty" message="Add something to your cart before checking out." action={<Link to="/products" className="btn btn-primary">Browse products</Link>} />
      </div>
    );
  }

  const discount = coupon?.discountAmount || 0;
  const total = cart.subtotal - discount;

  const change = (event) => {
    const { name, value } = event.target;
    setAddress((a) => ({ ...a, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const applyCoupon = async () => {
    setCouponError("");
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    try {
      const data = await validateCoupon(couponInput.trim());
      setCoupon({ ...data.coupon, discountAmount: data.discountAmount });
      toast.success(`Coupon ${data.coupon.code} applied`);
    } catch (error) {
      setCoupon(null);
      setCouponError(error.message);
    } finally {
      setCouponBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = {};
    ["fullName", "addressLine", "city", "state"].forEach((key) => {
      if (!address[key].trim()) found[key] = "This field is required.";
    });
    if (!/^\+?[0-9\s-]{7,15}$/.test(address.phone)) found.phone = "Enter a valid phone number.";
    if (!/^[A-Za-z0-9\s-]{4,10}$/.test(address.postalCode)) found.postalCode = "Enter a valid postal code.";
    setErrors(found);
    if (Object.keys(found).length) return;

    setPlacing(true);
    try {
      const data = await placeOrder({
        shippingAddress: Object.fromEntries(Object.entries(address).map(([k, v]) => [k, v.trim()])),
        paymentMethod: "cod",
        ...(coupon ? { couponCode: coupon.code } : {}),
      });
      localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
      await refreshCart();
      setPlaced(data.order);
    } catch (error) {
      toast.error(error.message);
      refreshCart();
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="page">
      <header className="page-header"><div><p className="eyebrow">Checkout</p><h1>Complete your order</h1></div></header>

      <form className="checkout-layout" onSubmit={submit} noValidate>
        <div className="stack-lg">
          <section className="panel">
            <h2>Delivery address</h2>
            <div className="form-grid">
              <Field label="Full name" id="fullName" error={errors.fullName}><input id="fullName" name="fullName" autoComplete="name" value={address.fullName} onChange={change} /></Field>
              <Field label="Phone" id="phone" error={errors.phone}><input id="phone" name="phone" type="tel" autoComplete="tel" value={address.phone} onChange={change} /></Field>
              <div className="span-2"><Field label="Address" id="addressLine" error={errors.addressLine}><input id="addressLine" name="addressLine" autoComplete="street-address" value={address.addressLine} onChange={change} /></Field></div>
              <Field label="City" id="city" error={errors.city}><input id="city" name="city" autoComplete="address-level2" value={address.city} onChange={change} /></Field>
              <Field label="State" id="state" error={errors.state}><input id="state" name="state" autoComplete="address-level1" value={address.state} onChange={change} /></Field>
              <Field label="Postal code" id="postalCode" error={errors.postalCode}><input id="postalCode" name="postalCode" autoComplete="postal-code" value={address.postalCode} onChange={change} /></Field>
              <Field label="Country" id="country"><input id="country" name="country" value={address.country} onChange={change} /></Field>
            </div>
          </section>

          <section className="panel">
            <h2>Payment</h2>
            <label className="option selected">
              <input type="radio" name="payment" checked readOnly />
              <div><strong>Cash on delivery</strong><small>Pay when your order arrives.</small></div>
            </label>
            <label className="option disabled">
              <input type="radio" name="payment" disabled />
              <div><strong>Online payment <span className="tag tag-soon">Coming soon</span></strong><small>Cards, UPI and net banking will be available once the payment gateway is connected.</small></div>
            </label>
          </section>
        </div>

        <aside className="panel summary">
          <h2>Order summary</h2>
          <ul className="summary-items">
            {cart.items.map(({ product, quantity }) => (
              <li key={product._id}>
                <ProductImage src={product.image} emoji={product.emoji} alt={product.name} className="cart-thumb" />
                <div><strong>{product.name}</strong><small className="muted">Qty {quantity}</small></div>
                <span>{formatPrice(product.price * quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="coupon-row">
            <input aria-label="Coupon code" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value.toUpperCase())} />
            <button type="button" className="btn btn-outline btn-sm" onClick={applyCoupon} disabled={couponBusy}>{couponBusy ? "…" : "Apply"}</button>
          </div>
          {couponError && <small className="form-error" role="alert">{couponError}</small>}

          <dl className="totals">
            <div><dt>Subtotal</dt><dd>{formatPrice(cart.subtotal)}</dd></div>
            {coupon && <div className="discount"><dt>Coupon ({coupon.code})</dt><dd>−{formatPrice(discount)}</dd></div>}
            <div><dt>Delivery</dt><dd>Free</dd></div>
            <div className="grand"><dt>Total</dt><dd>{formatPrice(total)}</dd></div>
          </dl>

          <button className="btn btn-primary btn-block btn-lg" disabled={placing}>{placing ? "Placing order…" : `Place order · ${formatPrice(total)}`}</button>
          <small className="muted center-text">The final amount is confirmed by our server when the order is placed.</small>
        </aside>
      </form>
    </div>
  );
}
