// src/features/catalog/index.ts
// ─────────────────────────────────────────────────────────────────────────────
// Public API of the Catalog feature.
// External consumers (e.g. App.tsx, other features) should ONLY import from
// this barrel file, never reach into internal sub-folders directly.
// ─────────────────────────────────────────────────────────────────────────────

export { CatalogList } from './components/CatalogList';
export type { AddToCartOutcome } from './components/CatalogList';
export type { Product } from './domain/types';
export { isProduct } from './domain/validations';
