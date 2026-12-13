import { useCallback, useEffect, useState } from "react";
import { api } from "../api";

export function useProducts() {
  const [state, setState] = useState({ products: [], loading: true, error: "" });

  const load = useCallback(async () => {
    try {
      const products = await api("/api/products");
      setState({ products, loading: false, error: "" });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
