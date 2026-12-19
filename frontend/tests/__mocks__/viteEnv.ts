// Jest replacement for src/shared/config/viteEnv.ts (import.meta is not parseable
// in CommonJS). Tests can mutate this object to simulate Vite env variables.
export const viteEnv: Record<string, string | undefined> = {};
