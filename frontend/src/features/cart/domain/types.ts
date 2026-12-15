// src/features/cart/domain/types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Domain types for the shopping cart feature.
// ─────────────────────────────────────────────────────────────────────────────

import { Product } from '../../catalog/domain/types';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AddToCartResult {
  added: boolean;
  message: string;
}

