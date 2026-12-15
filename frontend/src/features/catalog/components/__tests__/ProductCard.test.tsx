import { render, screen, fireEvent } from '@testing-library/react';
import { ProductCard } from '../ProductCard';
import { Product } from '../../domain/types';

describe('ProductCard', () => {
  const onAddToCart = jest.fn();

  const inStockProduct: Product = {
    id: 'prod-123',
    name: 'Wireless Mouse',
    description: 'Ergonomic 2.4GHz mouse',
    price: 29.99,
    availableStock: 15,
  };

  const soldOutProduct: Product = {
    id: 'prod-456',
    name: 'Vintage Camera',
    description: 'Classic 35mm film camera',
    price: 199.5,
    availableStock: 0,
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render product information correctly for in-stock items with none in cart', () => {
    render(<ProductCard product={inStockProduct} onAddToCart={onAddToCart} />);

    expect(screen.getByRole('heading', { name: 'Wireless Mouse' })).toBeInTheDocument();
    expect(screen.getByText('Ergonomic 2.4GHz mouse')).toBeInTheDocument();
    expect(screen.getByText('$29.99')).toBeInTheDocument();
    expect(screen.getByText('15 in stock')).toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'Add to Cart' });
    expect(button).toBeEnabled();
  });

  it('should display remaining stock and in-cart count when inCartQuantity > 0', () => {
    render(
      <ProductCard
        product={inStockProduct}
        inCartQuantity={4}
        onAddToCart={onAddToCart}
      />,
    );

    expect(screen.getByText('11 available (4 in cart)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeEnabled();
  });

  it('should render "Sold out" and disable controls when availableStock is 0', () => {
    render(<ProductCard product={soldOutProduct} onAddToCart={onAddToCart} />);

    expect(screen.getByRole('heading', { name: 'Vintage Camera' })).toBeInTheDocument();
    expect(screen.getByText('$199.50')).toBeInTheDocument();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(screen.getByLabelText(/Qty:/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled();
  });

  it('should disable input and Add to Cart button when all available stock is already in cart', () => {
    render(
      <ProductCard
        product={inStockProduct}
        inCartQuantity={15}
        onAddToCart={onAddToCart}
      />,
    );

    expect(screen.getByText('0 available (15 in cart)')).toBeInTheDocument();
    expect(screen.getByLabelText(/Qty:/i)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add to Cart' })).toBeDisabled();
  });

  it('should call onAddToCart with product and selected quantity when Add to Cart is clicked', () => {
    render(<ProductCard product={inStockProduct} onAddToCart={onAddToCart} />);

    const qtyInput = screen.getByLabelText(/Qty:/i);
    fireEvent.change(qtyInput, { target: { value: '3' } });

    fireEvent.click(screen.getByRole('button', { name: 'Add to Cart' }));

    expect(onAddToCart).toHaveBeenCalledWith(inStockProduct, 3);
  });

  it('should clamp quantity to remainingStock when user enters a larger value or remainingStock drops', () => {
    const { rerender } = render(
      <ProductCard
        product={inStockProduct}
        inCartQuantity={5}
        onAddToCart={onAddToCart}
      />,
    );

    const qtyInput = screen.getByLabelText(/Qty:/i) as HTMLInputElement;
    // Remaining stock is 10 (15 - 5)
    fireEvent.change(qtyInput, { target: { value: '99' } });
    expect(qtyInput.value).toBe('10');

    // Increase inCartQuantity to 12 -> remainingStock becomes 3, clamping quantity from 10 to 3
    rerender(
      <ProductCard
        product={inStockProduct}
        inCartQuantity={12}
        onAddToCart={onAddToCart}
      />,
    );
    expect(qtyInput.value).toBe('3');
  });
});
