import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { CartProvider, useCart } from '../CartContext';
import { Product } from '../../../catalog';
import { CART_STORAGE_KEY } from '../../storage/cartStorage';

describe('CartContext', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  const lamp: Product = {
    id: 'p1',
    name: 'Desk Lamp',
    description: 'LED lamp',
    price: 25,
    availableStock: 5,
  };

  const soldOut: Product = {
    id: 'p2',
    name: 'Sold Out Item',
    description: 'Unavailable',
    price: 10,
    availableStock: 0,
  };

  const wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <CartProvider>{children}</CartProvider>
  );

  it('throws if useCart is called outside CartProvider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useCart())).toThrow('useCart must be used within a CartProvider');
    spy.mockRestore();
  });

  it('adds items, merges quantities, calculates totals, and enforces availableStock', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.totalItems).toBe(0);
    expect(result.current.totalPrice).toBe(0);

    let res = { added: false, message: '' };
    act(() => {
      res = result.current.addItem(lamp, 2);
    });
    expect(res.added).toBe(true);
    expect(result.current.totalItems).toBe(2);
    expect(result.current.totalPrice).toBe(50);
    expect(result.current.getItemQuantity('p1')).toBe(2);

    // Add 2 more -> merges to 4
    act(() => {
      res = result.current.addItem(lamp, 2);
    });
    expect(res.added).toBe(true);
    expect(result.current.totalItems).toBe(4);
    expect(result.current.totalPrice).toBe(100);

    // Adding 2 more exceeds availableStock (5)
    act(() => {
      res = result.current.addItem(lamp, 2);
    });
    expect(res.added).toBe(false);
    expect(result.current.totalItems).toBe(4);
  });

  it('rejects sold-out products and non-positive quantities', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    let res = result.current.addItem(soldOut, 1);
    expect(res.added).toBe(false);

    res = result.current.addItem(lamp, 0);
    expect(res.added).toBe(false);
  });

  it('updates quantity, clamps to stock, removes when <= 0, and clears cart', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(lamp, 2);
    });

    act(() => {
      result.current.updateQuantity('p1', 10);
    });
    expect(result.current.getItemQuantity('p1')).toBe(5);

    act(() => {
      result.current.updateQuantity('p1', 0);
    });
    expect(result.current.items).toHaveLength(0);

    act(() => {
      result.current.addItem(lamp, 1);
    });
    act(() => {
      result.current.removeItem('p1');
    });
    expect(result.current.items).toHaveLength(0);

    act(() => {
      result.current.addItem(lamp, 3);
    });
    act(() => {
      result.current.clearCart();
    });
    expect(result.current.items).toHaveLength(0);
  });

  it('persists cart changes to localStorage', () => {
    const { result } = renderHook(() => useCart(), { wrapper });

    act(() => {
      result.current.addItem(lamp, 2);
    });

    const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? '[]');
    expect(stored).toEqual([{ product: lamp, quantity: 2 }]);

    act(() => {
      result.current.clearCart();
    });
    expect(window.localStorage.getItem(CART_STORAGE_KEY)).toBeNull();
  });

  it('restores the cart from localStorage on mount', () => {
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify([{ product: lamp, quantity: 3 }]));

    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.items).toEqual([{ product: lamp, quantity: 3 }]);
    expect(result.current.totalItems).toBe(3);
    expect(result.current.totalPrice).toBe(75);
  });

  describe('syncProducts', () => {
    const seedCart = (items: { product: Product; quantity: number }[]): void => {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    };

    it('refreshes product snapshots (price, stock) and clamps quantity to the new stock', () => {
      seedCart([{ product: lamp, quantity: 4 }]);
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.syncProducts([{ ...lamp, price: 30, availableStock: 2 }]);
      });

      expect(result.current.items).toEqual([
        { product: { ...lamp, price: 30, availableStock: 2 }, quantity: 2 },
      ]);
      expect(result.current.totalPrice).toBe(60);
    });

    it('drops items that are sold out or no longer in the catalog', () => {
      const mug: Product = { ...lamp, id: 'p3', name: 'Mug' };
      seedCart([
        { product: lamp, quantity: 1 },
        { product: mug, quantity: 1 },
        { product: soldOut, quantity: 1 },
      ]);
      const { result } = renderHook(() => useCart(), { wrapper });

      act(() => {
        result.current.syncProducts([lamp, soldOut]);
      });

      expect(result.current.items).toEqual([{ product: lamp, quantity: 1 }]);
    });

    it('keeps the same items array when the catalog data has not changed', () => {
      seedCart([{ product: lamp, quantity: 2 }]);
      const { result } = renderHook(() => useCart(), { wrapper });
      const before = result.current.items;

      act(() => {
        result.current.syncProducts([{ ...lamp }]);
      });

      expect(result.current.items).toBe(before);
    });
  });
});
