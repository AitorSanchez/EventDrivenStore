// src/features/catalog/hooks/useProducts.ts
// ─────────────────────────────────────────────────────────────────────────────
// Custom hook encapsulating all catalog data-fetching and stock state updates.
// Components that consume this hook receive clean, typed state — they never
// interact with fetch, HTTP, or the API layer directly.
// ─────────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useRef, useState } from 'react';
import { productApi } from '../api/productApi';
import { Product } from '../domain/types';

export const useProducts = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const load = useCallback(async (): Promise<void> => {
    try {
      const data = await productApi.fetchAll();
      if (mountedRef.current) {
        setProducts(data);
        setError(null);
      }
    } catch (e: unknown) {
      if (mountedRef.current) {
        setError(e instanceof Error ? e.message : 'Failed to load products');
      }
    } finally {
      if (mountedRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void load();

    return () => {
      mountedRef.current = false;
    };
  }, [load]);

  const decrementStock = useCallback((productId: string, quantity: number): void => {
    setProducts((prev) =>
      prev.map((product) =>
        product.id === productId
          ? { ...product, availableStock: Math.max(0, product.availableStock - quantity) }
          : product,
      ),
    );
  }, []);

  return { products, loading, error, refetch: load, decrementStock };
};
