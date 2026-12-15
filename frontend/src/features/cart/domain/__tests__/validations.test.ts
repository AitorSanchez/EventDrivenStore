import { isCartItem } from '../validations';

describe('isCartItem', () => {
  const product = {
    id: 'p1',
    name: 'Desk Lamp',
    description: 'LED lamp',
    price: 25,
    availableStock: 5,
  };

  it('accepts a well-formed cart item', () => {
    expect(isCartItem({ product, quantity: 2 })).toBe(true);
  });

  it.each([null, undefined, 'item', 7, []])('rejects non-object value %p', (value) => {
    expect(isCartItem(value)).toBe(false);
  });

  it('rejects an invalid product', () => {
    expect(isCartItem({ product: null, quantity: 1 })).toBe(false);
    expect(isCartItem({ product: { ...product, id: '' }, quantity: 1 })).toBe(false);
    expect(isCartItem({ quantity: 1 })).toBe(false);
  });

  it.each([0, -1, 1.5, NaN, '2', null, undefined])('rejects invalid quantity %p', (quantity) => {
    expect(isCartItem({ product, quantity })).toBe(false);
  });
});
