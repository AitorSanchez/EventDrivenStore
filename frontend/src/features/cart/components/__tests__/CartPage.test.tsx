import React, { useEffect } from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CartPage from '../CartPage';
import { CartProvider, useCart } from '../../context/CartContext';
import { Product } from '../../../catalog/domain/types';
import {
  CreateOrderResponse,
  OrderEventHandlers,
  orderApi,
} from '../../api/orderApi';

jest.mock('../../api/orderApi', () => ({
  orderApi: {
    createOrder: jest.fn(),
    subscribeToOrderEvents: jest.fn(),
  },
}));

const mockedCreateOrder = orderApi.createOrder as jest.MockedFunction<typeof orderApi.createOrder>;
const mockedSubscribe = orderApi.subscribeToOrderEvents as jest.MockedFunction<
  typeof orderApi.subscribeToOrderEvents
>;

const deskLamp: Product = {
  id: 'prod-1',
  name: 'Desk Lamp',
  description: 'LED lamp',
  price: 25.5,
  availableStock: 5,
};

const keyboard: Product = {
  id: 'prod-2',
  name: 'Mechanical Keyboard',
  description: 'Tactile switches',
  price: 100,
  availableStock: 3,
};

interface SeedItem {
  product: Product;
  quantity: number;
}

const CartSeeder: React.FC<{ initialItems: SeedItem[]; children: React.ReactNode }> = ({
  initialItems,
  children,
}): React.ReactElement => {
  const { addItem } = useCart();

  useEffect((): void => {
    initialItems.forEach((seed: SeedItem): void => {
      addItem(seed.product, seed.quantity);
    });
    // Seed once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <>{children}</>;
};

const renderCartPage = (initialItems: SeedItem[] = []): ReturnType<typeof render> => {
  return render(
    <CartProvider>
      <CartSeeder initialItems={initialItems}>
        <CartPage />
      </CartSeeder>
    </CartProvider>,
  );
};

describe('CartPage', () => {
  beforeEach((): void => {
    jest.clearAllMocks();
  });

  it('renders empty cart state when there are no items', (): void => {
    renderCartPage([]);

    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Shopping Cart/i })).not.toBeInTheDocument();
  });

  it('renders multiple items, calculates subtotals and total price, updates quantity, removes items, and clears cart', async (): Promise<void> => {
    renderCartPage([
      { product: deskLamp, quantity: 2 },
      { product: keyboard, quantity: 1 },
    ]);

    expect(await screen.findByRole('heading', { name: 'Shopping Cart (3 items)' })).toBeInTheDocument();
    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
    expect(screen.getByText('$25.50 each')).toBeInTheDocument();
    expect(screen.getByText('$51.00')).toBeInTheDocument();
    expect(screen.getByText('Mechanical Keyboard')).toBeInTheDocument();
    expect(screen.getByText('$100.00 each')).toBeInTheDocument();
    expect(screen.getByText('$151.00')).toBeInTheDocument();

    // Update Desk Lamp quantity from 2 to 3 -> subtotal $76.50, total $176.50 (4 items)
    const lampQtyInput = screen.getByLabelText('Quantity for Desk Lamp');
    fireEvent.change(lampQtyInput, { target: { value: '3' } });

    expect(screen.getByRole('heading', { name: 'Shopping Cart (4 items)' })).toBeInTheDocument();
    expect(screen.getByText('$76.50')).toBeInTheDocument();
    expect(screen.getByText('$176.50')).toBeInTheDocument();

    // Remove Mechanical Keyboard -> 3 items left, total $76.50
    fireEvent.click(screen.getByRole('button', { name: 'Remove Mechanical Keyboard' }));

    expect(screen.queryByText('Mechanical Keyboard')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Shopping Cart (3 items)' })).toBeInTheDocument();

    // Clear Cart -> empty state
    fireEvent.click(screen.getByRole('button', { name: 'Clear Cart' }));
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
  });

  it('validates customer email and shows an error banner when email is empty or whitespace', async (): Promise<void> => {
    renderCartPage([{ product: deskLamp, quantity: 1 }]);

    await screen.findByText('Desk Lamp');

    const emailInput = screen.getByPlaceholderText('you@example.com');
    fireEvent.change(emailInput, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(screen.getByText('Email is required.')).toBeInTheDocument();
    expect(mockedCreateOrder).not.toHaveBeenCalled();
    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
  });

  it('places a multi-item order, clears the cart while preserving notification banner, and updates on SSE completed event', async (): Promise<void> => {
    let capturedHandlers: OrderEventHandlers | undefined;
    const unsubscribeMock = jest.fn();

    mockedCreateOrder.mockResolvedValueOnce({
      message: 'Order queued for processing.',
      orderId: 'ord-101',
      status: 'pending',
      eventId: 'evt-101',
    });
    mockedSubscribe.mockImplementationOnce(
      (_orderId: string, handlers: OrderEventHandlers): (() => void) => {
        capturedHandlers = handlers;
        return unsubscribeMock;
      },
    );

    renderCartPage([
      { product: deskLamp, quantity: 2 },
      { product: keyboard, quantity: 1 },
    ]);

    await screen.findByRole('heading', { name: 'Shopping Cart (3 items)' });

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: '  buyer@example.com  ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    await waitFor((): void => {
      expect(mockedCreateOrder).toHaveBeenCalledWith({
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 1 },
        ],
        customerEmail: 'buyer@example.com',
      });
    });

    // Cart is now empty, AND the order-placed banner remains visible
    expect(screen.getByText('Your cart is empty.')).toBeInTheDocument();
    expect(
      screen.getByText('Order placed! ID: ord-101. Order queued for processing.'),
    ).toBeInTheDocument();
    expect(mockedSubscribe).toHaveBeenCalledWith('ord-101', expect.any(Object));

    // Simulate SSE order.status = 'completed'
    act((): void => {
      capturedHandlers?.onUpdate({
        eventId: 'evt-102',
        orderId: 'ord-101',
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 1 },
        ],
        status: 'completed',
        timestamp: '2026-12-15T17:40:00Z',
      });
    });

    expect(screen.getByText('Order ord-101 confirmed! Payment succeeded.')).toBeInTheDocument();
  });

  it('displays cancellation error banner on SSE cancelled event (with and without reason)', async (): Promise<void> => {
    let capturedHandlers: OrderEventHandlers | undefined;

    mockedCreateOrder.mockResolvedValue({
      message: 'Processing',
      orderId: 'ord-202',
      status: 'pending',
      eventId: 'evt-202',
    });
    mockedSubscribe.mockImplementation(
      (_orderId: string, handlers: OrderEventHandlers): (() => void) => {
        capturedHandlers = handlers;
        return jest.fn();
      },
    );

    renderCartPage([{ product: deskLamp, quantity: 1 }]);
    await screen.findByText('Desk Lamp');

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'cancel@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    await waitFor((): void => {
      expect(mockedSubscribe).toHaveBeenCalledTimes(1);
    });

    // Cancelled WITH reason
    act((): void => {
      capturedHandlers?.onUpdate({
        eventId: 'evt-cancel-1',
        orderId: 'ord-202',
        items: [{ productId: 'prod-1', quantity: 1 }],
        status: 'cancelled',
        reason: 'Payment declined',
        timestamp: '2026-12-15T17:41:00Z',
      });
    });

    expect(
      screen.getByText('Order ord-202 cancelled: Payment declined. Stock restored.'),
    ).toBeInTheDocument();

    // Cancelled WITHOUT reason
    act((): void => {
      capturedHandlers?.onUpdate({
        eventId: 'evt-cancel-2',
        orderId: 'ord-202',
        items: [{ productId: 'prod-1', quantity: 1 }],
        status: 'cancelled',
        timestamp: '2026-12-15T17:41:05Z',
      });
    });

    expect(screen.getByText('Order ord-202 cancelled. Stock restored.')).toBeInTheDocument();
  });

  it('handles SSE onError callback and cleans up active SSE subscriptions on unmount', async (): Promise<void> => {
    const handlersList: OrderEventHandlers[] = [];
    const unsubscribeFirst = jest.fn();
    const unsubscribeSecond = jest.fn();

    mockedCreateOrder
      .mockResolvedValueOnce({
        message: 'Queued',
        orderId: 'ord-err',
        status: 'pending',
        eventId: 'evt-1',
      })
      .mockResolvedValueOnce({
        message: 'Queued',
        orderId: 'ord-active',
        status: 'pending',
        eventId: 'evt-2',
      });

    mockedSubscribe
      .mockImplementationOnce((_id: string, handlers: OrderEventHandlers): (() => void) => {
        handlersList.push(handlers);
        return unsubscribeFirst;
      })
      .mockImplementationOnce((_id: string, handlers: OrderEventHandlers): (() => void) => {
        handlersList.push(handlers);
        return unsubscribeSecond;
      });

    // First render: trigger SSE onError and verify unmount doesn't call already-errored subscription
    const firstRender = renderCartPage([{ product: deskLamp, quantity: 1 }]);
    await screen.findByText('Desk Lamp');

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'sse@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    await waitFor((): void => {
      expect(handlersList).toHaveLength(1);
    });

    act((): void => {
      handlersList[0].onError?.();
    });

    firstRender.unmount();
    expect(unsubscribeFirst).not.toHaveBeenCalled();

    // Second render: keep SSE subscription active and verify unmount invokes unsubscribe
    const secondRender = renderCartPage([{ product: keyboard, quantity: 1 }]);
    await screen.findByText('Mechanical Keyboard');

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'active@example.com' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    await waitFor((): void => {
      expect(handlersList).toHaveLength(2);
    });

    secondRender.unmount();
    expect(unsubscribeSecond).toHaveBeenCalledTimes(1);
  });

  it('prevents duplicate submissions while in flight, keeps cart on API errors, and allows dismissing banner', async (): Promise<void> => {
    let rejectOrder!: (reason?: unknown) => void;
    mockedCreateOrder.mockImplementationOnce(
      (): Promise<CreateOrderResponse> =>
        new Promise<CreateOrderResponse>((_resolve, reject): void => {
          rejectOrder = reject;
        }),
    );

    const { container } = renderCartPage([{ product: deskLamp, quantity: 2 }]);
    await screen.findByText('Desk Lamp');

    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'error@example.com' },
    });

    const form = container.querySelector('form.cart-checkout-form') as HTMLFormElement;
    fireEvent.submit(form);

    // Button shows Placing Order… and is disabled while in flight
    const submitBtn = screen.getByRole('button', { name: 'Placing Order…' });
    expect(submitBtn).toBeDisabled();

    // Duplicate form submit while submitting is ignored by guard
    fireEvent.submit(form);
    expect(mockedCreateOrder).toHaveBeenCalledTimes(1);

    // Reject with an Error instance
    await act(async (): Promise<void> => {
      rejectOrder(new Error('Insufficient stock for Desk Lamp'));
    });

    expect(screen.getByText('Insufficient stock for Desk Lamp')).toBeInTheDocument();
    // Cart was NOT cleared
    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Place Order' })).not.toBeDisabled();

    // Dismiss the notification banner
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Insufficient stock for Desk Lamp')).not.toBeInTheDocument();

    // Also test non-Error rejection fallback message
    mockedCreateOrder.mockRejectedValueOnce('network down');
    fireEvent.click(screen.getByRole('button', { name: 'Place Order' }));

    expect(
      await screen.findByText('Failed to place order. Please try again later.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Desk Lamp')).toBeInTheDocument();
  });
});
