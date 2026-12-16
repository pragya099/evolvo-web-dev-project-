import { Link } from "react-router-dom";
import { useShop } from "../context/shop";
import { formatPrice } from "../utils/format";
import ProductImage from "./ui/ProductImage";
import { HeartIcon, CartIcon } from "./ui/Icons";
import { Stars } from "./ui/Stars";

export default function ProductCard({ product }) {
  const { addToCart, toggleWishlist, isWishlisted, busyIds } = useShop();
  const saved = isWishlisted(product._id);
  const outOfStock = product.stock <= 0;

  return (
    <article className="product-card">
      <div className="product-media">
        <Link to={`/products/${product._id}`} aria-label={`View ${product.name}`}>
          <ProductImage src={product.image} emoji={product.emoji} alt={product.name} />
        </Link>

        <button
          type="button"
          className={`wish-btn ${saved ? "active" : ""}`}
          aria-pressed={saved}
          aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          onClick={() => toggleWishlist(product)}
        >
          <HeartIcon size={18} fill={saved ? "currentColor" : "none"} />
        </button>

        {outOfStock && <span className="tag tag-out">Sold out</span>}
        {!outOfStock && product.stock <= 5 && <span className="tag tag-low">Only {product.stock} left</span>}
      </div>

      <div className="product-info">
        <p className="product-category">{product.category}</p>
        <h3>
          <Link to={`/products/${product._id}`}>{product.name}</Link>
        </h3>
        {product.ratingCount > 0 ? <Stars value={product.ratingAverage} size={14} count={product.ratingCount} /> : <small className="muted">No reviews yet</small>}

        <div className="product-bottom">
          <strong className="price">{formatPrice(product.price)}</strong>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={outOfStock || busyIds.includes(product._id)}
            onClick={() => addToCart(product)}
            aria-label={`Add ${product.name} to cart`}
          >
            <CartIcon size={16} /> {outOfStock ? "Sold out" : "Add"}
          </button>
        </div>
      </div>
    </article>
  );
}
