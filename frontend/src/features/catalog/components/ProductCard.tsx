// src/features/catalog/components/ProductCard.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Pure presentation component for a single product.
// Renders product info, an inline quantity selector, and a Buy button.
// Delegates the actual purchase flow to the parent via the onBuy callback.
// ─────────────────────────────────────────────────────────────────────────────

import React, { useEffect, useState } from 'react';
import { Product } from '../domain/types';

interface Props {
  product: Product;
  onBuy: (product: Product, quantity: number) => void;
}

export const ProductCard: React.FC<Props> = ({ product, onBuy }) => {
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    if (product.availableStock > 0 && quantity > product.availableStock) {
      setQuantity(product.availableStock);
    }
  }, [product.availableStock, quantity]);

  const handleBuyClick = (): void => {
    onBuy(product, quantity);
  };

  return (
    <div className="product-card">
      <h2 className="product-name">{product.name}</h2>
      <p className="product-description">{product.description}</p>
      <div className="product-meta">
        <span className="product-price">${product.price.toFixed(2)}</span>
        <span className="product-stock">
          {product.availableStock > 0 ? `${product.availableStock} in stock` : 'Sold out'}
        </span>
      </div>
      <div className="buy-section">
        <label>
          Qty:
          <input
            type="number"
            min={1}
            max={product.availableStock}
            value={quantity}
            onChange={e => setQuantity(Number(e.target.value))}
            required
          />
        </label>
        <button className="buy-button" onClick={handleBuyClick} disabled={product.availableStock <= 0}>
          Buy
        </button>
      </div>
    </div>
  );
};
