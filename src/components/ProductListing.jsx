import ProductCard from './ProductCard'

function ProductListing({
  products,
  addToCart,
  addToWishlist,
  wishlist = [],
}) {
  return (
    <section className="listing-page">
      <div className="page-heading">
        <p className="section-label">EXPLORE EVOLVO</p>

        <h1>Discover Products</h1>

        <p>
          Find products that fit your needs and lifestyle.
        </p>
      </div>

      <div className="listing-toolbar">
        <p>{products.length} Products Found</p>

        <select defaultValue="default">
          <option value="default">Sort By</option>
          <option value="low">Price: Low to High</option>
          <option value="high">Price: High to Low</option>
          <option value="name">Name: A to Z</option>
        </select>
      </div>

      <div className="product-grid">
        {products.length > 0 ? (
          products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              addToCart={addToCart}
              addToWishlist={addToWishlist}
              wishlist={wishlist}
            />
          ))
        ) : (
          <p className="no-results">
            No products found.
          </p>
        )}
      </div>
    </section>
  )
}

export default ProductListing