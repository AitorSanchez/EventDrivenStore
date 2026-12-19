import { getEnv } from '../env';
import { viteEnv } from '../viteEnv';

describe('env', () => {
  const originalProcessEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalProcessEnv };
    Object.keys(viteEnv).forEach((key) => delete viteEnv[key]);
  });

  afterAll(() => {
    process.env = originalProcessEnv;
  });

  it('should return value from process.env if available', () => {
    process.env.TEST_KEY = 'test_value';
    expect(getEnv('TEST_KEY', 'default_val')).toBe('test_value');
  });

  it('should return defaultValue if process.env key is not set', () => {
    delete process.env.TEST_KEY;
    expect(getEnv('TEST_KEY', 'default_val')).toBe('default_val');
  });

  it('should return empty string if no defaultValue provided and key not found', () => {
    delete process.env.TEST_KEY;
    expect(getEnv('TEST_KEY')).toBe('');
  });

  it('should read from Vite env when process.env does not define the key', () => {
    delete process.env.TEST_KEY;
    viteEnv.TEST_KEY = 'from_vite';

    expect(getEnv('TEST_KEY', 'default_val')).toBe('from_vite');
  });

  it('should fall back to Vite env when process is undefined (browser)', () => {
    const originalEnv = process.env;
    // @ts-expect-error simulating non-node environment without process
    delete global.process;
    viteEnv.VITE_BROWSER_KEY = 'browser_value';

    try {
      expect(getEnv('VITE_BROWSER_KEY', 'fallback')).toBe('browser_value');
      expect(getEnv('VITE_NON_EXISTENT', 'fallback')).toBe('fallback');
    } finally {
      // @ts-expect-error restoring global.process
      global.process = { env: originalEnv };
    }
  });
});
