import { API_BASE_URL } from '../apiBaseUrl';

describe('API_BASE_URL', () => {
  it('defaults to the local API when VITE_API_URL is not set', () => {
    expect(API_BASE_URL).toBe('http://localhost:3000');
  });
});
