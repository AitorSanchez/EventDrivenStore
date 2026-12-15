// src/features/cart/storage/cartStorage.ts
// ─────────────────────────────────────────────────────────────────────────────
// localStorage persistence for the shopping cart.
// Pure helpers: no React imports. Never throws — storage can be unavailable
// (private mode, quota exceeded) or contain corrupted data.
// ─────────────────────────────────────────────────────────────────────────────

import { CartItem } from '../domain/types';
import { isCartItem } from '../domain/validations';

export const CART_STORAGE_KEY = 'eventdrivenstore.cart.v1';

export function loadCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(isCartItem);
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]): void {
  try {
    if (items.length === 0) {
      window.localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage unavailable or full — the cart keeps working in memory only.
  }
}
