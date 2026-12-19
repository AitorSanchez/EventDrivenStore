// src/features/catalog/components/CatalogList.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Page-level catalog view. Orchestrates:
//   - Product loading (via useProducts hook)
//   - Add-to-cart feedback through a page-level NotificationBanner
// The catalog knows nothing about the cart feature: the cart behaviour is
// injected by the composition root (App) through props.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useEffect } from 'react';
import { NotificationBanner } from '../../../shared/components/NotificationBanner';
import { useNotification } from '../../../shared/hooks/useNotification';
import { Product } from '../domain/types';
import { useProducts } from '../hooks/useProducts';
import { ProductCard } from './ProductCard';

export interface AddToCartOutcome {
  added: boolean;
  message: string;
}

interface Props {
  /** Tries to add a product to the cart and reports the outcome. */
  onAddToCart: (product: Product, quantity: number) => AddToCartOutcome;
  /** Quantity of a product already in the cart (to show remaining stock). */
  getInCartQuantity: (productId: string) => number;
  /** Called every time fresh catalog data has been loaded. */
  onProductsLoaded?: (products: Product[]) => void;
}

export const CatalogList: React.FC<Props> = ({
  onAddToCart,
  getInCartQuantity,
  onProductsLoaded,
}) => {
  const { products, loading, error } = useProducts();
  const { notification, showNotification, closeNotification } = useNotification();

  useEffect(() => {
    if (!loading && !error) {
      onProductsLoaded?.(products);
    }
  }, [products, loading, error, onProductsLoaded]);

  const handleAddToCart = useCallback(
    (product: Product, quantity: number): void => {
      const result = onAddToCart(product, quantity);
      showNotification(result.message, result.added ? 'success' : 'error');
    },
    [onAddToCart, showNotification],
  );

  if (loading) {
    return <p className="catalog-status">Loading products…</p>;
  }

  if (error) {
    return <p className="catalog-status catalog-error">{error}</p>;
  }

  if (products.length === 0) {
    return <p className="catalog-status">No products available.</p>;
  }

  return (
    <>
      {notification.visible && (
        <NotificationBanner
          message={notification.message}
          type={notification.type}
          onClose={closeNotification}
        />
      )}

      <div className="catalog-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            inCartQuantity={getInCartQuantity(product.id)}
            onAddToCart={handleAddToCart}
          />
        ))}
      </div>
    </>
  );
};
