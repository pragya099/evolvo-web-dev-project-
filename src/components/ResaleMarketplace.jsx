import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import useDebounce from "../hooks/useDebounce";
import { useAuth } from "../context/auth";
import { useToast } from "../context/toast";
import { buyResaleListing, fetchResaleListing, fetchResaleListings } from "../services/api";
import { CONDITION_LABELS, formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { EmptyState, ErrorState, ProductGridSkeleton, Skeleton } from "./ui/States";
import { Field, Modal, PageHeader, Pagination } from "./ui/Misc";
import { SearchIcon, ShieldIcon } from "./ui/Icons";

const EMPTY_ADDRESS = { fullName: "", phone: "", addressLine: "", city: "", state: "", postalCode: "", country: "India" };

function ListingModal({ id, onClose, onBought }) {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { data, error } = useAsync(() => fetchResaleListing(id), [id]);
  const [image, setImage] = useState(0);
  const [buying, setBuying] = useState(false);
  const [address, setAddress] = useState(() => ({ ...EMPTY_ADDRESS, fullName: user?.name || "", phone: user?.phone || "" }));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const listing = data?.listing;
  const isOwn = listing && user && String(listing.seller?._id) === String(user.id);

  const startBuy = () => {
    if (!user) {
      toast.info("Please log in to buy this item.");
      navigate("/login", { state: { from: `/marketplace?open=${id}` } });
      return;
    }
    setBuying(true);
  };

  const confirm = async (event) => {
    event.preventDefault();
    const found = {};
    ["fullName", "addressLine", "city", "state"].forEach((k) => !address[k].trim() && (found[k] = "Required"));
    if (!/^\+?[0-9\s-]{7,15}$/.test(address.phone)) found.phone = "Enter a valid phone number";
    if (!/^[A-Za-z0-9\s-]{4,10}$/.test(address.postalCode)) found.postalCode = "Enter a valid postal code";
    setErrors(found);
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await buyResaleListing(id, { shippingAddress: address, paymentMethod: "cod" });
      toast.success("Order placed! Pay on delivery.");
      onBought();
      navigate("/orders");
    } catch (err) {
      toast.error(err.message);
      if (err.status === 409) onBought();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Resale listing" onClose={onClose} wide>
      {error ? (
        <ErrorState error={error.status === 404 ? { message: "This item is no longer available." } : error} />
      ) : !listing ? (
        <Skeleton className="sk-detail-media" />
      ) : buying ? (
        <form className="stack" onSubmit={confirm} noValidate>
          <h2>Confirm purchase</h2>
          <p className="muted">{listing.title} · <strong>{formatPrice(listing.askingPrice)}</strong> · Cash on delivery</p>
          <div className="form-grid">
            <Field label="Full name" id="b-name" error={errors.fullName}><input id="b-name" value={address.fullName} onChange={(e) => setAddress({ ...address, fullName: e.target.value })} /></Field>
            <Field label="Phone" id="b-phone" error={errors.phone}><input id="b-phone" type="tel" value={address.phone} onChange={(e) => setAddress({ ...address, phone: e.target.value })} /></Field>
            <div className="span-2"><Field label="Address" id="b-addr" error={errors.addressLine}><input id="b-addr" value={address.addressLine} onChange={(e) => setAddress({ ...address, addressLine: e.target.value })} /></Field></div>
            <Field label="City" id="b-city" error={errors.city}><input id="b-city" value={address.city} onChange={(e) => setAddress({ ...address, city: e.target.value })} /></Field>
            <Field label="State" id="b-state" error={errors.state}><input id="b-state" value={address.state} onChange={(e) => setAddress({ ...address, state: e.target.value })} /></Field>
            <Field label="Postal code" id="b-pin" error={errors.postalCode}><input id="b-pin" value={address.postalCode} onChange={(e) => setAddress({ ...address, postalCode: e.target.value })} /></Field>
          </div>
          <div className="btn-row">
            <button className="btn btn-primary" disabled={saving}>{saving ? "Placing order…" : "Place order"}</button>
            <button type="button" className="btn btn-ghost" onClick={() => setBuying(false)}>Back</button>
          </div>
        </form>
      ) : (
        <div className="detail-layout compact">
          <div>
            <ProductImage src={listing.images?.[image]} emoji="♻️" alt={listing.title} className="detail-media" loading="eager" />
            {listing.images?.length > 1 && (
              <div className="thumb-row">
                {listing.images.map((src, i) => (
                  <button key={i} type="button" className={i === image ? "active" : ""} aria-label={`Show image ${i + 1}`} onClick={() => setImage(i)}>
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="detail-info">
            <p className="product-category">{listing.category} · {CONDITION_LABELS[listing.condition]}</p>
            <h2>{listing.title}</h2>
            <p className="detail-price">{formatPrice(listing.askingPrice)} <small className="muted">was {formatPrice(listing.originalPrice)}</small></p>
            <p className="detail-desc">{listing.description}</p>
            <p className="note"><ShieldIcon size={16} /> The seller bought this from EVOLVO — ownership is verified from a delivered order.</p>
            <p className="muted">Sold by {listing.seller?.name || "an EVOLVO member"}</p>
            {isOwn ? (
              <p className="note">This is your own listing.</p>
            ) : (
              <button type="button" className="btn btn-primary btn-lg" onClick={startBuy}>Buy now · Cash on delivery</button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function ResaleMarketplace() {
  const [params, setParams] = useSearchParams();
  const [term, setTerm] = useState(params.get("q") || "");
  const q = useDebounce(term, 400);
  const category = params.get("category") || "";
  const condition = params.get("condition") || "";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page")) || 1;
  const open = params.get("open");

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: "", ...changes }).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  };

  const { data, loading, error, reload } = useAsync(
    () => fetchResaleListings({ q, category, condition, sort, page, limit: 12 }),
    [q, category, condition, sort, page]
  );
  const listings = data?.listings || [];

  return (
    <div className="page">
      <PageHeader eyebrow="Second-life marketplace" title="Resale marketplace" subtitle="Pre-loved products from EVOLVO customers. Every item was bought here and is checked by our team before it goes live." />

      <div className="toolbar wrap">
        <div className="input-icon grow">
          <SearchIcon size={16} />
          <input type="search" aria-label="Search resale listings" placeholder="Search listings" value={term} onChange={(e) => setTerm(e.target.value)} />
        </div>
        <select aria-label="Category" value={category} onChange={(e) => update({ category: e.target.value })}>
          <option value="">All categories</option>
          {(data?.categories || []).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select aria-label="Condition" value={condition} onChange={(e) => update({ condition: e.target.value })}>
          <option value="">Any condition</option>
          {Object.entries(CONDITION_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <select aria-label="Sort" value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}>
          <option value="newest">Newest</option>
          <option value="price_asc">Price: low to high</option>
          <option value="price_desc">Price: high to low</option>
        </select>
      </div>

      {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? <ProductGridSkeleton count={4} /> : listings.length === 0 ? (
        <EmptyState icon="♻️" title="No listings found" message="No approved listings match your search yet. Check back soon, or list a product you own." />
      ) : (
        <>
          <div className="product-grid">
            {listings.map((l) => (
              <article key={l._id} className="product-card">
                <button type="button" className="product-media as-button" aria-label={`View ${l.title}`} onClick={() => update({ open: l._id })}>
                  <ProductImage src={l.images?.[0]} emoji="♻️" alt={l.title} />
                  <span className="tag tag-condition">{CONDITION_LABELS[l.condition]}</span>
                </button>
                <div className="product-info">
                  <p className="product-category">{l.category}</p>
                  <h3><button type="button" className="link-button" onClick={() => update({ open: l._id })}>{l.title}</button></h3>
                  <div className="product-bottom">
                    <div><strong className="price">{formatPrice(l.askingPrice)}</strong> <small className="muted strike">{formatPrice(l.originalPrice)}</small></div>
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => update({ open: l._id })}>View</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <Pagination page={data.page} totalPages={data.pages} onChange={(p) => update({ page: p })} />
        </>
      )}

      {open && <ListingModal id={open} onClose={() => update({ open: "" })} onBought={() => { update({ open: "" }); reload(); }} />}
    </div>
  );
}
