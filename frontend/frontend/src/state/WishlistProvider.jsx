import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "../auth/auth-context";
import { WishlistContext } from "./wishlist-context";

/** Liked products are remembered per user in this browser (localStorage). */
export default function WishlistProvider({ children }) {
  const { user } = useAuth();
  const key = `ecom_wishlist_${user.id}`;

  const [ids, setIds] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      /* storage unavailable: likes last for this session only */
    }
  }, [ids, key]);

  const toggle = useCallback((id) => {
    setIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const value = useMemo(
    () => ({ ids, count: ids.length, has: (id) => ids.includes(id), toggle }),
    [ids, toggle]
  );
  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>;
}
