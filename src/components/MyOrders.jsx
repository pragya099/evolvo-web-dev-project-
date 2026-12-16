import { useState } from "react";
import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { useToast } from "../context/toast";
import { cancelMyOrder, fetchMyOrders } from "../services/api";
import { ORDER_STATUS_LABELS, formatDate, formatPrice, shortId } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { EmptyState, ErrorState, ListSkeleton } from "./ui/States";
import { PageHeader, StatusBadge } from "./ui/Misc";

export default function MyOrders() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(fetchMyOrders, []);
  const [cancelling, setCancelling] = useState(null);

  const cancel = async (order) => {
    if (!window.confirm(`Cancel order #${shortId(order._id)}?`)) return;
    setCancelling(order._id);
    try {
      const result = await cancelMyOrder(order._id);
      toast.success(result.message);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(null);
    }
  };

  const orders = data?.orders || [];

  return (
    <div className="page">
      <PageHeader eyebrow="Account" title="My orders" subtitle="Track, cancel or review what you’ve bought." />

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton /> : orders.length === 0 ? (
        <EmptyState icon="📦" title="No orders yet" message="When you place an order it will appear here." action={<Link to="/products" className="btn btn-primary">Start shopping</Link>} />
      ) : (
        <div className="stack-lg">
          {orders.map((order) => (
            <article key={order._id} className="order-card">
              <header className="order-head">
                <div>
                  <strong>Order #{shortId(order._id)}</strong>
                  <small className="muted">Placed {formatDate(order.createdAt)}{order.resaleListing ? " · Resale purchase" : ""}</small>
                </div>
                <StatusBadge status={order.orderStatus} label={ORDER_STATUS_LABELS[order.orderStatus]} />
              </header>

              <ul className="order-items">
                {order.items.map((item) => (
                  <li key={item._id}>
                    <ProductImage src={item.image || item.product?.image} emoji={item.product?.emoji} alt={item.name} className="cart-thumb" />
                    <div>
                      <strong>{item.name}</strong>
                      <small className="muted">Qty {item.quantity} × {formatPrice(item.price)}</small>
                      {order.orderStatus === "delivered" && item.product?._id && (
                        <Link className="inline-link" to={`/products/${item.product._id}#reviews`}>Write a review</Link>
                      )}
                    </div>
                    <span>{formatPrice(item.price * item.quantity)}</span>
                  </li>
                ))}
              </ul>

              <footer className="order-foot">
                <div className="muted">
                  Payment: {order.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · {order.paymentStatus}
                  {order.discountAmount > 0 && <> · Saved {formatPrice(order.discountAmount)} with {order.couponCode}</>}
                </div>
                <div className="order-total">Total <strong>{formatPrice(order.totalAmount)}</strong></div>
                <div className="btn-row">
                  <Link to={`/orders/${order._id}/track`} className="btn btn-outline btn-sm">Track</Link>
                  {order.orderStatus === "delivered" && <Link to="/my-resale" className="btn btn-ghost btn-sm">Resell</Link>}
                  {["placed", "confirmed"].includes(order.orderStatus) && (
                    <button type="button" className="btn btn-danger btn-sm" disabled={cancelling === order._id} onClick={() => cancel(order)}>
                      {cancelling === order._id ? "Cancelling…" : "Cancel order"}
                    </button>
                  )}
                </div>
              </footer>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
