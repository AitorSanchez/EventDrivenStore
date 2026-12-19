import { httpClient } from '../httpClient';

describe('httpClient', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  describe('get', () => {
    it('should perform GET request with credentials and return parsed JSON on success', async () => {
      const mockData = [{ id: '1', name: 'Product 1' }];
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => mockData,
      } as unknown as Response);

      const result = await httpClient.get<typeof mockData>('/products');

      expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/products'), {
        method: 'GET',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      expect(result).toEqual(mockData);
    });

    it('should throw an error when GET response is not ok', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
      } as unknown as Response);

      await expect(httpClient.get('/products')).rejects.toThrow('GET /products failed: 500');
    });
  });

  describe('post', () => {
    it('should perform POST request with credentials and body and return parsed JSON', async () => {
      const payload = { name: 'Item', price: 20 };
      const responseData = { id: '100', ...payload };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => responseData,
      } as unknown as Response);

      const result = await httpClient.post<typeof responseData>('/products', payload);

      expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/products'), {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      expect(result).toEqual(responseData);
    });

    it('should throw an error when POST response is not ok', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 400,
      } as unknown as Response);

      await expect(httpClient.post('/products', {})).rejects.toThrow('POST /products failed: 400');
    });

    it('should extract error or message from JSON error response on POST', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 409,
        json: async () => ({ error: 'Insufficient stock' }),
      } as unknown as Response);

      await expect(httpClient.post('/orders', {})).rejects.toThrow('Insufficient stock');

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 422,
        json: async () => ({ message: 'Validation failed' }),
      } as unknown as Response);

      await expect(httpClient.post('/orders', {})).rejects.toThrow('Validation failed');
    });
  });

  describe('put', () => {
    it('should perform PUT request with credentials and return parsed JSON', async () => {
      const payload = { price: 30, availableStock: 5 };
      const responseData = { id: '1', ...payload };

      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => responseData,
      } as unknown as Response);

      const result = await httpClient.put<typeof responseData>('/products/1', payload);

      expect(global.fetch).toHaveBeenCalledWith(expect.stringContaining('/products/1'), {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      expect(result).toEqual(responseData);
    });

    it('should throw parsed or fallback error when PUT response is not ok', async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ error: 'Forbidden' }),
      } as unknown as Response);

      await expect(httpClient.put('/products/1', {})).rejects.toThrow('Forbidden');

      global.fetch = jest.fn().mockResolvedValue({
        ok: false,
        status: 500,
      } as unknown as Response);

      await expect(httpClient.put('/products/1', {})).rejects.toThrow(
        'PUT /products/1 failed: 500',
      );
    });
  });
});
