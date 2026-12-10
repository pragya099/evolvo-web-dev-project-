
function Navbar({
  searchOpen,
  setSearchOpen,
  searchTerm,
  setSearchTerm,
  cartCount,
  setCartOpen,
  onNavigate,
}) {
  return (
    <header className="navbar">
      <a
        href="#home"
        className="brand"
        onClick={(e) => onNavigate(e, '#home')}
      >
        EVOLVO<span>.</span>
      </a>

      <nav className="nav-links">
        <a
          href="#home"
          onClick={(e) => onNavigate(e, '#home')}
        >
          Home
        </a>

        <a
          href="#categories"
          onClick={(e) => onNavigate(e, '#categories')}
        >
          Categories
        </a>

        <a
          href="#products"
          onClick={(e) => onNavigate(e, '#products')}
        >
          Products
        </a>

        <a
          href="#marketplace"
          onClick={(e) => onNavigate(e, 'marketplace')}
        >
          Resale
        </a>

        <a
          href="#about"
          onClick={(e) => onNavigate(e, '#about')}
        >
          About
        </a>
      </nav>

      <div className="nav-actions">
        <button
          className="icon-btn"
          aria-label="Search"
          onClick={() => setSearchOpen((open) => !open)}
        >
          🔍
        </button>

        {searchOpen && (
          <input
            className="search-input"
            type="search"
            placeholder="Search products..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        )}

        <button
          className="icon-btn"
          aria-label="Wishlist"
          onClick={(e) => onNavigate(e, 'wishlist')}
        >
          ❤️
        </button>

        <button
          className="icon-btn"
          aria-label="Account"
          onClick={(e) => onNavigate(e, 'account')}
        >
          👤
        </button>

        <button
          className="icon-btn cart-icon-btn"
          aria-label="Shopping cart"
          onClick={() => setCartOpen(true)}
        >
          🛒

          {cartCount > 0 && (
            <span className="cart-count">
              {cartCount}
            </span>
          )}
        </button>

        <button
          className="login-btn"
          onClick={(e) => onNavigate(e, 'login')}
        >
          Login
        </button>
      </div>
    </header>
  )
}

export default Navbar
