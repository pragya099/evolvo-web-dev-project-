import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import useDebounce from "../hooks/useDebounce";
import { fetchCategories, fetchProducts } from "../services/api";
import ProductList from "./ProductList";
import { EmptyState, ErrorState, ProductGridSkeleton } from "./ui/States";
import { Pagination } from "./ui/Misc";
import { FilterIcon, SearchIcon } from "./ui/Icons";

const SORTS = [
  ["newest", "Newest"],
  ["price_asc", "Price: low to high"],
  ["price_desc", "Price: high to low"],
  ["rating", "Top rated"],
  ["name_asc", "Name: A–Z"],
];

export default function ProductListing() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "";
  const sort = params.get("sort") || "newest";
  const page = Number(params.get("page")) || 1;
  const inStock = params.get("inStock") === "true";
  const urlMin = params.get("minPrice") || "";
  const urlMax = params.get("maxPrice") || "";

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minPrice, setMinPrice] = useState(urlMin);
  const [maxPrice, setMaxPrice] = useState(urlMax);
  const debouncedMin = useDebounce(minPrice, 500);
  const debouncedMax = useDebounce(maxPrice, 500);

  const update = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries({ page: "", ...changes }).forEach(([key, value]) => {
      if (value === "" || value === null || value === false || value === undefined) next.delete(key);
      else next.set(key, String(value));
    });
    setParams(next, { replace: true });
  };

  // Push the debounced price range into the URL
  useEffect(() => {
    if (debouncedMin === urlMin && debouncedMax === urlMax) return;
    const next = new URLSearchParams(params);
    debouncedMin ? next.set("minPrice", debouncedMin) : next.delete("minPrice");
    debouncedMax ? next.set("maxPrice", debouncedMax) : next.delete("maxPrice");
    next.delete("page");
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedMin, debouncedMax]);

  const categories = useAsync(fetchCategories, []);
  const { data, loading, error, reload } = useAsync(
    () => fetchProducts({ q, category, sort, page, limit: 12, inStock, minPrice: urlMin, maxPrice: urlMax }),
    [q, category, sort, page, inStock, urlMin, urlMax]
  );

  const hasFilters = q || category || inStock || urlMin || urlMax;
  const clearAll = () => {
    setMinPrice("");
    setMaxPrice("");
    setParams({}, { replace: true });
  };

  const products = data?.products || [];

  return (
    <div className="page">
      <header className="page-header">
        <div>
          <p className="eyebrow">Shop</p>
          <h1>{category || (q ? `Results for “${q}”` : "All products")}</h1>
          <p className="page-subtitle">{data ? `${data.pagination.total} product${data.pagination.total === 1 ? "" : "s"}` : "Loading…"}</p>
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-outline btn-sm filter-toggle" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((o) => !o)}>
            <FilterIcon size={16} /> Filters
          </button>
          <label className="select-wrap">
            <span className="sr-only">Sort products</span>
            <select value={sort} onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}>
              {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
      </header>

      <div className="listing-layout">
        <aside className={`filters ${filtersOpen ? "open" : ""}`} aria-label="Product filters">
          <div className="filter-block">
            <label htmlFor="listing-search">Search</label>
            <div className="input-icon">
              <SearchIcon size={16} />
              <input id="listing-search" type="search" placeholder="Search products" value={q} onChange={(e) => update({ q: e.target.value })} />
            </div>
          </div>

          <div className="filter-block">
            <h2>Category</h2>
            <div className="chip-list">
              <button type="button" className={`chip ${!category ? "active" : ""}`} onClick={() => update({ category: "" })}>All</button>
              {(categories.data?.categories || []).map((c) => (
                <button key={c.name} type="button" className={`chip ${category === c.name ? "active" : ""}`} onClick={() => update({ category: c.name })}>
                  {c.name} <small>{c.count}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="filter-block">
            <h2>Price (₹)</h2>
            <div className="range-inputs">
              <input type="number" min="0" inputMode="numeric" placeholder="Min" aria-label="Minimum price" value={minPrice} onChange={(e) => setMinPrice(e.target.value)} />
              <span>–</span>
              <input type="number" min="0" inputMode="numeric" placeholder="Max" aria-label="Maximum price" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
            </div>
          </div>

          <label className="check-row">
            <input type="checkbox" checked={inStock} onChange={(e) => update({ inStock: e.target.checked })} /> In stock only
          </label>

          {hasFilters && <button type="button" className="btn btn-ghost btn-sm" onClick={clearAll}>Clear all filters</button>}
        </aside>

        <div className="listing-results">
          {error ? (
            <ErrorState error={error} onRetry={reload} />
          ) : loading && !data ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              icon="🔍"
              title="No products found"
              message="Try a different search or remove some filters."
              action={hasFilters && <button type="button" className="btn btn-primary" onClick={clearAll}>Clear filters</button>}
            />
          ) : (
            <div className={loading ? "is-refreshing" : ""}>
              <ProductList products={products} />
              <Pagination page={data.pagination.page} totalPages={data.pagination.totalPages} onChange={(p) => { update({ page: p }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
