import { orderApi } from '../orderApi';
import { httpClient } from '../../../../shared/api/httpClient';
import { CartItem } from '../../domain/types';

jest.mock('../../../../shared/api/httpClient');

describe('orderApi', () => {
  const lamp: CartItem = {
    product: { id: 'p1', name: 'Lamp', description: 'LED', price: 25, availableStock: 5 },
    quantity: 2,
  };
  const keyboard: CartItem = {
    product: { id: 'p2', name: 'Keyboard', description: 'Clicky', price: 100, availableStock: 3 },
    quantity: 1,
  };

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('maps cart items to the request DTO and returns a domain PlacedOrder', async () => {
    (httpClient.post as jest.Mock).mockResolvedValue({
      message: 'Order accepted',
      orderId: 'order-1',
      status: 'pending',
      eventId: 'evt-1',
    });

    const result = await orderApi.createOrder([lamp, keyboard], 'test@example.com');

    expect(httpClient.post).toHaveBeenCalledWith('/orders', {
      items: [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 1 },
      ],
      customerEmail: 'test@example.com',
    });
    expect(result).toEqual({ orderId: 'order-1', message: 'Order accepted' });
  });

  it('subscribes to SSE order.status events and maps them to domain OrderOutcome', () => {
    const listeners: Record<string, (e: MessageEvent) => void> = {};
    const mockClose = jest.fn();
    const mockEventSourceInstance = {
      addEventListener: jest.fn((event: string, cb: (e: MessageEvent) => void) => {
        listeners[event] = cb;
      }),
      close: mockClose,
      onerror: null as (() => void) | null,
    };

    const OriginalEventSource = global.EventSource;
    global.EventSource = jest.fn(() => mockEventSourceInstance) as unknown as typeof EventSource;

    try {
      const onUpdate = jest.fn();
      const onError = jest.fn();
      const unsubscribe = orderApi.subscribeToOrderEvents('order-42', { onUpdate, onError });

      expect(global.EventSource).toHaveBeenCalledWith(
        'http://localhost:3000/orders/order-42/events',
      );

      listeners['order.status']({
        data: JSON.stringify({
          eventId: 'evt-2',
          orderId: 'order-42',
          items: [{ productId: 'p1', quantity: 1 }],
          status: 'cancelled',
          reason: 'Payment declined',
          timestamp: '2026-01-01T00:00:00.000Z',
        }),
      } as MessageEvent);

      expect(onUpdate).toHaveBeenCalledWith({
        orderId: 'order-42',
        status: 'cancelled',
        reason: 'Payment declined',
      });
      expect(mockClose).toHaveBeenCalled();

      unsubscribe();
      expect(mockClose).toHaveBeenCalledTimes(2);

      // Invalid JSON and transport errors are reported through onError
      listeners['order.status']({ data: 'not-json' } as MessageEvent);
      expect(onError).toHaveBeenCalledTimes(1);

      mockEventSourceInstance.onerror?.();
      expect(onError).toHaveBeenCalledTimes(2);
    } finally {
      global.EventSource = OriginalEventSource;
    }
  });
});
