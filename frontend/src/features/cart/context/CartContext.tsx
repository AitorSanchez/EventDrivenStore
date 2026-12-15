// src/features/cart/context/CartContext.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Application-wide shopping cart state and operations.
// ─────────────────────────────────────────────────────────────────────────────

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Product } from '../../catalog/domain/types';
import { AddToCartResult, CartItem } from '../domain/types';
import { loadCart, saveCart } from '../storage/cartStorage';

export interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
  addItem: (product: Product, quantity: number) => AddToCartResult;
  updateQuantity: (productId: string, quantity: number) => void;
  removeItem: (productId: string) => void;
  clearCart: () => void;
  getItemQuantity: (productId: string) => number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Lazy initializer: reads localStorage once, on first render only.
  const [items, setItems] = useState<CartItem[]>(loadCart);

  // Persist every change so the cart survives page reloads.
  useEffect(() => {
    saveCart(items);
  }, [items]);

  const getItemQuantity = useCallback(
    (productId: string): number => {
      const existing = items.find((item) => item.product.id === productId);
      return existing ? existing.quantity : 0;
    },
    [items],
  );

  const addItem = useCallback(
    (product: Product, quantity: number): AddToCartResult => {
      if (product.availableStock <= 0) {
        return { added: false, message: 'Product is sold out.' };
      }
      if (quantity <= 0) {
        return { added: false, message: 'Quantity must be at least 1.' };
      }

      const existing = items.find((item) => item.product.id === product.id);
      const currentQty = existing ? existing.quantity : 0;
      const nextQty = currentQty + quantity;

      if (nextQty > product.availableStock) {
        return {
          added: false,
          message: `Cannot add ${quantity} more. Only ${product.availableStock} in stock (${currentQty} already in cart).`,
        };
      }

      setItems((prev) => {
        const found = prev.find((item) => item.product.id === product.id);
        if (found) {
          return prev.map((item) =>
            item.product.id === product.id
              ? { product, quantity: item.quantity + quantity }
              : item,
          );
        }
        return [...prev, { product, quantity }];
      });

      return { added: true, message: `Added ${quantity} × ${product.name} to cart.` };
    },
    [items],
  );

  const updateQuantity = useCallback((productId: string, quantity: number): void => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((item) => item.product.id !== productId);
      }
      return prev.map((item) =>
        item.product.id === productId
          ? {
              ...item,
              quantity: Math.min(quantity, Math.max(1, item.product.availableStock)),
            }
          : item,
      );
    });
  }, []);

  const removeItem = useCallback((productId: string): void => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearCart = useCallback((): void => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items],
  );

  const totalPrice = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [items],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      totalItems,
      totalPrice,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      getItemQuantity,
    }),
    [items, totalItems, totalPrice, addItem, updateQuantity, removeItem, clearCart, getItemQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = (): CartContextValue => {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
};

