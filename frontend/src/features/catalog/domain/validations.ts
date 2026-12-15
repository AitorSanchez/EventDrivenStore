// src/features/catalog/domain/validations.ts
// ─────────────────────────────────────────────────────────────────────────────
// Runtime validation (type guards) for catalog domain types.
// Used at trust boundaries (e.g. data read from localStorage).
// ─────────────────────────────────────────────────────────────────────────────

import { Product } from './types';

export function isProduct(value: unknown): value is Product {
  if (typeof value !== 'object' || value === null) return false;

  const { id, name, description, price, availableStock } = value as Partial<Product>;

  return (
    typeof id === 'string' &&
    id.length > 0 &&
    typeof name === 'string' &&
    typeof description === 'string' &&
    typeof price === 'number' &&
    typeof availableStock === 'number'
  );
}
