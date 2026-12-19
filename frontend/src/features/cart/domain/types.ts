// src/features/cart/domain/types.ts
// ─────────────────────────────────────────────────────────────────────────────
// Domain types for the shopping cart and checkout features.
// ─────────────────────────────────────────────────────────────────────────────

import { Product } from '../../catalog';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface AddToCartResult {
  added: boolean;
  message: string;
}

/** Final status of an order once the backend has processed the payment. */
export type OrderStatus = 'completed' | 'cancelled';

/** An order accepted by the backend (payment still being processed). */
export interface PlacedOrder {
  orderId: string;
  message: string;
}

/** Final result of an order, delivered asynchronously. */
export interface OrderOutcome {
  orderId: string;
  status: OrderStatus;
  reason?: string;
}
