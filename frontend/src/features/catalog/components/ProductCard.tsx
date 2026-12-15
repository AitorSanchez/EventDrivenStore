// src/features/catalog/components/ProductCard.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Pure presentation component for a single product.
// Renders product info, an inline quantity selector, and an Add to Cart button.
// Delegates cart updates to the parent via the onAddToCart callback.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import { Product } from '../domain/types';

interface Props {
  product: Product;
  inCartQuantity?: number;
  onAddToCart: (product: Product, quantity: number) => void;
}

export const ProductCard: React.FC<Props> = ({
  product,
  inCartQuantity = 0,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const remainingStock = Math.max(0, product.availableStock - inCartQuantity);

  useEffect(() => {
    if (remainingStock > 0 && quantity > remainingStock) {
      setQuantity(remainingStock);
    }
  }, [remainingStock, quantity]);

  const handleAddToCartClick = (): void => {
    onAddToCart(product, quantity);
  };

  let stockLabel: string;
  if (product.availableStock <= 0) {
    stockLabel = 'Sold out';
  } else if (inCartQuantity > 0) {
    stockLabel = `${remainingStock} available (${inCartQuantity} in cart)`;
  } else {
    stockLabel = `${product.availableStock} in stock`;
  }

  return (
    <div className="product-card">
      <h2 className="product-name">{product.name}</h2>
      <p className="product-description">{product.description}</p>
      <div className="product-meta">
        <span className="product-price">${product.price.toFixed(2)}</span>
        <span className="product-stock">{stockLabel}</span>
      </div>
      <div className="buy-section">
        <label>
          Qty:
          <input
            type="number"
            min={1}
            max={Math.max(1, remainingStock)}
            value={quantity}
            onChange={(e): void => setQuantity(Number(e.target.value))}
            disabled={remainingStock <= 0}
            required
          />
        </label>
        <button
          className="buy-button"
          onClick={handleAddToCartClick}
          disabled={remainingStock <= 0}
        >
          Add to Cart
        </button>
      </div>
    </div>
  );
};
