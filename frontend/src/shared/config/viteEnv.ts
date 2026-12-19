// src/shared/config/viteEnv.ts
// ─────────────────────────────────────────────────────────────────────────────
// Single access point to Vite's `import.meta.env`.
// Isolated in its own module because `import.meta` can't be parsed by Jest
// (CommonJS); tests replace this module via `moduleNameMapper`
// (see tests/__mocks__/viteEnv.ts).
// ─────────────────────────────────────────────────────────────────────────────

export const viteEnv: Record<string, string | undefined> = import.meta.env;
