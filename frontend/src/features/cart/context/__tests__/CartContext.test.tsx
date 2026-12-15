import React from 'react';
import { act, renderHook } from '@testing-library/react';
import { CartProvider, useCart } from '../CartContext';
import { Product } from '../../../catalog/domain/types';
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
    window.localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([{ product: lamp, quantity: 3 }]),
    );

    const { result } = renderHook(() => useCart(), { wrapper });

    expect(result.current.items).toEqual([{ product: lamp, quantity: 3 }]);
    expect(result.current.totalItems).toBe(3);
    expect(result.current.totalPrice).toBe(75);
  });
});

