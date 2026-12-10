
function ProductDetails({ product, onBack, addToCart }) {
  if (!product) {
    return <p>Product not found.</p>
  }

  return (
    <section className="product-details">
      <button className="back-btn" onClick={onBack}>
        ← Back to Products
      </button>

      <div className="details-container">
        <div className="details-image">
          <span>{product.emoji}</span>
        </div>

        <div className="details-info">
          <p className="product-category">{product.category}</p>

          <h1>{product.name}</h1>

          <h2>₹{product.price.toLocaleString('en-IN')}</h2>

          <p className="details-description">
            {product.description}
          </p>

          <button
            className="add-cart-btn"
            onClick={() => addToCart(product)}
          >
            Add to Cart
          </button>
        </div>
      </div>
    </section>
  )
}

export default ProductDetails
