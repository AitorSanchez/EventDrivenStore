import { render, screen, fireEvent } from '@testing-library/react';
import CatalogList from '../CatalogList';
import { useProducts } from '../../hooks/useProducts';
import { CartProvider, useCart } from '../../../cart';
import { Product } from '../../domain/types';

jest.mock('../../hooks/useProducts');
jest.mock('../../../cart', () => {
  const actual = jest.requireActual<typeof import('../../../cart')>('../../../cart');
  return {
    ...actual,
    useCart: jest.fn(() => actual.useCart()),
  };
});

describe('CatalogList', () => {
  const mockUseProducts = useProducts as jest.MockedFunction<typeof useProducts>;
  const mockUseCart = useCart as jest.MockedFunction<typeof useCart>;
  const mockDecrementStock = jest.fn();
  const mockRefetch = jest.fn().mockResolvedValue(undefined);

  const sampleProducts: Product[] = [
    {
      id: 'p1',
      name: 'Desk Lamp',
      description: 'LED dimmable light',
      price: 35.0,
      availableStock: 8,
    },
    {
      id: 'p2',
      name: 'Coffee Mug',
      description: 'Ceramic 350ml mug',
      price: 12.5,
      availableStock: 0,
    },
  ];

  const renderWithCart = (): ReturnType<typeof render> =>
    render(
      <CartProvider>
        <CatalogList />
      </CartProvider>,
    );

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render loading status when loading is true', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      loading: true,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    expect(screen.getByText('Loading products…')).toBeInTheDocument();
  });

  it('should render error message when error occurs', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      loading: false,
      error: 'Failed to fetch catalog',
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    expect(screen.getByText('Failed to fetch catalog')).toBeInTheDocument();
  });

  it('should render empty message when no products are available', () => {
    mockUseProducts.mockReturnValue({
      products: [],
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    expect(screen.getByText('No products available.')).toBeInTheDocument();
  });

  it('should render the list of product cards when products are loaded', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
    expect(screen.getByText('8 in stock')).toBeInTheDocument();
    expect(screen.getByText('Coffee Mug')).toBeInTheDocument();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
  });

  it('should add product to cart, update in-cart stock display, and show success notification banner', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    const qtyInputs = screen.getAllByLabelText(/Qty:/i) as HTMLInputElement[];
    fireEvent.change(qtyInputs[0], { target: { value: '3' } });

    const addButtons = screen.getAllByRole('button', { name: 'Add to Cart' });
    fireEvent.click(addButtons[0]);

    expect(screen.getByText('Added 3 × Desk Lamp to cart.')).toBeInTheDocument();
    expect(screen.getByText('5 available (3 in cart)')).toBeInTheDocument();
  });

  it('should show error notification banner when quantity is invalid (<= 0)', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    renderWithCart();

    const qtyInputs = screen.getAllByLabelText(/Qty:/i);
    fireEvent.change(qtyInputs[0], { target: { value: '0' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);

    const messageEl = screen.getByText('Quantity must be at least 1.');
    expect(messageEl).toBeInTheDocument();
    expect(messageEl.closest('.notification-banner')).toHaveClass('notification-error');
  });

  it('should show error notification banner when adding exceeds available stock', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    const mockAddItem = jest.fn().mockReturnValue({
      added: false,
      message: 'Cannot add 5 more. Only 8 in stock (5 already in cart).',
    });

    mockUseCart.mockReturnValue({
      items: [],
      totalItems: 5,
      totalPrice: 175,
      addItem: mockAddItem,
      updateQuantity: jest.fn(),
      removeItem: jest.fn(),
      clearCart: jest.fn(),
      getItemQuantity: jest.fn().mockReturnValue(0),
    });

    render(<CatalogList />);

    const qtyInputs = screen.getAllByLabelText(/Qty:/i);
    fireEvent.change(qtyInputs[0], { target: { value: '5' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);

    expect(mockAddItem).toHaveBeenCalledWith(sampleProducts[0], 5);
    const errorMsg = screen.getByText(
      'Cannot add 5 more. Only 8 in stock (5 already in cart).',
    );
    expect(errorMsg).toBeInTheDocument();
    expect(errorMsg.closest('.notification-banner')).toHaveClass('notification-error');
  });

  it('should close the notification banner when Close is clicked', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    // Ensure mockUseCart delegates back to real CartContext implementation
    const actualCart = jest.requireActual<typeof import('../../../cart')>('../../../cart');
    mockUseCart.mockImplementation(() => actualCart.useCart());

    renderWithCart();

    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);
    expect(screen.getByText('Added 1 × Desk Lamp to cart.')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Close'));
    expect(screen.queryByText('Added 1 × Desk Lamp to cart.')).not.toBeInTheDocument();
  });
});
