// src/shared/config/env.ts
import { viteEnv } from './viteEnv';

export const getEnv = (key: string, defaultValue: string = ''): string => {
  if (typeof process !== 'undefined' && process.env && process.env[key]) {
    return process.env[key]!;
  }

  return viteEnv[key] || defaultValue;
};
