import { useState } from "react";
import useAsync from "../hooks/useAsync";
import { adminDashboard } from "../services/api";
import { ORDER_STATUS_LABELS, formatDate, formatPrice, shortId } from "../utils/format";
import { ErrorState, ListSkeleton } from "./ui/States";
import { PageHeader, StatusBadge } from "./ui/Misc";
import AdminOrders from "./admin/AdminOrders";
import AdminProducts from "./admin/AdminProducts";
import AdminResale from "./admin/AdminResale";
import { AdminCoupons, AdminReviews, AdminUsers } from "./admin/AdminMore";

function Overview({ onGo }) {
  const { data, loading, error, reload } = useAsync(adminDashboard, []);
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <ListSkeleton rows={2} />;
  const s = data.stats;

  const cards = [
    ["Paid revenue", formatPrice(s.paidRevenue), "Collected from delivered COD orders"],
    ["Orders", s.orders.total, `${s.orders.pending} waiting to ship`],
    ["Customers", s.users.total, `${s.users.inactive} deactivated`],
    ["Products", s.products.active, `${s.products.inactive} archived`],
    ["Resale to review", s.resaleListings.pending_review || 0, `${s.resaleListings.approved || 0} live · ${s.resaleListings.sold || 0} sold`],
  ];

  return (
    <div className="stack-lg">
      <div className="stat-grid">
        {cards.map(([label, value, sub]) => (
          <div key={label} className="stat"><span>{label}</span><strong>{value}</strong><small className="muted">{sub}</small></div>
        ))}
      </div>
      {(s.resaleListings.pending_review || 0) > 0 && <div className="alert alert-info">{s.resaleListings.pending_review} resale listing(s) are waiting for approval. <button type="button" className="inline-link" onClick={() => onGo("resale")}>Review now</button></div>}
      <section className="panel">
        <h2>Recent orders</h2>
        {s.recentOrders.length === 0 ? <p className="muted">No orders yet.</p> : (
          <ul className="plain-list">{s.recentOrders.map((o) => (
            <li key={o._id}><div><strong>#{shortId(o._id)} · {o.user?.name}</strong><small className="muted">{formatDate(o.createdAt, true)}</small></div><span>{formatPrice(o.totalAmount)}</span><StatusBadge status={o.orderStatus} label={ORDER_STATUS_LABELS[o.orderStatus]} /></li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}

const TABS = [["overview", "Overview"], ["orders", "Orders"], ["products", "Products"], ["resale", "Resale review"], ["reviews", "Reviews"], ["coupons", "Coupons"], ["users", "Customers"]];

export default function AdminPanel() {
  const [tab, setTab] = useState("overview");

  return (
    <div className="page wide">
      <PageHeader eyebrow="Admin" title="Store management" subtitle="Orders, catalogue, resale approvals and customers." />
      <div className="tabs" role="tablist" aria-label="Admin sections">
        {TABS.map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "active" : ""} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "overview" && <Overview onGo={setTab} />}
        {tab === "orders" && <AdminOrders />}
        {tab === "products" && <AdminProducts />}
        {tab === "resale" && <AdminResale />}
        {tab === "reviews" && <AdminReviews />}
        {tab === "coupons" && <AdminCoupons />}
        {tab === "users" && <AdminUsers />}
      </div>
    </div>
  );
}
