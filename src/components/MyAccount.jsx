import { Link } from "react-router-dom";
import useAsync from "../hooks/useAsync";
import { useAuth } from "../context/auth";
import { useShop } from "../context/shop";
import { fetchMyListings, fetchMyOrders, fetchNotifications } from "../services/api";
import { PageHeader } from "./ui/Misc";
import { BellIcon, HeartIcon, PackageIcon, RecycleIcon, UserIcon } from "./ui/Icons";

export default function MyAccount() {
  const { user, isAdmin } = useAuth();
  const { wishlist } = useShop();
  const stats = useAsync(
    () => Promise.all([fetchMyOrders(), fetchMyListings(), fetchNotifications({ limit: 1 })]),
    []
  );
  const [orders, listings, notes] = stats.data || [];

  const tiles = [
    { to: "/orders", icon: <PackageIcon size={26} />, label: "My orders", value: orders?.count },
    { to: "/wishlist", icon: <HeartIcon size={26} />, label: "Wishlist", value: wishlist.length },
    { to: "/my-resale", icon: <RecycleIcon size={26} />, label: "My resale listings", value: listings?.count },
    { to: "/notifications", icon: <BellIcon size={26} />, label: "Unread notifications", value: notes?.unreadCount },
    { to: "/settings", icon: <UserIcon size={26} />, label: "Profile & password", value: null },
  ];

  return (
    <div className="page">
      <PageHeader eyebrow="Your account" title={`Hello, ${user.name.split(" ")[0]}`} subtitle={user.email} />
      <div className="tile-grid">
        {tiles.map((tile) => (
          <Link key={tile.to} to={tile.to} className="tile">
            <span className="tile-icon">{tile.icon}</span>
            <strong>{tile.value ?? (tile.value === null ? "→" : "…")}</strong>
            <span>{tile.label}</span>
          </Link>
        ))}
        {isAdmin && (
          <Link to="/admin" className="tile tile-accent">
            <span className="tile-icon"><PackageIcon size={26} /></span>
            <strong>Admin</strong>
            <span>Manage the store</span>
          </Link>
        )}
      </div>
    </div>
  );
}
