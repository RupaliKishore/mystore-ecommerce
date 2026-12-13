import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { useCart } from "../state/cart-context";
import { useWishlist } from "../state/wishlist-context";
import { BagIcon, CartIcon, HeartIcon, SearchIcon } from "./Icons";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const wishlist = useWishlist();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const search = (e) => {
    e.preventDefault();
    const q = query.trim();
    navigate(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const linkClass = ({ isActive }) => `nav__link ${isActive ? "active" : ""}`;

  return (
    <header className={`nav ${scrolled ? "nav--scrolled" : ""}`}>
      <div className="container nav__inner">
        <Link to="/products" className="brand" aria-label="Shop home">
          <span className="brand__mark"><BagIcon width={18} height={18} /></span>
          Kartly
        </Link>

        <form className="nav__search" onSubmit={search} role="search">
          <SearchIcon width={18} height={18} />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            aria-label="Search products"
          />
        </form>

        <nav className="nav__links" aria-label="Main">
          <NavLink to="/products" className={linkClass}>Shop</NavLink>
          <NavLink to="/orders" className={linkClass}>Orders</NavLink>
          <NavLink to="/admin/products" className={linkClass}>Add product</NavLink>
        </nav>

        <div className="nav__actions">
          <Link to="/wishlist" className="icon-btn" aria-label={`Liked products (${wishlist.count})`}>
            <HeartIcon />
            {wishlist.count > 0 && <span key={wishlist.count} className="badge">{wishlist.count}</span>}
          </Link>
          <Link to="/cart" className="icon-btn" aria-label={`Cart (${cart.totalItems} items)`}>
            <CartIcon />
            {cart.totalItems > 0 && <span key={cart.totalItems} className="badge">{cart.totalItems}</span>}
          </Link>
          <span className="avatar" title={user.fullName}>{user.fullName.charAt(0).toUpperCase()}</span>
          <button type="button" className="nav__out" onClick={signOut}>Sign out</button>
        </div>
      </div>
    </header>
  );
}
