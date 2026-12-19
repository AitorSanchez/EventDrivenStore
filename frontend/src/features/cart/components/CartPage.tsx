// src/features/cart/components/CartPage.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Shopping cart & checkout page. Pure UI: cart state comes from useCart(),
// the order flow (create order + SSE confirmation) from useCheckout().
// ─────────────────────────────────────────────────────────────────────────────

import React, { useState } from 'react';
import { NotificationBanner } from '../../../shared/components/NotificationBanner';
import { useNotification } from '../../../shared/hooks/useNotification';
import { useCart } from '../context/CartContext';
import { useCheckout } from '../hooks/useCheckout';
import { CartItemRow } from './CartItemRow';

export const CartPage: React.FC = (): React.ReactElement => {
  const { items, totalItems, totalPrice, updateQuantity, removeItem, clearCart } = useCart();
  const { notification, showNotification, closeNotification } = useNotification();
  const { checkout, submitting } = useCheckout(showNotification);
  const [email, setEmail] = useState<string>('');

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    if (await checkout(email)) {
      setEmail('');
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
            {items.map((item) => (
              <CartItemRow
                key={item.product.id}
                item={item}
                onQuantityChange={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </div>

          <div className="cart-summary">
            <form className="cart-checkout-form" onSubmit={handleSubmit} noValidate>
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
              <button type="submit" className="buy-button cart-submit-button" disabled={submitting}>
                {submitting ? 'Placing Order…' : 'Place Order'}
              </button>
            </form>
          </div>
        </>
      )}
    </div>
  );
};
