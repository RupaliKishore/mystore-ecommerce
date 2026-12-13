import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, galleryOf, imageSrc, rupees } from "../api";
import { CartIcon, HeartIcon, MinusIcon, PlusIcon } from "../components/Icons";
import { Placeholder } from "../components/ProductCard";
import { useCart } from "../state/cart-context";
import { useToast } from "../state/toast-context";
import { useWishlist } from "../state/wishlist-context";

/** Big picture + thumbnails. Arrow keys and the side buttons move between pictures. */
function Gallery({ product }) {
  const pictures = galleryOf(product).map(imageSrc);
  const [index, setIndex] = useState(0);
  const [broken, setBroken] = useState({});
  const count = pictures.length;

  const go = useCallback((delta) => setIndex((i) => (i + delta + count) % count), [count]);
  const onKey = (e) => {
    if (e.key === "ArrowRight") go(1);
    if (e.key === "ArrowLeft") go(-1);
  };
  const markBroken = (src) => setBroken((b) => ({ ...b, [src]: true }));

  return (
    <div className="gallery" tabIndex={0} onKeyDown={onKey} aria-label={`${product.name} pictures`}>
      <div className="gallery__main">
        {count > 0 && !broken[pictures[index]] ? (
          <img key={pictures[index]} src={pictures[index]} alt={`${product.name}, picture ${index + 1} of ${count}`}
            onError={() => markBroken(pictures[index])} />
        ) : (
          <Placeholder product={product} />
        )}
        {count > 1 && (
          <>
            <button type="button" className="gallery__nav gallery__nav--prev" onClick={() => go(-1)} aria-label="Previous picture">‹</button>
            <button type="button" className="gallery__nav gallery__nav--next" onClick={() => go(1)} aria-label="Next picture">›</button>
            <span className="gallery__count">{index + 1} / {count}</span>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="gallery__thumbs">
          {pictures.map((src, i) => (
            <button key={src} type="button" className={`thumb ${i === index ? "is-active" : ""}`}
              onClick={() => setIndex(i)} aria-label={`Show picture ${i + 1}`} aria-current={i === index}>
              {broken[src] ? <span>{i + 1}</span> : <img src={src} alt="" loading="lazy" onError={() => markBroken(src)} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();

  const [state, setState] = useState({ id: null, product: null, error: "" });
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api(`/api/products/${id}`)
      .then((product) => { if (!cancelled) setState({ id, product, error: "" }); })
      .catch((err) => { if (!cancelled) setState({ id, product: null, error: err.message }); });
    return () => { cancelled = true; };
  }, [id]);

  const loading = state.id !== id;
  const { product, error } = state;

  const add = async () => {
    setAdding(true);
    try {
      await addItem(product.id, quantity);
      toast.show(`${quantity} × ${product.name} added to cart`);
    } catch (err) {
      toast.show(err.message, "error");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return (
      <div className="container section">
        <div className="detail">
          <div className="skeleton detail__skeleton" />
          <div className="detail__info">
            <div className="skeleton skeleton--line" style={{ width: "60%", height: 30 }} />
            <div className="skeleton skeleton--line" style={{ width: "35%" }} />
            <div className="skeleton skeleton--line" style={{ width: "90%" }} />
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="container section">
        <div className="state">
          <h2>We couldn't find this product</h2>
          <p className="muted">{error || "It may have been removed."}</p>
          <Link to="/products" className="btn btn--primary">Back to shop</Link>
        </div>
      </div>
    );
  }

  const soldOut = product.stockQuantity <= 0;
  const maxQty = Math.max(1, Math.min(product.stockQuantity, 10));
  const liked = wishlist.has(product.id);

  return (
    <div className="container section">
      <Link to="/products" className="crumb">‹ Back to shop</Link>
      <div className="detail">
        <Gallery key={product.id} product={product} />

        <div className="detail__info">
          <Link to={`/products?category=${encodeURIComponent(product.category || "General")}`} className="detail__cat">
            {product.category || "General"}
          </Link>
          <h1>{product.name}</h1>
          <p className="detail__price">{rupees(product.price)}</p>
          <p className={`stock ${soldOut ? "stock--out" : product.stockQuantity <= 5 ? "stock--low" : ""}`}>
            {soldOut ? "Out of stock" : product.stockQuantity <= 5 ? `Only ${product.stockQuantity} left` : `${product.stockQuantity} in stock`}
          </p>
          <p className="detail__desc">{product.description || "No description yet."}</p>

          <div className="detail__buy">
            <div className="qty qty--lg">
              <button type="button" aria-label="Decrease quantity" disabled={quantity <= 1 || soldOut}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}>
                <MinusIcon width={16} height={16} />
              </button>
              <span aria-live="polite">{quantity}</span>
              <button type="button" aria-label="Increase quantity" disabled={quantity >= maxQty || soldOut}
                onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}>
                <PlusIcon width={16} height={16} />
              </button>
            </div>
            <button type="button" className="btn btn--primary detail__add" onClick={add} disabled={soldOut || adding}>
              <CartIcon /> {adding ? "Adding..." : "Add to cart"}
            </button>
            <button type="button" className={`like like--inline ${liked ? "is-liked" : ""}`}
              onClick={() => wishlist.toggle(product.id)} aria-pressed={liked}
              aria-label={liked ? "Remove from liked products" : "Like this product"}>
              <HeartIcon />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
