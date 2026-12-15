// src/features/catalog/components/CatalogList.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Page-level catalog view. Orchestrates:
//   - Product loading (via useProducts hook)
//   - Adding items to the shopping cart (via useCart context)
//   - Owns the NotificationBanner for cart feedback — ProductCard is presentation-only
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useState } from 'react';
import { useProducts } from '../hooks/useProducts';
import { useCart } from '../../cart';
import { ProductCard } from './ProductCard';
import {
  NotificationBanner,
  NotificationType,
} from '../../../shared/components/NotificationBanner';
import { Product } from '../domain/types';

const CatalogList: React.FC = () => {
  const { products, loading, error } = useProducts();
  const { addItem, getItemQuantity } = useCart();

  // ── Notification state ────────────────────────────────────────────────────
  const [notification, setNotification] = useState<{
    message: string;
    type: NotificationType;
    visible: boolean;
  }>({ message: '', type: 'success', visible: false });

  const showNotification = useCallback((message: string, type: NotificationType): void => {
    setNotification({ message, type, visible: true });
  }, []);

  const closeNotification = useCallback((): void => {
    setNotification((prev) => ({ ...prev, visible: false }));
  }, []);

  // ── Add-to-cart handler ───────────────────────────────────────────────────
  const handleAddToCart = useCallback(
    (product: Product, quantity: number): void => {
      const result = addItem(product, quantity);
      showNotification(result.message, result.added ? 'success' : 'error');
    },
    [addItem, showNotification],
  );

  // ── Render ────────────────────────────────────────────────────────────────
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
      {/* Page-level notification */}
      {notification.visible && (
        <NotificationBanner
          message={notification.message}
          type={notification.type}
          onClose={closeNotification}
        />
      )}

      {/* Product grid */}
      <div className="catalog-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            inCartQuantity={getItemQuantity(product.id)}
            onAddToCart={handleAddToCart}
          />
        ))}
      </div>
    </>
  );
};

export default CatalogList;
