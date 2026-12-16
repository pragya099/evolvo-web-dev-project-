import { useState } from "react";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../context/toast";
import { adminCoupons, adminCreateCoupon, adminDeleteCoupon, adminModerateReview, adminReviews, adminSetUserStatus, adminUpdateCoupon, adminUsers } from "../../services/api";
import { formatDate, formatPrice } from "../../utils/format";
import { Stars } from "../ui/Stars";
import { ErrorState, ListSkeleton } from "../ui/States";
import { Field, Pagination } from "../ui/Misc";

export function AdminUsers() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const { data, loading, error, reload } = useAsync(() => adminUsers({ page, search, limit: 10 }), [page, search]);

  const toggle = async (u) => {
    try {
      await adminSetUserStatus(u._id, !u.isActive);
      toast.success(u.isActive ? "User deactivated" : "User reactivated");
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div className="stack">
      <div className="toolbar"><input type="search" aria-label="Search users" placeholder="Search by name, email or phone" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /></div>
      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton /> : (
        <>
          <div className="table-wrap"><table className="table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th /></tr></thead>
            <tbody>{data.users.map((u) => (
              <tr key={u._id} className={u.isActive ? "" : "dim"}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{formatDate(u.createdAt)}</td><td>{u.isActive ? "Active" : "Deactivated"}</td>
                <td className="actions">{u.role !== "admin" && <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(u)}>{u.isActive ? "Deactivate" : "Reactivate"}</button>}</td></tr>
            ))}</tbody>
          </table></div>
          <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
        </>
      )}
    </div>
  );
}

export function AdminReviews() {
  const toast = useToast();
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useAsync(() => adminReviews({ page, limit: 10 }), [page]);

  const set = async (r, status) => {
    try {
      await adminModerateReview(r._id, status);
      toast.success(`Review ${status}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <ListSkeleton />;
  if (!data.reviews.length) return <p className="muted">No reviews yet.</p>;

  return (
    <div className="stack">
      {data.reviews.map((r) => (
        <article key={r._id} className="order-card">
          <div className="row-between"><strong>{r.product?.name}</strong><span className={`badge badge-${r.status === "approved" ? "delivered" : "cancelled"}`}>{r.status}</span></div>
          <Stars value={r.rating} size={14} />
          <p>{r.comment || <em className="muted">No comment</em>}</p>
          <div className="row-between"><small className="muted">{r.user?.name} · {formatDate(r.createdAt)}</small>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => set(r, r.status === "approved" ? "hidden" : "approved")}>{r.status === "approved" ? "Hide" : "Restore"}</button></div>
        </article>
      ))}
      <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={setPage} />
    </div>
  );
}

const BLANK = { code: "", description: "", discountType: "percentage", discountValue: "", minOrderAmount: "0", maxDiscount: "", usageLimit: "", perUserLimit: "1", expiresAt: "" };

export function AdminCoupons() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(() => adminCoupons({ limit: 50 }), []);
  const [form, setForm] = useState(BLANK);
  const [saving, setSaving] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const create = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await adminCreateCoupon({
        code: form.code, description: form.description, discountType: form.discountType, discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0), perUserLimit: Number(form.perUserLimit || 1),
        ...(form.maxDiscount ? { maxDiscount: Number(form.maxDiscount) } : {}), ...(form.usageLimit ? { usageLimit: Number(form.usageLimit) } : {}),
        expiresAt: new Date(form.expiresAt + "T23:59:59").toISOString(),
      });
      toast.success("Coupon created");
      setForm(BLANK);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c) => {
    try { await adminUpdateCoupon(c._id, { isActive: !c.isActive }); reload(); } catch (err) { toast.error(err.message); }
  };
  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try { await adminDeleteCoupon(c._id); toast.success("Coupon deleted"); reload(); } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="stack-lg">
      <form className="panel" onSubmit={create}>
        <h2>New coupon</h2>
        <div className="form-grid three">
          <Field label="Code" id="c-code"><input id="c-code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} /></Field>
          <Field label="Type" id="c-type"><select id="c-type" value={form.discountType} onChange={set("discountType")}><option value="percentage">Percentage</option><option value="fixed">Fixed amount</option></select></Field>
          <Field label={form.discountType === "percentage" ? "Discount %" : "Discount ₹"} id="c-val"><input id="c-val" type="number" min="1" required value={form.discountValue} onChange={set("discountValue")} /></Field>
          <Field label="Min order ₹" id="c-min"><input id="c-min" type="number" min="0" value={form.minOrderAmount} onChange={set("minOrderAmount")} /></Field>
          <Field label="Max discount ₹" id="c-max"><input id="c-max" type="number" min="0" value={form.maxDiscount} onChange={set("maxDiscount")} /></Field>
          <Field label="Total uses (blank = unlimited)" id="c-use"><input id="c-use" type="number" min="1" value={form.usageLimit} onChange={set("usageLimit")} /></Field>
          <Field label="Uses per customer" id="c-per"><input id="c-per" type="number" min="1" value={form.perUserLimit} onChange={set("perUserLimit")} /></Field>
          <Field label="Expires on" id="c-exp"><input id="c-exp" type="date" required value={form.expiresAt} onChange={set("expiresAt")} /></Field>
          <Field label="Description" id="c-desc"><input id="c-desc" value={form.description} onChange={set("description")} /></Field>
        </div>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Creating…" : "Create coupon"}</button>
      </form>

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ListSkeleton rows={2} /> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Expires</th><th>Status</th><th /></tr></thead>
          <tbody>{data.coupons.map((c) => (
            <tr key={c._id} className={c.isActive ? "" : "dim"}>
              <td><strong>{c.code}</strong></td>
              <td>{c.discountType === "percentage" ? `${c.discountValue}%` : formatPrice(c.discountValue)}{c.maxDiscount ? ` (max ${formatPrice(c.maxDiscount)})` : ""}</td>
              <td>{formatPrice(c.minOrderAmount)}</td><td>{c.usageCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td><td>{formatDate(c.expiresAt)}</td><td>{c.isActive ? "Active" : "Off"}</td>
              <td className="actions"><button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(c)}>{c.isActive ? "Disable" : "Enable"}</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(c)}>Delete</button></td>
            </tr>
          ))}</tbody>
        </table></div>
      )}
    </div>
  );
}
