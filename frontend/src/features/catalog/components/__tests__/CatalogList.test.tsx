import { render, screen, fireEvent } from '@testing-library/react';
import { CatalogList } from '../CatalogList';
import { useProducts } from '../../hooks/useProducts';
import { Product } from '../../domain/types';

jest.mock('../../hooks/useProducts');

describe('CatalogList', () => {
  const mockUseProducts = useProducts as jest.MockedFunction<typeof useProducts>;
  const mockRefetch = jest.fn().mockResolvedValue(undefined);
  const mockDecrementStock = jest.fn();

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

  const onAddToCart = jest.fn();
  const getInCartQuantity = jest.fn();
  const onProductsLoaded = jest.fn();

  const givenProducts = (overrides: Partial<ReturnType<typeof useProducts>> = {}): void => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
      ...overrides,
    });
  };

  const renderList = (): ReturnType<typeof render> =>
    render(
      <CatalogList
        onAddToCart={onAddToCart}
        getInCartQuantity={getInCartQuantity}
        onProductsLoaded={onProductsLoaded}
      />,
    );

  beforeEach(() => {
    onAddToCart.mockReturnValue({ added: true, message: 'Added to cart.' });
    getInCartQuantity.mockReturnValue(0);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders loading status and does not report products while loading', () => {
    givenProducts({ products: [], loading: true });

    renderList();

    expect(screen.getByText('Loading products…')).toBeInTheDocument();
    expect(onProductsLoaded).not.toHaveBeenCalled();
  });

  it('renders the error message and does not report products on error', () => {
    givenProducts({ products: [], error: 'Failed to fetch catalog' });

    renderList();

    expect(screen.getByText('Failed to fetch catalog')).toBeInTheDocument();
    expect(onProductsLoaded).not.toHaveBeenCalled();
  });

  it('renders empty message when no products are available', () => {
    givenProducts({ products: [] });

    renderList();

    expect(screen.getByText('No products available.')).toBeInTheDocument();
  });

  it('renders product cards and reports loaded products to the parent', () => {
    givenProducts();

    renderList();

    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
    expect(screen.getByText('8 in stock')).toBeInTheDocument();
    expect(screen.getByText('Coffee Mug')).toBeInTheDocument();
    expect(screen.getByText('Sold out')).toBeInTheDocument();
    expect(onProductsLoaded).toHaveBeenCalledWith(sampleProducts);
  });

  it('works without the optional onProductsLoaded callback', () => {
    givenProducts();

    render(<CatalogList onAddToCart={onAddToCart} getInCartQuantity={getInCartQuantity} />);

    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
  });

  it('shows the in-cart quantity provided by the parent', () => {
    givenProducts();
    getInCartQuantity.mockImplementation((id: string) => (id === 'p1' ? 3 : 0));

    renderList();

    expect(screen.getByText('5 available (3 in cart)')).toBeInTheDocument();
  });

  it('delegates add-to-cart to the parent and shows a success notification', () => {
    givenProducts();
    onAddToCart.mockReturnValue({ added: true, message: 'Added 3 × Desk Lamp to cart.' });

    renderList();

    fireEvent.change(screen.getAllByLabelText(/Qty:/i)[0], { target: { value: '3' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);

    expect(onAddToCart).toHaveBeenCalledWith(sampleProducts[0], 3);
    const message = screen.getByText('Added 3 × Desk Lamp to cart.');
    expect(message.closest('.notification-banner')).toHaveClass('notification-success');
  });

  it('shows an error notification when the parent rejects the add', () => {
    givenProducts();
    onAddToCart.mockReturnValue({ added: false, message: 'Quantity must be at least 1.' });

    renderList();

    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);

    const message = screen.getByText('Quantity must be at least 1.');
    expect(message.closest('.notification-banner')).toHaveClass('notification-error');
  });

  it('closes the notification banner when Close is clicked', () => {
    givenProducts();

    renderList();

    fireEvent.click(screen.getAllByRole('button', { name: 'Add to Cart' })[0]);
    expect(screen.getByText('Added to cart.')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Close'));
    expect(screen.queryByText('Added to cart.')).not.toBeInTheDocument();
  });
});
