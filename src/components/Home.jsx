import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { fetchProducts, fetchResaleListings } from "../services/api";
import CategorySection from "./CategorySection";
import ProductList from "./ProductList";
import ProductImage from "./ui/ProductImage";
import { ProductGridSkeleton } from "./ui/States";
import { ArrowRightIcon, PackageIcon, RecycleIcon, ShieldIcon, SparkIcon, TruckIcon } from "./ui/Icons";
import { CONDITION_LABELS, formatPrice } from "../utils/format";

const LIFECYCLE = [
  ["Discover", "Find products that fit your needs, with honest details."],
  ["Buy", "Checkout with cash on delivery and track every step."],
  ["Own", "Your delivered orders become your verified ownership record."],
  ["Resell", "List what you no longer need — only items you truly own."],
  ["Renew", "Someone else gets a great product; fewer things go to waste."],
];

export default function Home() {
  const featured = useAsync(() => fetchProducts({ sort: "newest", limit: 8 }), []);
  const resale = useAsync(() => fetchResaleListings({ limit: 4 }), []);
  const hero = featured.data?.products?.slice(0, 3) || [];
  const listings = resale.data?.listings || [];

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Smarter shopping, longer product life</p>
          <h1>Shopping that <span>evolves</span> with you.</h1>
          <p className="hero-lead">
            Buy what you need, keep a record of what you own, and give products a second life through a verified resale marketplace.
          </p>
          <div className="hero-actions">
            <Link to="/products" className="btn btn-primary btn-lg">Shop now <ArrowRightIcon size={18} /></Link>
            <Link to="/marketplace" className="btn btn-outline btn-lg">Browse resale</Link>
          </div>
          <ul className="trust-row">
            <li><TruckIcon size={18} /> Cash on delivery</li>
            <li><ShieldIcon size={18} /> Verified ownership</li>
            <li><RecycleIcon size={18} /> Second-life resale</li>
          </ul>
        </div>

        <div className="hero-visual" aria-hidden={hero.length === 0}>
          {hero.map((product, index) => (
            <Link key={product._id} to={`/products/${product._id}`} className={`hero-card hero-card-${index + 1}`}>
              <ProductImage src={product.image} emoji={product.emoji} alt={product.name} loading="eager" />
              <div>
                <strong>{product.name}</strong>
                <span>{formatPrice(product.price)}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <CategorySection />

      <section className="section">
        <div className="section-heading row-between">
          <div>
            <p className="eyebrow">New arrivals</p>
            <h2>Fresh in the store</h2>
          </div>
          <Link to="/products" className="link-arrow">View all <ArrowRightIcon size={16} /></Link>
        </div>
        {featured.loading && !featured.data ? (
          <ProductGridSkeleton count={4} />
        ) : featured.error ? (
          <p className="muted">Products could not be loaded right now. Please refresh in a moment.</p>
        ) : (
          <ProductList products={featured.data.products} />
        )}
      </section>

      <section className="section lifecycle">
        <div className="section-heading center">
          <p className="eyebrow">The EVOLVO lifecycle</p>
          <h2>One platform for the whole life of a product</h2>
        </div>
        <ol className="lifecycle-steps">
          {LIFECYCLE.map(([title, text], index) => (
            <li key={title}>
              <span className="step-no">{index + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      {listings.length > 0 && (
        <section className="section">
          <div className="section-heading row-between">
            <div>
              <p className="eyebrow">Pre-loved &amp; verified</p>
              <h2>Latest from the resale marketplace</h2>
            </div>
            <Link to="/marketplace" className="link-arrow">See all <ArrowRightIcon size={16} /></Link>
          </div>
          <div className="product-grid">
            {listings.map((listing) => (
              <Link key={listing._id} to={`/marketplace?open=${listing._id}`} className="product-card resale-mini">
                <div className="product-media"><ProductImage src={listing.images?.[0]} emoji="♻️" alt={listing.title} /></div>
                <div className="product-info">
                  <p className="product-category">{CONDITION_LABELS[listing.condition]}</p>
                  <h3>{listing.title}</h3>
                  <div className="product-bottom">
                    <strong className="price">{formatPrice(listing.askingPrice)}</strong>
                    <small className="muted">was {formatPrice(listing.originalPrice)}</small>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="cta-band">
        <div>
          <PackageIcon size={28} />
          <h2>Not sure what to buy?</h2>
          <p>Tell the assistant your budget and what you need — it searches the real catalogue for you.</p>
        </div>
        <Link to="/assistant" className="btn btn-light btn-lg"><SparkIcon size={18} /> Ask the assistant</Link>
      </section>
    </>
  );
}
