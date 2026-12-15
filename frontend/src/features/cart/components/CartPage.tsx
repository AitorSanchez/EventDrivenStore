// src/features/cart/components/CartPage.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Shopping cart & checkout page supporting multi-product orders, customer email
// checkout, and real-time Server-Sent Events (SSE) order confirmation.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { CartItem } from '../domain/types';
import {
  CreateOrderPayload,
  OrderItemPayload,
  OrderStatusUpdate,
  orderApi,
} from '../api/orderApi';
import {
  NotificationBanner,
  NotificationType,
} from '../../../shared/components/NotificationBanner';

interface NotificationState {
  message: string;
  type: NotificationType;
  visible: boolean;
}

export const CartPage: React.FC = (): React.ReactElement => {
  const { items, totalItems, totalPrice, updateQuantity, removeItem, clearCart } = useCart();

  const [email, setEmail] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [notification, setNotification] = useState<NotificationState>({
    message: '',
    type: 'success',
    visible: false,
  });

  const activeSubscriptionsRef = useRef<Set<() => void>>(new Set());

  useEffect((): (() => void) => {
    const subscriptions = activeSubscriptionsRef.current;
    return (): void => {
      subscriptions.forEach((unsubscribe: () => void): void => {
        unsubscribe();
      });
      subscriptions.clear();
    };
  }, []);

  const showNotification = useCallback((message: string, type: NotificationType): void => {
    setNotification({ message, type, visible: true });
  }, []);

  const closeNotification = useCallback((): void => {
    setNotification((prev: NotificationState): NotificationState => ({ ...prev, visible: false }));
  }, []);

  const handleCheckout = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();

    if (items.length === 0 || submitting) {
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      showNotification('Email is required.', 'error');
      return;
    }

    const payload: CreateOrderPayload = {
      items: items.map(
        (item: CartItem): OrderItemPayload => ({
          productId: item.product.id,
          quantity: item.quantity,
        }),
      ),
      customerEmail: trimmedEmail,
    };

    setSubmitting(true);
    try {
      const response = await orderApi.createOrder(payload);
      clearCart();
      setEmail('');
      showNotification(`Order placed! ID: ${response.orderId}. ${response.message}`, 'success');

      const unsubscribe = orderApi.subscribeToOrderEvents(response.orderId, {
        onUpdate: (event: OrderStatusUpdate): void => {
          activeSubscriptionsRef.current.delete(unsubscribe);
          if (event.status === 'completed') {
            showNotification(`Order ${event.orderId} confirmed! Payment succeeded.`, 'success');
          } else {
            showNotification(
              `Order ${event.orderId} cancelled${event.reason ? `: ${event.reason}` : ''}. Stock restored.`,
              'error',
            );
          }
        },
        onError: (): void => {
          activeSubscriptionsRef.current.delete(unsubscribe);
        },
      });
      activeSubscriptionsRef.current.add(unsubscribe);
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to place order. Please try again later.';
      showNotification(message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cart-page">
      {notification.visible && (
        <NotificationBanner
          message={notification.message}
          type={notification.type}
          onClose={closeNotification}
        />
      )}

      {items.length === 0 ? (
        <div className="cart-empty">
          <p>Your cart is empty.</p>
        </div>
      ) : (
        <>
          <div className="cart-header">
            <h2>Shopping Cart ({totalItems} items)</h2>
            <button type="button" className="cart-clear-button" onClick={clearCart}>
              Clear Cart
            </button>
          </div>

          <div className="cart-list">
            {items.map(
              (item: CartItem): React.ReactElement => (
                <div key={item.product.id} className="cart-item">
                  <div className="cart-item-info">
                    <h3 className="cart-item-name">{item.product.name}</h3>
                    <span className="cart-item-price">${item.product.price.toFixed(2)} each</span>
                  </div>
                  <div className="cart-item-controls">
                    <label>
                      Qty:{' '}
                      <input
                        type="number"
                        min={1}
                        max={item.product.availableStock}
                        value={item.quantity}
                        aria-label={`Quantity for ${item.product.name}`}
                        onChange={(e: React.ChangeEvent<HTMLInputElement>): void =>
                          updateQuantity(item.product.id, Number(e.target.value))
                        }
                      />
                    </label>
                    <span className="cart-item-subtotal">
                      ${(item.product.price * item.quantity).toFixed(2)}
                    </span>
                    <button
                      type="button"
                      className="cart-remove-button"
                      onClick={(): void => removeItem(item.product.id)}
                      aria-label={`Remove ${item.product.name}`}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ),
            )}
          </div>

          <div className="cart-summary">
            <form className="cart-checkout-form" onSubmit={handleCheckout} noValidate>
              <div className="cart-total">
                <span>Total</span>
                <strong>${totalPrice.toFixed(2)}</strong>
              </div>
              <label className="cart-email-label">
                Customer Email{' '}
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>): void =>
                    setEmail(e.target.value)
                  }
                  required
                />
              </label>
              <button
                type="submit"
                className="buy-button cart-submit-button"
                disabled={submitting}
              >
                {submitting ? 'Placing Order…' : 'Place Order'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};

export default CartPage;
