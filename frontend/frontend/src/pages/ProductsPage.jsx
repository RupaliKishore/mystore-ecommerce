import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { HeartIcon } from "../components/Icons";
import ProductCard, { SkeletonCard } from "../components/ProductCard";
import { useAuth } from "../auth/auth-context";
import { useProducts } from "../hooks/useProducts";
import { useCart } from "../state/cart-context";
import { useToast } from "../state/toast-context";
import { useWishlist } from "../state/wishlist-context";

const SORTS = {
  featured: { label: "Newest first", fn: (a, b) => b.id - a.id },
  low: { label: "Price: low to high", fn: (a, b) => a.price - b.price },
  high: { label: "Price: high to low", fn: (a, b) => b.price - a.price },
  name: { label: "Name A to Z", fn: (a, b) => a.name.localeCompare(b.name) },
};

const PAGE_SIZE = 24;

export default function ProductsPage() {
  const { user } = useAuth();
  const { products, loading, error, reload } = useProducts();
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();

  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const category = params.get("category") || "All";
  const [sort, setSort] = useState("featured");
  const [likedOnly, setLikedOnly] = useState(false);
  const [addingId, setAddingId] = useState(null);

  // "Show more" paging: the count resets whenever the search, category, liked filter or sort changes
  const filterKey = `${q}|${category}|${likedOnly}|${sort}`;
  const [paging, setPaging] = useState({ key: filterKey, limit: PAGE_SIZE });
  const limit = paging.key === filterKey ? paging.limit : PAGE_SIZE;

  const categories = useMemo(() => {
    const counts = new Map();
    products.forEach((p) => counts.set(p.category || "General", (counts.get(p.category || "General") || 0) + 1));
    return [["All", products.length], ...counts.entries()];
  }, [products]);

  const visible = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products
      .filter((p) => category === "All" || (p.category || "General") === category)
      .filter((p) => !term || p.name.toLowerCase().includes(term) || (p.description || "").toLowerCase().includes(term))
      .filter((p) => !likedOnly || wishlist.has(p.id))
      .sort(SORTS[sort].fn);
  }, [products, q, category, likedOnly, sort, wishlist]);

  const setCategory = (c) => {
    const next = new URLSearchParams(params);
    if (c === "All") next.delete("category");
    else next.set("category", c);
    setParams(next);
  };

  const clearFilters = () => {
    setParams({});
    setLikedOnly(false);
  };

  const add = async (product) => {
    setAddingId(product.id);
    try {
      await addItem(product.id, 1);
      toast.show(`${product.name} added to cart`);
    } catch (err) {
      toast.show(err.message, "error");
    } finally {
      setAddingId(null);
    }
  };

  const firstName = user.fullName.split(" ")[0];
  const filtered = q || category !== "All" || likedOnly;

  return (
    <>
      <section className="hero">
        <div className="container">
          <h1>Welcome back, {firstName}. Pick up something good today.</h1>
          <p>
            {loading ? "Loading the catalogue..." : `${products.length} products across ${Math.max(categories.length - 1, 0)} categories, ready to ship.`}
          </p>
        </div>
      </section>

      <div className="container">
        <div className="tiles" role="tablist" aria-label="Categories">
          {categories.map(([name, count]) => (
            <button
              key={name}
              role="tab"
              aria-selected={name === category}
              className={`tile ${name === category ? "is-active" : ""}`}
              onClick={() => setCategory(name)}
            >
              <span className="tile__name">{name === "All" ? "Everything" : name}</span>
              <span className="tile__count">{count} {count === 1 ? "item" : "items"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="toolbar">
        <div className="container toolbar__inner">
          <p className="toolbar__count" aria-live="polite">
            {q ? `Results for "${q}": ` : ""}{visible.length} {visible.length === 1 ? "product" : "products"}
          </p>
          <div className="toolbar__controls">
            <button
              type="button"
              className={`chip ${likedOnly ? "is-on" : ""}`}
              aria-pressed={likedOnly}
              onClick={() => setLikedOnly((v) => !v)}
            >
              <HeartIcon width={16} height={16} /> Liked only
            </button>
            <label className="select">
              <span className="sr-only">Sort products</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([key, s]) => (
                  <option key={key} value={key}>{s.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>

      <div className="container">
        {error && (
          <div className="state">
            <h2>We couldn't load the products</h2>
            <p className="muted">{error}</p>
            <button className="btn btn--primary" onClick={reload}>Try again</button>
          </div>
        )}

        {!error && (
          <div className="grid">
            {loading
              ? Array.from({ length: 8 }, (_, i) => <SkeletonCard key={i} />)
              : visible.slice(0, limit).map((p, i) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    index={i}
                    liked={wishlist.has(p.id)}
                    onLike={wishlist.toggle}
                    onAdd={add}
                    adding={addingId === p.id}
                  />
                ))}
          </div>
        )}

        {!loading && !error && visible.length > limit && (
          <div className="more">
            <p className="muted">Showing {limit} of {visible.length} products</p>
            <button
              className="btn btn--ghost"
              onClick={() => setPaging({ key: filterKey, limit: limit + PAGE_SIZE })}
            >
              Show {Math.min(PAGE_SIZE, visible.length - limit)} more
            </button>
          </div>
        )}

        {!loading && !error && visible.length === 0 && (
          <div className="state">
            <h2>{filtered ? "No products match these filters" : "No products yet"}</h2>
            <p className="muted">
              {filtered ? "Try a different search or category." : "Add the first product from the Add product page."}
            </p>
            {filtered && <button className="btn btn--ghost" onClick={clearFilters}>Clear filters</button>}
          </div>
        )}
      </div>
    </>
  );
}
