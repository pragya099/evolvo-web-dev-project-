import { useState } from "react";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../context/toast";
import { adminOrders, adminSetOrderStatus } from "../../services/api";
import { NEXT_ORDER_STATUSES, ORDER_STATUS_LABELS, formatDate, formatPrice, shortId } from "../../utils/format";
import { EmptyState, ErrorState, ListSkeleton } from "../ui/States";
import { Pagination, StatusBadge } from "../ui/Misc";

export default function AdminOrders() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [tracking, setTracking] = useState({});
  const [busy, setBusy] = useState(null);
  const { data, loading, error, reload } = useAsync(() => adminOrders({ status, page, limit: 10 }), [status, page]);

  const move = async (order, next) => {
    if (next === "cancelled" && !window.confirm("Cancel this order? Stock will be restored.")) return;
    setBusy(order._id);
    try {
      await adminSetOrderStatus(order._id, { orderStatus: next, ...(tracking[order._id] ? { trackingNumber: tracking[order._id] } : {}) });
      toast.success(`Order marked ${ORDER_STATUS_LABELS[next].toLowerCase()}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="stack">
      <div className="toolbar">
        <select aria-label="Filter by status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton /> : data.orders.length === 0 ? <EmptyState icon="📦" title="No orders" message="Nothing matches this filter." /> : (
        <>
          {data.orders.map((o) => (
            <article key={o._id} className="order-card">
              <header className="order-head">
                <div><strong>#{shortId(o._id)} · {o.user?.name || "Customer"}</strong><small className="muted">{o.user?.email} · {formatDate(o.createdAt, true)}</small></div>
                <StatusBadge status={o.orderStatus} label={ORDER_STATUS_LABELS[o.orderStatus]} />
              </header>
              <p className="muted">{o.items.map((i) => `${i.name} ×${i.quantity}`).join(", ")}</p>
              <p className="muted">{o.shippingAddress.addressLine}, {o.shippingAddress.city} · {o.shippingAddress.phone}</p>
              <div className="order-foot">
                <div>Total <strong>{formatPrice(o.totalAmount)}</strong> · {o.paymentMethod.toUpperCase()} · {o.paymentStatus}{o.resaleListing ? " · resale" : ""}</div>
                {NEXT_ORDER_STATUSES[o.orderStatus].length > 0 && (
                  <div className="btn-row">
                    {NEXT_ORDER_STATUSES[o.orderStatus].includes("shipped") && (
                      <input aria-label="Tracking number" placeholder="Tracking number" defaultValue={o.trackingNumber} onChange={(e) => setTracking((t) => ({ ...t, [o._id]: e.target.value }))} />
                    )}
                    {NEXT_ORDER_STATUSES[o.orderStatus].map((next) => (
                      <button key={next} type="button" disabled={busy === o._id} className={`btn btn-sm ${next === "cancelled" ? "btn-danger" : "btn-primary"}`} onClick={() => move(o, next)}>
                        {next === "cancelled" ? "Cancel" : `Mark ${ORDER_STATUS_LABELS[next].toLowerCase()}`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
