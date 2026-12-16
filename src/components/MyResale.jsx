import { useState } from "react";
import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { useToast } from "../context/toast";
import { createResaleListing, fetchEligibleItems, fetchMyListings, removeResaleListing, updateResaleListing } from "../services/api";
import { CONDITION_LABELS, LISTING_STATUS_LABELS, compressImage, formatDate, formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { EmptyState, ErrorState, ListSkeleton } from "./ui/States";
import { Field, Modal, PageHeader, StatusBadge } from "./ui/Misc";

const MAX_IMAGES = 4;

function ImagePicker({ images, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const add = async (event) => {
    const files = Array.from(event.target.files || []).slice(0, MAX_IMAGES - images.length);
    event.target.value = "";
    if (!files.length) return;
    setBusy(true);
    try {
      const compressed = await Promise.all(files.map((file) => compressImage(file)));
      onChange([...images, ...compressed].slice(0, MAX_IMAGES));
    } catch (error) {
      toast.error(error.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="thumb-row">
        {images.map((src, i) => (
          <div key={i} className="thumb">
            <img src={src} alt={`Upload ${i + 1}`} />
            <button type="button" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(images.filter((_, n) => n !== i))}>×</button>
          </div>
        ))}
        {images.length < MAX_IMAGES && (
          <label className="thumb add">
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple onChange={add} />
            {busy ? "…" : "+ Add photo"}
          </label>
        )}
      </div>
      <small className="hint">Up to {MAX_IMAGES} photos. They are resized automatically.</small>
    </div>
  );
}

function ListingForm({ eligible, listing, onDone, onClose }) {
  const toast = useToast();
  const editing = Boolean(listing);
  const [pick, setPick] = useState(eligible?.[0] ? `${eligible[0].orderId}|${eligible[0].product._id}` : "");
  const [form, setForm] = useState({
    condition: listing?.condition || "good",
    askingPrice: listing?.askingPrice || "",
    description: listing?.description || "",
  });
  const [images, setImages] = useState(listing?.images || []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const selected = editing ? null : eligible.find((e) => `${e.orderId}|${e.product._id}` === pick);
  const maxPrice = editing ? listing.originalPrice : selected?.purchasePrice;

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!editing && !selected) return setError("Choose a product to sell.");
    if (!form.askingPrice || Number(form.askingPrice) <= 0) return setError("Enter your asking price.");
    if (maxPrice && Number(form.askingPrice) > maxPrice) return setError(`Price cannot exceed what you paid (${formatPrice(maxPrice)}).`);
    if (!form.description.trim()) return setError("Add a short description.");

    setSaving(true);
    try {
      const body = { ...form, askingPrice: Number(form.askingPrice), images };
      if (editing) await updateResaleListing(listing._id, body);
      else await createResaleListing({ ...body, orderId: selected.orderId, productId: selected.product._id });
      toast.success(editing ? "Listing updated and sent for review" : "Listing submitted for approval");
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "Edit listing" : "Sell a product"} onClose={onClose}>
      <form className="stack" onSubmit={submit} noValidate>
        <h2>{editing ? "Edit listing" : "Sell a product"}</h2>
        {error && <div className="alert alert-error" role="alert">{error}</div>}

        {!editing && (
          <Field label="Product you own" id="pick" hint="Only items from your delivered orders can be resold.">
            <select id="pick" value={pick} onChange={(e) => setPick(e.target.value)}>
              {eligible.map((e) => (
                <option key={`${e.orderId}|${e.product._id}`} value={`${e.orderId}|${e.product._id}`}>{e.name} — paid {formatPrice(e.purchasePrice)}</option>
              ))}
            </select>
          </Field>
        )}

        <div className="form-grid">
          <Field label="Condition" id="condition">
            <select id="condition" value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })}>
              {Object.entries(CONDITION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </Field>
          <Field label="Asking price (₹)" id="price" hint={maxPrice ? `Maximum ${formatPrice(maxPrice)}` : undefined}>
            <input id="price" type="number" min="1" max={maxPrice || undefined} value={form.askingPrice} onChange={(e) => setForm({ ...form, askingPrice: e.target.value })} />
          </Field>
        </div>
        <Field label="Description" id="desc"><textarea id="desc" rows="4" maxLength="2000" placeholder="Age, wear, what’s included…" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <ImagePicker images={images} onChange={setImages} />

        <div className="btn-row">
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : editing ? "Save & resubmit" : "Submit for approval"}</button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

export default function MyResale() {
  const toast = useToast();
  const listings = useAsync(fetchMyListings, []);
  const eligible = useAsync(fetchEligibleItems, []);
  const [modal, setModal] = useState(null);

  const refresh = () => {
    listings.reload();
    eligible.reload();
    setModal(null);
  };

  const remove = async (listing) => {
    if (!window.confirm(`Remove “${listing.title}” from the marketplace?`)) return;
    try {
      await removeResaleListing(listing._id);
      toast.success("Listing removed");
      refresh();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const items = (listings.data?.listings || []).filter((l) => l.status !== "removed");
  const eligibleItems = eligible.data?.items || [];

  return (
    <div className="page">
      <PageHeader
        eyebrow="Resale"
        title="My resale"
        subtitle="Sell products you bought on EVOLVO. Every listing is reviewed by our team first."
        actions={<button type="button" className="btn btn-primary" disabled={!eligibleItems.length} onClick={() => setModal({ type: "new" })}>+ Sell a product</button>}
      />

      <section className="panel">
        <h2>Ready to resell</h2>
        {eligible.loading && !eligible.data ? <ListSkeleton rows={1} /> : eligibleItems.length === 0 ? (
          <p className="muted">Products appear here once your order is <strong>delivered</strong>. <Link className="inline-link" to="/orders">View my orders</Link></p>
        ) : (
          <ul className="plain-list">
            {eligibleItems.map((e) => (
              <li key={`${e.orderId}${e.product._id}`}>
                <ProductImage src={e.product.image} emoji={e.product.emoji} alt={e.name} className="cart-thumb" />
                <div><strong>{e.name}</strong><small className="muted">Delivered {formatDate(e.deliveredAt)} · paid {formatPrice(e.purchasePrice)} · {e.available} available</small></div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2 className="section-title">Your listings</h2>
      {listings.error ? <ErrorState error={listings.error} onRetry={listings.reload} /> : listings.loading && !listings.data ? <ListSkeleton /> : items.length === 0 ? (
        <EmptyState icon="♻️" title="No listings yet" message="List a delivered product to give it a second life." />
      ) : (
        <div className="stack">
          {items.map((l) => (
            <article key={l._id} className="listing-row">
              <ProductImage src={l.images?.[0]} emoji={l.product?.emoji || "♻️"} alt={l.title} className="cart-thumb lg" />
              <div className="grow">
                <div className="row-between"><strong>{l.title}</strong><StatusBadge status={l.status} label={LISTING_STATUS_LABELS[l.status]} /></div>
                <small className="muted">{CONDITION_LABELS[l.condition]} · asking {formatPrice(l.askingPrice)} (paid {formatPrice(l.originalPrice)}) · listed {formatDate(l.createdAt)}</small>
                {l.status === "rejected" && <p className="alert alert-error">Rejected: {l.reviewNote}</p>}
                {l.status === "sold" && <p className="note">Sold on {formatDate(l.soldAt)}. The buyer pays cash on delivery.</p>}
              </div>
              {["pending_review", "rejected", "approved"].includes(l.status) && (
                <div className="btn-row">
                  <button type="button" className="btn btn-outline btn-sm" onClick={() => setModal({ type: "edit", listing: l })}>Edit</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(l)}>Remove</button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {modal?.type === "new" && <ListingForm eligible={eligibleItems} onDone={refresh} onClose={() => setModal(null)} />}
      {modal?.type === "edit" && <ListingForm listing={modal.listing} onDone={refresh} onClose={() => setModal(null)} />}
    </div>
  );
}
