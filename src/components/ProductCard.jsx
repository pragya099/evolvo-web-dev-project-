function ProductCard({
  product,
  addToCart,
  addToWishlist,
  wishlist = [],
}) {
  const isWishlisted = wishlist.some(
    (item) => item.id === product.id
  );

  return (
    <div className="product-card">
      <div className="product-image">
        <span>{product.emoji}</span>

        <button
          className={`wishlist-overlay ${
            isWishlisted ? "active" : ""
          }`}
          onClick={() => addToWishlist(product)}
          aria-label={
            isWishlisted
              ? "Already in Wishlist"
              : "Add to Wishlist"
          }
        >
          {isWishlisted ? "♥" : "♡"}
        </button>
      </div>

      <div className="product-info">
        <p className="product-category">
          {product.category}
        </p>

        <h3>{product.name}</h3>

        <div className="product-bottom">
          <strong>
            ₹{product.price.toLocaleString("en-IN")}
          </strong>

          <button
            className="add-cart-btn"
            onClick={() => addToCart(product)}
          >
            Add to Cart
          </button>
        </div>
      </div>
    </div>
  );
}

export default ProductCard;