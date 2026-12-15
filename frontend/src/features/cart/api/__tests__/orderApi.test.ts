import { orderApi } from '../orderApi';
import { httpClient } from '../../../../shared/api/httpClient';

jest.mock('../../../../shared/api/httpClient');

describe('orderApi', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should POST multi-item order payload to /orders when createOrder is called', async () => {
    const response = {
      message: 'Order accepted',
      orderId: 'order-1',
      status: 'pending',
      eventId: 'evt-1',
    };
    (httpClient.post as jest.Mock).mockResolvedValue(response);

    const payload = {
      items: [
        { productId: 'p1', quantity: 2 },
        { productId: 'p2', quantity: 1 },
      ],
      customerEmail: 'test@example.com',
    };

    const result = await orderApi.createOrder(payload);

    expect(httpClient.post).toHaveBeenCalledWith('/orders', payload);
    expect(result).toEqual(response);
  });

  it('should subscribe to SSE order.status events and close on update or cleanup', () => {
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

      expect(global.EventSource).toHaveBeenCalledWith('http://localhost:3000/orders/order-42/events');

      const payload = {
        eventId: 'evt-2',
        orderId: 'order-42',
        items: [{ productId: 'p1', quantity: 1 }],
        status: 'completed',
        timestamp: '2026-01-01T00:00:00.000Z',
      };
      listeners['order.status']({ data: JSON.stringify(payload) } as MessageEvent);

      expect(onUpdate).toHaveBeenCalledWith(payload);
      expect(mockClose).toHaveBeenCalled();

      unsubscribe();
      expect(mockClose).toHaveBeenCalledTimes(2);

      // Trigger invalid JSON and onerror
      listeners['order.status']({ data: 'not-json' } as MessageEvent);
      expect(onError).toHaveBeenCalledTimes(1);

      mockEventSourceInstance.onerror?.();
      expect(onError).toHaveBeenCalledTimes(2);
    } finally {
      global.EventSource = OriginalEventSource;
    }
  });
});
