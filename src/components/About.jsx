import { Link } from "react-router-dom";
import { PageHeader } from "./ui/Misc";

export default function About() {
  return (
    <div className="page narrow">
      <PageHeader eyebrow="About EVOLVO" title="Shopping that evolves with you." />
      <div className="prose">
        <p>EVOLVO is a smarter shopping platform built around the complete life of a product — not just the moment of purchase.</p>
        <p>Discover products, buy with confidence, keep a verified record of what you own, and give products a second life through resale.</p>
      </div>
      <div className="tile-grid three">
        <div className="tile static"><h3>Discover</h3><p>Explore products that match your needs and budget.</p></div>
        <div className="tile static"><h3>Buy</h3><p>Order with cash on delivery and track every update.</p></div>
        <div className="tile static"><h3>Resell</h3><p>List items you’ve received. Our team approves each listing before it goes live.</p></div>
      </div>
      <p><Link to="/products" className="btn btn-primary">Start shopping</Link></p>
    </div>
  );
}
