import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../api";
import { useAuth } from "../auth/auth-context";
import { CartContext } from "./cart-context";

const EMPTY = { items: [], totalItems: 0, totalAmount: 0 };

export default function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const base = `/api/carts/${user.id}`;

  const refresh = useCallback(async () => {
    try {
      setCart(await api(base));
    } catch {
      /* the cart page shows its own error when the cart service is down */
    } finally {
      setLoaded(true);
    }
  }, [base]);

  useEffect(() => {
    let cancelled = false;
    api(base)
      .then((c) => { if (!cancelled) setCart(c); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoaded(true); });
    return () => { cancelled = true; };
  }, [base]);

  // Each action returns a promise that rejects with a readable Error, so callers can show a toast.
  const addItem = useCallback(async (productId, quantity = 1) => {
    const c = await api(`${base}/items`, { method: "POST", body: JSON.stringify({ productId, quantity }) });
    setCart(c);
  }, [base]);

  const setQuantity = useCallback(async (productId, quantity) => {
    setCart(await api(`${base}/items/${productId}`, { method: "PUT", body: JSON.stringify({ quantity }) }));
  }, [base]);

  const removeItem = useCallback(async (productId) => {
    setCart(await api(`${base}/items/${productId}`, { method: "DELETE" }));
  }, [base]);

  const value = useMemo(
    () => ({ cart, loaded, refresh, addItem, setQuantity, removeItem }),
    [cart, loaded, refresh, addItem, setQuantity, removeItem]
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
