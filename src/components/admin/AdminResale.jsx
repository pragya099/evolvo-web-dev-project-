import { useState } from "react";
import useAsync from "../../hooks/useAsync";
import { useToast } from "../../context/toast";
import { adminPendingListings, adminReviewListing } from "../../services/api";
import { CONDITION_LABELS, formatDate, formatPrice } from "../../utils/format";
import ProductImage from "../ui/ProductImage";
import { EmptyState, ErrorState, ListSkeleton } from "../ui/States";

export default function AdminResale() {
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(adminPendingListings, []);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(null);

  const decide = async (listing, decision) => {
    if (decision === "rejected" && !(notes[listing._id] || "").trim()) return toast.error("Add a reason for the seller before rejecting.");
    setBusy(listing._id);
    try {
      await adminReviewListing(listing._id, { decision, reviewNote: notes[listing._id] || "" });
      toast.success(`Listing ${decision}`);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <ListSkeleton />;
  if (data.listings.length === 0) return <EmptyState icon="✅" title="Nothing to review" message="New resale listings will appear here for approval." />;

  return (
    <div className="stack">
      {data.listings.map((l) => (
        <article key={l._id} className="order-card">
          <div className="listing-row">
            <ProductImage src={l.images?.[0]} emoji={l.product?.emoji || "♻️"} alt={l.title} className="cart-thumb lg" />
            <div className="grow">
              <strong>{l.title}</strong>
              <small className="muted">{l.category} · {CONDITION_LABELS[l.condition]} · asking {formatPrice(l.askingPrice)} (paid {formatPrice(l.originalPrice)})</small>
              <small className="muted">Seller: {l.seller?.name} ({l.seller?.email}) · {formatDate(l.createdAt)}</small>
              <p>{l.description}</p>
            </div>
          </div>
          <div className="order-foot">
            <input aria-label="Review note" placeholder="Note to seller (required to reject)" value={notes[l._id] || ""} onChange={(e) => setNotes((n) => ({ ...n, [l._id]: e.target.value }))} />
            <div className="btn-row">
              <button type="button" className="btn btn-primary btn-sm" disabled={busy === l._id} onClick={() => decide(l, "approved")}>Approve</button>
              <button type="button" className="btn btn-danger btn-sm" disabled={busy === l._id} onClick={() => decide(l, "rejected")}>Reject</button>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}
