// src/features/catalog/components/CatalogList.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Page-level catalog view. Orchestrates:
//   - Product loading & stock updates (via useProducts hook)
//   - Buy flow: opens an email modal, submits the order, updates stock immediately,
//     and subscribes to SSE order status notifications
//   - Owns the NotificationBanner and Modal — ProductCard is kept presentation-only
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useProducts } from '../hooks/useProducts';
import { ProductCard } from './ProductCard';
import { orderApi, CreateOrderPayload, OrderStatusUpdate } from '../api/orderApi';
import { NotificationBanner, NotificationType } from '../../../shared/components/NotificationBanner';
import { Modal } from '../../../shared/components/Modal';
import { Product } from '../domain/types';

/** Pending buy intent stored when the user clicks "Buy" on a card. */
interface BuyIntent {
  product: Product;
  quantity: number;
}

const CatalogList: React.FC = () => {
  const { products, loading, error, decrementStock, refetch } = useProducts();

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

  // ── Active SSE subscriptions cleanup ──────────────────────────────────────
  const subscriptionsRef = useRef<Set<() => void>>(new Set());

  useEffect(() => {
    const subs = subscriptionsRef.current;
    return () => {
      for (const unsubscribe of subs) {
        unsubscribe();
      }
      subs.clear();
    };
  }, []);

  // ── Modal / buy-flow state ────────────────────────────────────────────────
  const [buyIntent, setBuyIntent] = useState<BuyIntent | null>(null);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleBuy = (product: Product, quantity: number): void => {
    if (product.availableStock <= 0) {
      showNotification('Product is sold out.', 'error');
      return;
    }
    if (quantity <= 0) {
      showNotification('Quantity must be at least 1.', 'error');
      return;
    }
    if (quantity > product.availableStock) {
      showNotification(`Only ${product.availableStock} unit(s) available in stock.`, 'error');
      return;
    }
    // Store the intent and open the email modal
    setBuyIntent({ product, quantity });
  };

  const closeModal = (): void => {
    setBuyIntent(null);
    setEmail('');
  };

  const subscribeToOrder = (orderId: string): void => {
    let cleanup: () => void = () => {};
    cleanup = orderApi.subscribeToOrderEvents(orderId, {
      onUpdate: (event: OrderStatusUpdate): void => {
        subscriptionsRef.current.delete(cleanup);
        if (event.status === 'completed') {
          showNotification(`Order ${event.orderId} confirmed! Payment succeeded.`, 'success');
        } else {
          const reason = event.reason ? `: ${event.reason}` : '';
          showNotification(`Order ${event.orderId} cancelled${reason}. Stock restored.`, 'error');
          void refetch();
        }
      },
      onError: (): void => {
        subscriptionsRef.current.delete(cleanup);
      },
    });
    subscriptionsRef.current.add(cleanup);
  };

  const handleConfirm = async (): Promise<void> => {
    if (!buyIntent || submitting) return;

    if (!email) {
      showNotification('Email is required.', 'error');
      return;
    }

    const payload: CreateOrderPayload = {
      productId: buyIntent.product.id,
      quantity: buyIntent.quantity,
      customerEmail: email,
    };

    setSubmitting(true);
    try {
      const response = await orderApi.createOrder(payload);
      decrementStock(buyIntent.product.id, buyIntent.quantity);
      showNotification(
        `Order placed! ID: ${response.orderId}. ${response.message}`,
        'success',
      );
      closeModal();
      subscribeToOrder(response.orderId);
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to place order. Please try again later.';
      showNotification(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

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
          <ProductCard key={product.id} product={product} onBuy={handleBuy} />
        ))}
      </div>

      {/* Email modal — rendered once at page level */}
      <Modal
        isOpen={buyIntent !== null}
        onClose={closeModal}
        title="Enter your email"
      >
        <div className="modal-body">
          <label>
            Email:
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <div className="modal-actions">
            <button onClick={handleConfirm} disabled={submitting}>
              {submitting ? 'Submitting…' : 'Confirm'}
            </button>
            <button onClick={closeModal} disabled={submitting}>
              Cancel
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
};

export default CatalogList;
