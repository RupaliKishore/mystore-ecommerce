import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { galleryOf, imageSrc, rupees } from "../api";
import { CartIcon, HeartIcon } from "./Icons";

const TINTS = [
  ["#0b4f4a", "#2e8b83"], ["#f29e02", "#ffcf5c"], ["#1d3557", "#457b9d"],
  ["#7b2d52", "#c45c8a"], ["#2d6a4f", "#74c69d"],
];

export function Placeholder({ product }) {
  const [a, b] = TINTS[(Number(product.id) || product.name.length) % TINTS.length];
  return (
    <div className="card__ph" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }}>
      {product.name.charAt(0).toUpperCase()}
    </div>
  );
}

/**
 * One product tile. Reveals once when it scrolls into view; hover lifts the card,
 * zooms the picture and sweeps the button. `preview` turns the actions off (used by the add-product form).
 */
export default function ProductCard({ product, liked, onLike, onAdd, adding, index = 0, preview = false }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => preview || typeof IntersectionObserver === "undefined");
  // Remember WHICH picture failed to load (not just "one failed"), so changing the cover gives it a fresh try
  const [failed, setFailed] = useState([]);
  const markFailed = (url) => setFailed((list) => (list.includes(url) ? list : [...list, url]));

  useEffect(() => {
    const el = ref.current;
    if (visible || !el) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

  const gallery = galleryOf(product);
  const src = imageSrc(gallery[0]);
  const altSrc = imageSrc(gallery[1]); // shown while the card is hovered
  const broken = !src || failed.includes(src);
  const brokenAlt = !altSrc || failed.includes(altSrc);
  const Wrap = preview ? "div" : Link;
  const wrapProps = preview ? {} : { to: `/products/${product.id}` };
  const soldOut = product.stockQuantity <= 0;
  const low = !soldOut && product.stockQuantity <= 5;

  return (
    <article
      ref={ref}
      className={`card ${visible ? "is-visible" : ""}`}
      style={{ "--d": `${(index % 4) * 70}ms` }}
    >
      <div className="card__media">
        <Wrap className="card__link" aria-label={preview ? undefined : `View ${product.name}`} {...wrapProps}>
          {!broken ? (
            <img className="card__img" src={src} alt={product.name} loading="lazy" onError={() => markFailed(src)} />
          ) : (
            <Placeholder product={product} />
          )}
          {!brokenAlt && !broken && (
            <img className="card__img card__img--alt" src={altSrc} alt="" loading="lazy" onError={() => markFailed(altSrc)} />
          )}
        </Wrap>
        <span className="card__tag">{product.category || "General"}</span>
        {soldOut && <span className="card__sold">Sold out</span>}
        {gallery.length > 1 && <span className="card__count">{gallery.length} photos</span>}
        <button
          type="button"
          className={`like ${liked ? "is-liked" : ""}`}
          onClick={() => onLike?.(product.id)}
          disabled={preview}
          aria-pressed={liked}
          aria-label={liked ? `Remove ${product.name} from liked products` : `Like ${product.name}`}
        >
          <HeartIcon />
        </button>
      </div>

      <div className="card__body">
        <h3 className="card__name">
          {preview ? product.name : <Link to={`/products/${product.id}`}>{product.name}</Link>}
        </h3>
        <p className="card__desc">{product.description || "No description yet."}</p>
        <div className="card__meta">
          <span className="price">{rupees(product.price || 0)}</span>
          <span className={`stock ${soldOut ? "stock--out" : low ? "stock--low" : ""}`}>
            {soldOut ? "Out of stock" : low ? `Only ${product.stockQuantity} left` : `${product.stockQuantity} in stock`}
          </span>
        </div>
        <button
          type="button"
          className="btn btn--primary card__add"
          onClick={() => onAdd?.(product)}
          disabled={preview || soldOut || adding}
        >
          <CartIcon /> {adding ? "Adding..." : "Add to cart"}
        </button>
      </div>
    </article>
  );
}

export function SkeletonCard() {
  return (
    <div className="card card--skeleton is-visible" aria-hidden="true">
      <div className="card__media skeleton" />
      <div className="card__body">
        <div className="skeleton skeleton--line" style={{ width: "70%" }} />
        <div className="skeleton skeleton--line" style={{ width: "95%" }} />
        <div className="skeleton skeleton--line" style={{ width: "40%" }} />
        <div className="skeleton skeleton--btn" />
      </div>
    </div>
  );
}
