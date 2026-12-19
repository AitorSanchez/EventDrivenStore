// src/features/cart/components/CartItemRow.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Presentation-only row for a single cart item: quantity input, subtotal,
// and remove button. State changes are delegated to the parent via callbacks.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';
import { CartItem } from '../domain/types';

interface Props {
  item: CartItem;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

export const CartItemRow: React.FC<Props> = ({ item, onQuantityChange, onRemove }) => {
  const { product, quantity } = item;

  return (
    <div className="cart-item">
      <div className="cart-item-info">
        <h3 className="cart-item-name">{product.name}</h3>
        <span className="cart-item-price">${product.price.toFixed(2)} each</span>
      </div>
      <div className="cart-item-controls">
        <label>
          Qty:{' '}
          <input
            type="number"
            min={1}
            max={product.availableStock}
            value={quantity}
            aria-label={`Quantity for ${product.name}`}
            onChange={(e: React.ChangeEvent<HTMLInputElement>): void =>
              onQuantityChange(product.id, Number(e.target.value))
            }
          />
        </label>
        <span className="cart-item-subtotal">${(product.price * quantity).toFixed(2)}</span>
        <button
          type="button"
          className="cart-remove-button"
          onClick={(): void => onRemove(product.id)}
          aria-label={`Remove ${product.name}`}
        >
          Remove
        </button>
      </div>
    </div>
  );
};
