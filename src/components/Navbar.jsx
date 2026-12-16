import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { useShop } from "../context/shop";
import { fetchNotifications } from "../services/api";
import { BellIcon, CartIcon, CloseIcon, HeartIcon, LogoutIcon, MenuIcon, SearchIcon, UserIcon } from "./ui/Icons";

const NAV_LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/products", label: "Shop" },
  { to: "/marketplace", label: "Resale" },
  { to: "/assistant", label: "AI Assistant" },
  { to: "/about", label: "About" },
];

export default function Navbar() {
  const { user, logout, isAdmin } = useAuth();
  const { cart, wishlist, setCartOpen } = useShop();
  const navigate = useNavigate();
  const location = useLocation();

  const [term, setTerm] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const userMenuRef = useRef(null);
  const userId = user?.id;

  // Close menus whenever the page changes
  useEffect(() => {
    Promise.resolve().then(() => {
      setMenuOpen(false);
      setUserMenuOpen(false);
    });
  }, [location.pathname]);

  // Unread notification badge (refreshed every minute while signed in)
  useEffect(() => {
    if (!userId) {
      Promise.resolve().then(() => setUnread(0));
      return undefined;
    }
    let cancelled = false;
    const load = () =>
      fetchNotifications({ limit: 1 })
        .then((data) => !cancelled && setUnread(data.unreadCount || 0))
        .catch(() => {});
    load();
    const timer = window.setInterval(load, 60000);
    window.addEventListener("evolvo:notifications-changed", load);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      window.removeEventListener("evolvo:notifications-changed", load);
    };
  }, [userId, location.pathname]);

  // Click outside / Escape closes the account dropdown
  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const onClick = (event) => !userMenuRef.current?.contains(event.target) && setUserMenuOpen(false);
    const onKey = (event) => event.key === "Escape" && setUserMenuOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  const submitSearch = (event) => {
    event.preventDefault();
    const query = term.trim();
    navigate(query ? `/products?q=${encodeURIComponent(query)}` : "/products");
    setMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
    navigate("/");
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" aria-label="EVOLVO home">
          EVOLVO<span>.</span>
        </Link>

        <nav className={`nav-links ${menuOpen ? "open" : ""}`} aria-label="Main">
          {NAV_LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={({ isActive }) => (isActive ? "active" : "")}>
              {link.label}
            </NavLink>
          ))}
          <form className="search-form mobile-only" onSubmit={submitSearch} role="search">
            <SearchIcon size={18} />
            <input
              type="search"
              aria-label="Search products"
              placeholder="Search products"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </form>
        </nav>

        <form className="search-form desktop-only" onSubmit={submitSearch} role="search">
          <SearchIcon size={18} />
          <input
            type="search"
            aria-label="Search products"
            placeholder="Search products…"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
          />
        </form>

        <div className="nav-actions">
          <Link to="/wishlist" className="icon-btn" aria-label={`Wishlist, ${wishlist.length} items`}>
            <HeartIcon />
            {wishlist.length > 0 && <span className="count-badge">{wishlist.length}</span>}
          </Link>

          <button type="button" className="icon-btn" aria-label={`Open cart, ${cart.totalItems} items`} onClick={() => setCartOpen(true)}>
            <CartIcon />
            {cart.totalItems > 0 && <span className="count-badge">{cart.totalItems}</span>}
          </button>

          {user && (
            <Link to="/notifications" className="icon-btn" aria-label={`Notifications, ${unread} unread`}>
              <BellIcon />
              {unread > 0 && <span className="count-badge alert">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          )}

          {user ? (
            <div className="user-menu" ref={userMenuRef}>
              <button
                type="button"
                className="avatar-btn"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                aria-label="Account menu"
                onClick={() => setUserMenuOpen((open) => !open)}
              >
                {user.name?.[0]?.toUpperCase() || <UserIcon />}
              </button>
              {userMenuOpen && (
                <div className="dropdown" role="menu">
                  <div className="dropdown-head">
                    <strong>{user.name}</strong>
                    <small>{user.email}</small>
                  </div>
                  <Link role="menuitem" to="/account">My account</Link>
                  <Link role="menuitem" to="/orders">My orders</Link>
                  <Link role="menuitem" to="/my-resale">My resale</Link>
                  <Link role="menuitem" to="/settings">Settings</Link>
                  {isAdmin && <Link role="menuitem" to="/admin">Admin panel</Link>}
                  <button role="menuitem" type="button" onClick={handleLogout}>
                    <LogoutIcon size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm desktop-only">Log in</Link>
              <Link to="/signup" className="btn btn-primary btn-sm">Sign up</Link>
            </>
          )}

          <button
            type="button"
            className="icon-btn menu-toggle"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>
    </header>
  );
}
