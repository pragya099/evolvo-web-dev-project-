import { Link, useParams } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { trackOrder } from "../services/api";
import { ORDER_STATUS_LABELS, formatDate, formatPrice, shortId } from "../utils/format";
import { ErrorState, ListSkeleton } from "./ui/States";
import { PageHeader, StatusBadge } from "./ui/Misc";
import { CheckIcon } from "./ui/Icons";

const STEPS = ["placed", "confirmed", "processing", "shipped", "out_for_delivery", "delivered"];

export default function OrderTracking() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(() => trackOrder(id), [id]);

  if (error) return <div className="page"><ErrorState error={error} onRetry={reload} /></div>;
  if (loading && !data) return <div className="page"><ListSkeleton rows={2} /></div>;

  const t = data.tracking;
  const cancelled = t.status === "cancelled";
  const reached = new Map(t.history.map((h) => [h.status, h.at]));
  const currentIndex = STEPS.indexOf(t.status);

  return (
    <div className="page narrow">
      <PageHeader
        eyebrow="Order tracking"
        title={`Order #${shortId(t.orderId)}`}
        subtitle={`Placed ${formatDate(t.placedAt, true)}`}
        actions={<StatusBadge status={t.status} label={ORDER_STATUS_LABELS[t.status]} />}
      />

      {cancelled && <div className="alert alert-error">This order was cancelled{reached.get("cancelled") ? ` on ${formatDate(reached.get("cancelled"), true)}` : ""}.</div>}

      <section className="panel">
        <ol className="timeline">
          {STEPS.map((step, index) => {
            const done = !cancelled && index <= currentIndex;
            const active = !cancelled && index === currentIndex;
            return (
              <li key={step} className={`${done ? "done" : ""} ${active ? "active" : ""}`}>
                <span className="dot">{done ? <CheckIcon size={14} /> : null}</span>
                <div>
                  <strong>{ORDER_STATUS_LABELS[step]}</strong>
                  <small className="muted">{reached.get(step) ? formatDate(reached.get(step), true) : "Pending"}</small>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="panel info-grid">
        <div><h3>Tracking number</h3><p>{t.trackingNumber || "Will be added when your order ships"}</p></div>
        <div><h3>Delivering to</h3><p>{t.shippingAddress.fullName}<br />{t.shippingAddress.addressLine}, {t.shippingAddress.city}, {t.shippingAddress.state} {t.shippingAddress.postalCode}</p></div>
        <div><h3>Payment</h3><p>{t.paymentMethod === "cod" ? "Cash on delivery" : "Online"} · {t.paymentStatus}<br />Total {formatPrice(t.totalAmount)}</p></div>
      </section>

      <p className="note">Status updates are entered by the EVOLVO team. Live courier tracking is not connected yet.</p>
      <Link to="/orders" className="inline-link">← Back to my orders</Link>
    </div>
  );
}
