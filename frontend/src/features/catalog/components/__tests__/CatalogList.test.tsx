import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import CatalogList from '../CatalogList';
import { useProducts } from '../../hooks/useProducts';
import { orderApi, OrderEventHandlers } from '../../api/orderApi';
import { Product } from '../../domain/types';

jest.mock('../../hooks/useProducts');
jest.mock('../../api/orderApi');

describe('CatalogList', () => {
  const mockUseProducts = useProducts as jest.MockedFunction<typeof useProducts>;
  const mockCreateOrder = orderApi.createOrder as jest.MockedFunction<typeof orderApi.createOrder>;
  const mockSubscribe = orderApi.subscribeToOrderEvents as jest.MockedFunction<
    typeof orderApi.subscribeToOrderEvents
  >;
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

    render(<CatalogList />);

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

    render(<CatalogList />);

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

    render(<CatalogList />);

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

    render(<CatalogList />);

    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
    expect(screen.getByText('Coffee Mug')).toBeInTheDocument();
  });

  it('should open modal, submit order, decrement stock immediately, and handle SSE completed event', async () => {
    let capturedHandlers: OrderEventHandlers | undefined;
    const mockUnsubscribe = jest.fn();

    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });
    mockCreateOrder.mockResolvedValue({
      message: 'Order accepted. Payment is being processed.',
      orderId: 'order-123',
      status: 'pending',
      eventId: 'evt-1',
    });
    mockSubscribe.mockImplementation((_orderId, handlers) => {
      capturedHandlers = handlers;
      return mockUnsubscribe;
    });

    render(<CatalogList />);

    // Click Buy on the first product (Desk Lamp)
    const buyButtons = screen.getAllByRole('button', { name: 'Buy' });
    fireEvent.click(buyButtons[0]);

    // Modal opens
    expect(screen.getByText('Enter your email')).toBeInTheDocument();
    const emailInput = screen.getByLabelText(/Email:/i);
    fireEvent.change(emailInput, { target: { value: 'buyer@example.com' } });

    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(mockCreateOrder).toHaveBeenCalledWith({
        productId: 'p1',
        quantity: 1,
        customerEmail: 'buyer@example.com',
      });
    });

    // Stock discounted immediately
    expect(mockDecrementStock).toHaveBeenCalledWith('p1', 1);
    expect(screen.getByText(/Order placed! ID: order-123/)).toBeInTheDocument();
    expect(mockSubscribe).toHaveBeenCalledWith('order-123', expect.any(Object));

    // Simulate SSE order.status = completed
    act(() => {
      capturedHandlers?.onUpdate({
        eventId: 'evt-2',
        orderId: 'order-123',
        productId: 'p1',
        quantity: 1,
        status: 'completed',
        timestamp: new Date().toISOString(),
      });
    });

    expect(screen.getByText('Order order-123 confirmed! Payment succeeded.')).toBeInTheDocument();
    expect(mockRefetch).not.toHaveBeenCalled();
  });

  it('should show error banner and refetch products when SSE receives cancelled event', async () => {
    let capturedHandlers: OrderEventHandlers | undefined;

    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });
    mockCreateOrder.mockResolvedValue({
      message: 'Order accepted.',
      orderId: 'order-999',
      status: 'pending',
      eventId: 'evt-1',
    });
    mockSubscribe.mockImplementation((_orderId, handlers) => {
      capturedHandlers = handlers;
      return jest.fn();
    });

    render(<CatalogList />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);
    fireEvent.change(screen.getByLabelText(/Email:/i), { target: { value: 'fail@example.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => expect(mockSubscribe).toHaveBeenCalled());

    act(() => {
      capturedHandlers?.onUpdate({
        eventId: 'evt-3',
        orderId: 'order-999',
        productId: 'p1',
        quantity: 1,
        status: 'cancelled',
        reason: 'Payment declined',
        timestamp: new Date().toISOString(),
      });
    });

    expect(
      screen.getByText('Order order-999 cancelled: Payment declined. Stock restored.'),
    ).toBeInTheDocument();
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  it('should show error banner if createOrder fails and not decrement stock', async () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });
    mockCreateOrder.mockRejectedValue(new Error('Insufficient stock'));

    render(<CatalogList />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);
    fireEvent.change(screen.getByLabelText(/Email:/i), { target: { value: 'a@b.com' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    await waitFor(() => {
      expect(screen.getByText('Insufficient stock')).toBeInTheDocument();
    });
    expect(mockDecrementStock).not.toHaveBeenCalled();
  });

  it('should validate email is required before submitting', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    render(<CatalogList />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(mockCreateOrder).not.toHaveBeenCalled();
  });

  it('should close modal on Cancel and close notification banner on close click', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    render(<CatalogList />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);
    expect(screen.getByText('Enter your email')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Enter your email')).not.toBeInTheDocument();

    // Trigger validation error banner and dismiss it
    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    expect(screen.getByText('Email is required.')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Close'));
    expect(screen.queryByText('Email is required.')).not.toBeInTheDocument();
  });

  it('should clamp quantity to availableStock when user enters a larger number', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    render(<CatalogList />);

    const qtyInputs = screen.getAllByLabelText(/Qty:/i) as HTMLInputElement[];
    fireEvent.change(qtyInputs[0], { target: { value: '99' } });
    expect(qtyInputs[0].value).toBe('8');
  });

  it('should reject quantity less than or equal to 0', () => {
    mockUseProducts.mockReturnValue({
      products: sampleProducts,
      loading: false,
      error: null,
      refetch: mockRefetch,
      decrementStock: mockDecrementStock,
    });

    render(<CatalogList />);

    const qtyInputs = screen.getAllByLabelText(/Qty:/i);
    fireEvent.change(qtyInputs[0], { target: { value: '0' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Buy' })[0]);

    expect(screen.getByText('Quantity must be at least 1.')).toBeInTheDocument();
  });
});
