import { useState } from "react";

const resaleProducts = [
  {
    id: "R101",
    name: "Wireless Headphones",
    category: "Electronics",
    originalPrice: 1499,
    price: 900,
    condition: "Good",
    description: "Well-maintained headphones in good working condition.",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500",
  },
  {
    id: "R102",
    name: "Minimal Desk Lamp",
    category: "Home Decor",
    originalPrice: 899,
    price: 500,
    condition: "Like New",
    description: "Minimal desk lamp with a clean and modern design.",
    image: "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=500",
  },
  {
    id: "R103",
    name: "Casual Backpack",
    category: "Accessories",
    originalPrice: 1199,
    price: 700,
    condition: "Good",
    description: "Spacious backpack suitable for everyday use.",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
  },
];

function ResaleMarketplace({ addToCart }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedProduct, setSelectedProduct] = useState(null);

  const categories = [
    "All",
    ...new Set(resaleProducts.map((product) => product.category)),
  ];

  const filteredProducts = resaleProducts.filter((product) => {
    const matchesSearch = product.name
      .toLowerCase()
      .includes(searchTerm.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      product.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <section className="resale-marketplace">
      <div className="resale-heading">
        <span className="resale-tag">SECOND LIFE, SAME VALUE</span>
        <h1>Resale Marketplace</h1>
        <p>
          Discover pre-loved products and give them a new home.
        </p>
      </div>

      <div className="resale-controls">
        <input
          type="text"
          placeholder="Search resale products..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
        >
          {categories.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
      </div>

      <div className="resale-grid">
        {filteredProducts.length > 0 ? (
          filteredProducts.map((product) => (
            <div className="resale-card" key={product.id}>
              <img src={product.image} alt={product.name} />

              <div className="resale-card-content">
                <span className="resale-condition">
                  {product.condition}
                </span>

                <p className="resale-category">
                  {product.category}
                </p>

                <h3>{product.name}</h3>

                <div className="resale-prices">
                  <strong>₹{product.price}</strong>
                  <del>₹{product.originalPrice}</del>
                </div>

                <div className="resale-card-actions">
                  <button
                    className="resale-details-btn"
                    onClick={() => setSelectedProduct(product)}
                  >
                    View Details
                  </button>

                  <button
                    className="resale-cart-btn"
                    onClick={() => addToCart(product)}
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            </div>
          ))
        ) : (
          <p className="resale-empty">
            No resale products found.
          </p>
        )}
      </div>

      {selectedProduct && (
        <div className="resale-modal-overlay">
          <div className="resale-modal">
            <button
              className="resale-close"
              onClick={() => setSelectedProduct(null)}
            >
              ×
            </button>

            <img
              src={selectedProduct.image}
              alt={selectedProduct.name}
            />

            <h2>{selectedProduct.name}</h2>
            <p>{selectedProduct.description}</p>
            <p>Condition: {selectedProduct.condition}</p>
            <h3>₹{selectedProduct.price}</h3>

            <button
              className="resale-cart-btn"
              onClick={() => {
                addToCart(selectedProduct);
                setSelectedProduct(null);
              }}
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default ResaleMarketplace;