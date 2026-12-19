import { httpClient } from '../../../../shared/api/httpClient';
import { adminProductApi } from '../adminProductApi';

jest.mock('../../../../shared/api/httpClient');

describe('adminProductApi', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('lists products from GET /products', async () => {
    (httpClient.get as jest.Mock).mockResolvedValue([
      { id: 'p1', name: 'Lamp', price: 25, availableStock: 5 },
    ]);

    const result = await adminProductApi.listProducts();

    expect(httpClient.get).toHaveBeenCalledWith('/products');
    expect(result).toEqual([
      { id: 'p1', name: 'Lamp', description: '', price: 25, availableStock: 5 },
    ]);
  });

  it('creates a product via POST /products', async () => {
    const input = { name: 'Lamp', description: 'LED', price: 25, availableStock: 5 };
    (httpClient.post as jest.Mock).mockResolvedValue({ id: 'p1', ...input });

    const result = await adminProductApi.createProduct(input);

    expect(httpClient.post).toHaveBeenCalledWith('/products', input);
    expect(result).toEqual({ id: 'p1', ...input });
  });

  it('updates product price/stock via PUT /products/:id', async () => {
    const input = { price: 30, availableStock: 8 };
    (httpClient.put as jest.Mock).mockResolvedValue({
      id: 'p1',
      name: 'Lamp',
      description: 'LED',
      ...input,
    });

    const result = await adminProductApi.updateProduct('p1', input);

    expect(httpClient.put).toHaveBeenCalledWith('/products/p1', input);
    expect(result).toEqual({ id: 'p1', name: 'Lamp', description: 'LED', ...input });
  });
});
