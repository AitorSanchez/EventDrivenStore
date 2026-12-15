import { isProduct } from '../validations';

describe('isProduct', () => {
  const valid = {
    id: 'p1',
    name: 'Desk Lamp',
    description: 'LED lamp',
    price: 25,
    availableStock: 5,
  };

  it('accepts a well-formed product', () => {
    expect(isProduct(valid)).toBe(true);
  });

  it('accepts zero stock and an empty description', () => {
    expect(isProduct({ ...valid, availableStock: 0, description: '' })).toBe(true);
  });

  it.each([null, undefined, 'product', 42, []])('rejects non-object value %p', (value) => {
    expect(isProduct(value)).toBe(false);
  });

  it('rejects an empty id', () => {
    expect(isProduct({ ...valid, id: '' })).toBe(false);
  });

  it.each([
    ['id', 1],
    ['name', null],
    ['description', undefined],
    ['price', '25'],
    ['availableStock', '5'],
  ])('rejects a wrong type for %s', (field, badValue) => {
    expect(isProduct({ ...valid, [field]: badValue })).toBe(false);
  });

  it.each(['id', 'name', 'description', 'price', 'availableStock'])(
    'rejects a product missing %s',
    (field) => {
      const { [field]: _omitted, ...rest } = valid as Record<string, unknown>;
      expect(isProduct(rest)).toBe(false);
    },
  );
});
