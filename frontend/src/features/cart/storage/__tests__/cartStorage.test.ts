import { CART_STORAGE_KEY, loadCart, saveCart } from '../cartStorage';
import { CartItem } from '../../domain/types';

describe('cartStorage', () => {
  const item: CartItem = {
    product: { id: 'p1', name: 'Lamp', description: 'LED', price: 25, availableStock: 5 },
    quantity: 2,
  };

  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('returns an empty cart when nothing is stored', () => {
    expect(loadCart()).toEqual([]);
  });

  it('saves and loads cart items', () => {
    saveCart([item]);

    expect(loadCart()).toEqual([item]);
  });

  it('removes the storage key when the cart is empty', () => {
    saveCart([item]);
    saveCart([]);

    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('returns an empty cart for corrupted JSON', () => {
    window.localStorage.setItem(CART_STORAGE_KEY, '{not-json');

    expect(loadCart()).toEqual([]);
  });

  it('returns an empty cart when stored value is not an array', () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify({ foo: 'bar' }));

    expect(loadCart()).toEqual([]);
  });

  it('discards malformed items and keeps valid ones', () => {
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([
        item,
        null,
        { product: null, quantity: 1 },
        { product: item.product, quantity: 0 },
        { product: item.product, quantity: 1.5 },
        { product: { ...item.product, id: '' }, quantity: 1 },
      ]),
    );

    expect(loadCart()).toEqual([item]);
  });

  it('does not throw when localStorage is unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('denied');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota exceeded');
    });

    expect(loadCart()).toEqual([]);
    expect(() => saveCart([item])).not.toThrow();
  });
});
