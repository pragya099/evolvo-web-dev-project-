function Wishlist({ wishlist = [], setWishlist, addToCart }) {
  // Remove a product from the wishlist
  const removeFromWishlist = (productId) => {
    setWishlist((previous) =>
      previous.filter((product) => product.id !== productId)
    );
  };

  // Move a product from wishlist to cart
  const moveToCart = (product) => {
    addToCart(product);
    removeFromWishlist(product.id);
  };

  return (
    <section className="wishlist-page">
      {/* Wishlist Heading */}
      <div className="wishlist-heading">
        <span>YOUR COLLECTION</span>
        <h1>My Wishlist</h1>
        <p>Products you've saved for later.</p>
      </div>

      {/* Empty Wishlist */}
      {wishlist.length === 0 ? (
        <div className="wishlist-empty">
          <div className="wishlist-empty-icon">♡</div>
          <h2>Your wishlist is empty</h2>
          <p>Save products you love and find them here later.</p>
        </div>
      ) : (
        /* Wishlist Products */
        <div className="wishlist-grid">
          {wishlist.map((product) => (
            <div className="wishlist-card" key={product.id}>

              {/* Product Image */}
              <div className="wishlist-product-image">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <span>{product.emoji || "🛍️"}</span>
                )}
              </div>

              {/* Product Details */}
              <div className="wishlist-card-content">
                <h3>{product.name}</h3>

                <p className="wishlist-price">
                  ₹{Number(product.price).toLocaleString("en-IN")}
                </p>

                {/* Action Buttons */}
                <div className="wishlist-actions">
                  <button
                    onClick={() => moveToCart(product)}
                    className="wishlist-cart-btn"
                  >
                    Move to Cart
                  </button>

                  <button
                    onClick={() => removeFromWishlist(product.id)}
                    className="wishlist-remove-btn"
                  >
                    Remove
                  </button>
                </div>
              </div>

            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export default Wishlist;