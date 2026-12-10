import ProductCard from './ProductCard'

function ProductList({
  products,
  addToCart,
  addToWishlist,
  wishlist = [],
}) {
  // Show a message if no products match the search
  if (products.length === 0) {
    return (
      <p className="no-results">
        No products found.
      </p>
    )
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          addToCart={addToCart}
          addToWishlist={addToWishlist}
          wishlist={wishlist}
        />
      ))}
    </div>
  )
}

export default ProductList