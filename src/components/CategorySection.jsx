
function CategorySection({ onCategorySelect }) {
  const categories = [
    { id: 1, name: 'Electronics', emoji: '🎧' },
    { id: 2, name: 'Study & Office', emoji: '💡' },
    { id: 3, name: 'Fashion', emoji: '🎒' },
    { id: 4, name: 'Home & Living', emoji: '🏠' },
  ]

  return (
    <section className="category-section">
      <div className="section-heading">
        <p className="section-label">EXPLORE CATEGORIES</p>
        <h2>Shop by Category</h2>
      </div>

      <div className="category-grid">
        {categories.map((category) => (
          <button
            className="category-card"
            key={category.id}
            onClick={() => onCategorySelect(category.name)}
          >
            <span>{category.emoji}</span>
            <h3>{category.name}</h3>
          </button>
        ))}
      </div>
    </section>
  )
}

export default CategorySection
