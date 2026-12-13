import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, rupees } from "../api";
import { useAuth } from "../auth/auth-context";
import { useToast } from "../state/toast-context";

const STATUS_LABEL = {
  PENDING: "Pending", CONFIRMED: "Confirmed", SHIPPED: "Shipped",
  DELIVERED: "Delivered", CANCELLED: "Cancelled", PAYMENT_FAILED: "Payment failed",
};

export default function OrdersPage() {
  const { user } = useAuth();
  const toast = useToast();
  const placed = useLocation().state?.placed;

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  const load = useCallback(
    () =>
      api(`/api/orders/user/${user.id}`)
        .then((list) => { setOrders(list); setError(""); })
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false)),
    [user.id]
  );

  useEffect(() => {
    load();
  }, [load]);

  const cancel = async (id) => {
    setCancellingId(id);
    try {
      await api(`/api/orders/${id}/cancel`, { method: "POST" });
      toast.show(`Order #${id} cancelled`);
      await load();
    } catch (err) {
      toast.show(err.message, "error");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="container section">
      <h1 className="page-title">Your orders</h1>
      {placed && <p className="msg msg--ok">Thanks! Order #{placed} is confirmed.</p>}
      {loading && <p className="muted">Loading your orders...</p>}
      {error && <p className="msg msg--err">{error}</p>}

      {!loading && !error && orders.length === 0 && (
        <div className="state">
          <h2>No orders yet</h2>
          <p className="muted">Your orders will appear here after checkout.</p>
          <Link to="/products" className="btn btn--primary">Start shopping</Link>
        </div>
      )}

      <ul className="orders">
        {orders.map((o) => (
          <li key={o.id} className="order">
            <div className="order__head">
              <div>
                <h3>Order #{o.id}</h3>
                <p className="muted">{new Date(o.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
              <span className={`pill pill--${o.status.toLowerCase()}`}>{STATUS_LABEL[o.status] || o.status}</span>
            </div>
            <ul className="order__items">
              {o.items.map((i) => (
                <li key={i.productId}><span>{i.productName} × {i.quantity}</span><span>{rupees(i.lineTotal)}</span></li>
              ))}
            </ul>
            <div className="order__foot">
              <span className="muted">Pay with {o.paymentMethod.replace("_", " ").toLowerCase()} · {o.shippingAddress}</span>
              <strong className="price">{rupees(o.totalAmount)}</strong>
              {(o.status === "PENDING" || o.status === "CONFIRMED") && (
                <button className="btn btn--ghost btn--sm" disabled={cancellingId === o.id} onClick={() => cancel(o.id)}>
                  {cancellingId === o.id ? "Cancelling..." : "Cancel order"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
