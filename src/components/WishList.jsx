import { Link } from "react-router-dom";
import { useShop } from "../context/shop";
import ProductList from "./ProductList";
import { EmptyState } from "./ui/States";
import { PageHeader } from "./ui/Misc";

export default function Wishlist() {
  const { wishlist } = useShop();

  return (
    <div className="page">
      <PageHeader eyebrow="Your collection" title="My wishlist" subtitle="Products you’ve saved for later." />
      {wishlist.length === 0 ? (
        <EmptyState icon="♡" title="Your wishlist is empty" message="Tap the heart on any product to save it here." action={<Link to="/products" className="btn btn-primary">Explore products</Link>} />
      ) : (
        <ProductList products={wishlist} />
      )}
    </div>
  );
}
