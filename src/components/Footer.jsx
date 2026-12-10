

function Footer({ onNavigate }) {
  return (
    <footer className="footer">
      <div className="footer-container">

        <div className="footer-brand">
          <h2>EVOLVO<span>.</span></h2>
          <p>
            Shop smarter. Live better. Give every product
            a longer life.
          </p>
        </div>

        <div className="footer-links">
          <h3>Explore</h3>

          <a href="#home" onClick={(e) => onNavigate(e, '#home')}>
            Home
          </a>

          <a href="#products" onClick={(e) => onNavigate(e, 'products')}>
            Products
          </a>

          <a href="#about" onClick={(e) => onNavigate(e, 'about')}>
            About Us
          </a>

          <a href="#ai" onClick={(e) => onNavigate(e, 'ai')}>
            AI Assistant
          </a>

          <a href="#marketplace" onClick={(e) => onNavigate(e, 'marketplace')}>
            Resale Marketplace
          </a>
        </div>

        <div className="footer-links">
          <h3>Your Account</h3>

          <a href="#login" onClick={(e) => onNavigate(e, 'login')}>
            Login
          </a>

          <a href="#signup" onClick={(e) => onNavigate(e, 'signup')}>
            Create Account
          </a>

          <a href="#orders" onClick={(e) => onNavigate(e, 'orders')}>
            My Orders
          </a>

          <a href="#resale" onClick={(e) => onNavigate(e, 'resale')}>
            My Resale
          </a>
        </div>

        <div className="footer-links">
          <h3>Our Mission</h3>
          <p>Discover</p>
          <p>Buy</p>
          <p>Maintain</p>
          <p>Resell & Reuse</p>
        </div>

      </div>

      <div className="footer-bottom">
        <p>
          © {new Date().getFullYear()} EVOLVO. All rights reserved.
        </p>

        <p>Designed for a circular future 🌱</p>
      </div>
    </footer>
  )
}

export default Footer
