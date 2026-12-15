// src/features/cart/domain/validations.ts
// ─────────────────────────────────────────────────────────────────────────────
// Runtime validation (type guards) for cart domain types.
// Used at trust boundaries (e.g. data read from localStorage).
// ─────────────────────────────────────────────────────────────────────────────

import { isProduct } from '../../catalog/domain/validations';
import { CartItem } from './types';

export function isCartItem(value: unknown): value is CartItem {
  if (typeof value !== 'object' || value === null) return false;

  const { product, quantity } = value as Partial<CartItem>;

  return (
    isProduct(product) &&
    typeof quantity === 'number' &&
    Number.isInteger(quantity) &&
    quantity > 0
  );
}
