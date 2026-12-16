import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <h2>EVOLVO<span>.</span></h2>
          <p>Shop smarter. Live better. Give every product a longer life.</p>
        </div>

        <nav className="footer-col" aria-label="Explore">
          <h3>Explore</h3>
          <Link to="/products">Shop all products</Link>
          <Link to="/marketplace">Resale marketplace</Link>
          <Link to="/assistant">AI assistant</Link>
          <Link to="/about">About EVOLVO</Link>
        </nav>

        <nav className="footer-col" aria-label="Your account">
          <h3>Your account</h3>
          <Link to="/account">My account</Link>
          <Link to="/orders">My orders</Link>
          <Link to="/my-resale">Sell a product</Link>
          <Link to="/wishlist">Wishlist</Link>
        </nav>

        <div className="footer-col">
          <h3>Our promise</h3>
          <p>Honest product information, secure accounts and a second life for the things you no longer need.</p>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} EVOLVO. All rights reserved.</div>
    </footer>
  );
}
