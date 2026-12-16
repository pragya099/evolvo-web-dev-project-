import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { fetchCategories } from "../services/api";
import { CATEGORY_EMOJI } from "../utils/format";
import { Skeleton } from "./ui/States";

export default function CategorySection() {
  const { data, loading } = useAsync(fetchCategories, []);
  const categories = data?.categories || [];

  return (
    <section className="section">
      <div className="section-heading">
        <p className="eyebrow">Explore categories</p>
        <h2>Shop by category</h2>
      </div>

      <div className="category-grid">
        {loading && !data
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="sk-category" />)
          : categories.map((category) => (
              <Link key={category.name} className="category-card" to={`/products?category=${encodeURIComponent(category.name)}`}>
                <span className="category-emoji" aria-hidden="true">{CATEGORY_EMOJI[category.name] || "🛍️"}</span>
                <h3>{category.name}</h3>
                <small>{category.count} product{category.count === 1 ? "" : "s"}</small>
              </Link>
            ))}
      </div>
    </section>
  );
}
