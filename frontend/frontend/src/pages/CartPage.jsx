import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, galleryOf, imageSrc, rupees } from "../api";
import { useAuth } from "../auth/auth-context";
import { MinusIcon, PlusIcon, TrashIcon } from "../components/Icons";
import { Placeholder } from "../components/ProductCard";
import { useProducts } from "../hooks/useProducts";
import { useCart } from "../state/cart-context";
import { useToast } from "../state/toast-context";

const METHODS = [
  ["UPI", "UPI"],
  ["CARD", "Card"],
  ["NET_BANKING", "Net banking"],
  ["COD", "Cash on delivery"],
];

export default function CartPage() {
  const { user } = useAuth();
  const { cart, loaded, refresh, setQuantity, removeItem } = useCart();
  const { products } = useProducts();
  const toast = useToast();
  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [method, setMethod] = useState("UPI");
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const byId = new Map(products.map((p) => [p.id, p]));

  const change = async (fn, productId) => {
    setBusyId(productId);
    try {
      await fn();
    } catch (err) {
      toast.show(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    setError("");
    setPlacing(true);
    try {
      const order = await api("/api/orders/checkout", {
        method: "POST",
        body: JSON.stringify({ userId: user.id, shippingAddress: address, paymentMethod: method }),
      });
      await refresh();
      toast.show(`Order #${order.id} placed`);
      navigate("/orders", { replace: true, state: { placed: order.id } });
    } catch (err) {
      setError(err.message);
      refresh();
    } finally {
      setPlacing(false);
    }
  };

  if (loaded && cart.items.length === 0) {
    return (
      <div className="container section">
        <div className="state">
          <h2>Your cart is empty</h2>
          <p className="muted">Add something you like and it will show up here.</p>
          <Link to="/products" className="btn btn--primary">Browse products</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container section">
      <h1 className="page-title">Your cart</h1>
      <div className="cart">
        <ul className="cart__list">
          {cart.items.map((item) => {
            const product = byId.get(item.productId);
            const src = imageSrc(product ? galleryOf(product)[0] : null);
            return (
              <li key={item.productId} className="line">
                <div className="line__img">
                  {src ? <img src={src} alt="" /> : <Placeholder product={{ id: item.productId, name: item.productName }} />}
                </div>
                <div className="line__info">
                  <h3>{item.productName}</h3>
                  <p className="muted">{rupees(item.unitPrice)} each</p>
                  <div className="qty">
                    <button type="button" aria-label="Decrease quantity"
                      disabled={item.quantity <= 1 || busyId === item.productId}
                      onClick={() => change(() => setQuantity(item.productId, item.quantity - 1), item.productId)}>
                      <MinusIcon width={16} height={16} />
                    </button>
                    <span aria-live="polite">{item.quantity}</span>
                    <button type="button" aria-label="Increase quantity"
                      disabled={busyId === item.productId}
                      onClick={() => change(() => setQuantity(item.productId, item.quantity + 1), item.productId)}>
                      <PlusIcon width={16} height={16} />
                    </button>
                  </div>
                </div>
                <div className="line__end">
                  <strong className="price">{rupees(item.lineTotal)}</strong>
                  <button type="button" className="link-btn" disabled={busyId === item.productId}
                    onClick={() => change(() => removeItem(item.productId), item.productId)}>
                    <TrashIcon width={16} height={16} /> Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        <form className="summary" onSubmit={placeOrder}>
          <h2>Order summary</h2>
          <dl className="summary__rows">
            <div><dt>Items</dt><dd>{cart.totalItems}</dd></div>
            <div><dt>Delivery</dt><dd>Free</dd></div>
            <div className="summary__total"><dt>Total</dt><dd>{rupees(cart.totalAmount)}</dd></div>
          </dl>

          <label className="field">Delivery address
            <textarea required rows={3} maxLength={500} value={address}
              onChange={(e) => setAddress(e.target.value)} placeholder="House no, street, city, PIN code" />
          </label>

          <fieldset className="methods">
            <legend>Pay with</legend>
            {METHODS.map(([value, label]) => (
              <label key={value} className={`method ${method === value ? "is-on" : ""}`}>
                <input type="radio" name="method" value={value} checked={method === value}
                  onChange={() => setMethod(value)} />
                {label}
              </label>
            ))}
          </fieldset>

          <button type="submit" className="btn btn--primary btn--block" disabled={placing || cart.items.length === 0}>
            {placing ? "Placing order..." : `Place order · ${rupees(cart.totalAmount)}`}
          </button>
          {error && <p className="msg msg--err">{error}</p>}
        </form>
      </div>
    </div>
  );
}
