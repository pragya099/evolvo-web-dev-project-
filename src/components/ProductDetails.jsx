import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { useAuth } from "../context/auth";
import { useShop } from "../context/shop";
import { useToast } from "../context/toast";
import { fetchCanReview, fetchProduct, fetchProductReviews, submitReview } from "../services/api";
import { formatDate, formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { Stars, StarInput } from "./ui/Stars";
import { ErrorState, Skeleton } from "./ui/States";
import { HeartIcon, MinusIcon, PlusIcon, CartIcon } from "./ui/Icons";

function ReviewSection({ productId, onChanged }) {
  const { user } = useAuth();
  const toast = useToast();
  const reviews = useAsync(() => fetchProductReviews(productId), [productId]);
  const eligibility = useAsync(() => (user ? fetchCanReview(productId) : Promise.resolve(null)), [productId, user?.id]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);

  const existing = eligibility.data?.review;
  const submit = async (event) => {
    event.preventDefault();
    if (!rating && !existing) return toast.error("Please choose a star rating.");
    setSaving(true);
    try {
      await submitReview({ productId, rating: rating || existing.rating, comment: comment || existing?.comment || "" });
      toast.success("Thanks for your review!");
      setRating(0);
      setComment("");
      reviews.reload();
      eligibility.reload();
      onChanged();
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  const list = reviews.data?.reviews || [];
  const summary = reviews.data?.summary;

  return (
    <section className="reviews" id="reviews" aria-labelledby="reviews-title">
      <h2 id="reviews-title">Customer reviews</h2>
      {summary?.count > 0 && (
        <div className="review-summary">
          <strong>{summary.average.toFixed(1)}</strong>
          <Stars value={summary.average} size={20} />
          <span className="muted">{summary.count} review{summary.count === 1 ? "" : "s"}</span>
        </div>
      )}

      {user && eligibility.data?.canReview && (
        <form className="review-form" onSubmit={submit}>
          <h3>{existing ? "Update your review" : "Write a review"}</h3>
          <StarInput value={rating || existing?.rating || 0} onChange={setRating} />
          <textarea rows="3" maxLength="1000" placeholder="Share what you liked or didn’t (optional)" defaultValue={existing?.comment || ""} onChange={(e) => setComment(e.target.value)} />
          <button className="btn btn-primary" disabled={saving}>{saving ? "Saving…" : existing ? "Update review" : "Submit review"}</button>
        </form>
      )}
      {user && eligibility.data && !eligibility.data.canReview && (
        <p className="note">You can review this product after your order has been delivered.</p>
      )}
      {!user && <p className="note"><Link to="/login">Log in</Link> to review products you’ve bought.</p>}

      {reviews.loading && !reviews.data ? (
        <Skeleton className="sk-row" />
      ) : list.length === 0 ? (
        <p className="muted">No reviews yet. Be the first once you’ve received this product.</p>
      ) : (
        <ul className="review-list">
          {list.map((review) => (
            <li key={review._id}>
              <div className="row-between">
                <strong>{review.user?.name || "Customer"}</strong>
                <small className="muted">{formatDate(review.createdAt)}</small>
              </div>
              <Stars value={review.rating} size={14} />
              {review.comment && <p>{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart, toggleWishlist, isWishlisted, busyIds } = useShop();
  const { data, loading, error, reload } = useAsync(() => fetchProduct(id), [id]);
  const [quantity, setQuantity] = useState(1);

  if (error) {
    return (
      <div className="page">
        <ErrorState error={error.status === 404 ? { message: "This product doesn’t exist or is no longer available." } : error} onRetry={error.status === 404 ? () => navigate("/products") : reload} />
      </div>
    );
  }

  if (loading && !data) {
    return (
      <div className="page detail-layout">
        <Skeleton className="sk-detail-media" />
        <div className="stack"><Skeleton className="sk-line short" /><Skeleton className="sk-line" /><Skeleton className="sk-line medium" /></div>
      </div>
    );
  }

  const product = data.product;
  const outOfStock = product.stock <= 0;
  const saved = isWishlisted(product._id);
  const qty = Math.min(quantity, Math.max(product.stock, 1));

  return (
    <div className="page">
      <nav className="breadcrumb" aria-label="Breadcrumb">
        <Link to="/products">Shop</Link> / <Link to={`/products?category=${encodeURIComponent(product.category)}`}>{product.category}</Link> / <span>{product.name}</span>
      </nav>

      <div className="detail-layout">
        <ProductImage src={product.image} emoji={product.emoji} alt={product.name} className="detail-media" loading="eager" />

        <div className="detail-info">
          <p className="product-category">{product.category}</p>
          <h1>{product.name}</h1>
          {product.ratingCount > 0 ? (
            <a href="#reviews" className="rating-link"><Stars value={product.ratingAverage} count={product.ratingCount} /></a>
          ) : <small className="muted">No reviews yet</small>}

          <p className="detail-price">{formatPrice(product.price)}</p>
          <p className={`stock ${outOfStock ? "out" : product.stock <= 5 ? "low" : "in"}`}>
            {outOfStock ? "Currently out of stock" : product.stock <= 5 ? `Only ${product.stock} left — order soon` : "In stock"}
          </p>
          <p className="detail-desc">{product.description}</p>

          {!outOfStock && (
            <div className="qty-row">
              <span>Quantity</span>
              <div className="qty">
                <button type="button" aria-label="Decrease quantity" disabled={qty <= 1} onClick={() => setQuantity(qty - 1)}><MinusIcon size={14} /></button>
                <span aria-live="polite">{qty}</span>
                <button type="button" aria-label="Increase quantity" disabled={qty >= product.stock} onClick={() => setQuantity(qty + 1)}><PlusIcon size={14} /></button>
              </div>
            </div>
          )}

          <div className="detail-actions">
            <button type="button" className="btn btn-primary btn-lg" disabled={outOfStock || busyIds.includes(product._id)} onClick={() => addToCart(product, qty)}>
              <CartIcon size={18} /> {outOfStock ? "Sold out" : "Add to cart"}
            </button>
            <button type="button" className={`btn btn-outline btn-lg ${saved ? "is-saved" : ""}`} aria-pressed={saved} onClick={() => toggleWishlist(product)}>
              <HeartIcon size={18} fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Wishlist"}
            </button>
          </div>

          <ul className="detail-points">
            <li>Cash on delivery available</li>
            <li>Cancel any time before it ships</li>
            <li>Resell it on EVOLVO once it’s delivered</li>
          </ul>
        </div>
      </div>

      <ReviewSection productId={product._id} onChanged={reload} />
    </div>
  );
}
