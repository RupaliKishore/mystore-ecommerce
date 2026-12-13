import { Link } from "react-router-dom";
import ProductCard, { SkeletonCard } from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";
import { useCart } from "../state/cart-context";
import { useToast } from "../state/toast-context";
import { useWishlist } from "../state/wishlist-context";
import { useState } from "react";

export default function WishlistPage() {
  const { products, loading, error } = useProducts();
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const toast = useToast();
  const [addingId, setAddingId] = useState(null);

  const liked = products.filter((p) => wishlist.has(p.id));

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

  return (
    <div className="container section">
      <h1 className="page-title">Liked products</h1>
      {error && <p className="msg msg--err">{error}</p>}
      <div className="grid">
        {loading
          ? Array.from({ length: 4 }, (_, i) => <SkeletonCard key={i} />)
          : liked.map((p, i) => (
              <ProductCard key={p.id} product={p} index={i} liked onLike={wishlist.toggle}
                onAdd={add} adding={addingId === p.id} />
            ))}
      </div>
      {!loading && !error && liked.length === 0 && (
        <div className="state">
          <h2>Nothing liked yet</h2>
          <p className="muted">Tap the heart on any product to save it here.</p>
          <Link to="/products" className="btn btn--primary">Browse products</Link>
        </div>
      )}
    </div>
  );
}
