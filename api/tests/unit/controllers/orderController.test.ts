import { Request, Response, NextFunction } from 'express';
import { streamOrderEvents } from '../../../src/controllers/orderController';
import { queryBus, orderEventsService } from '../../../src/container';
import { OrderStatusUpdateEvent } from '../../../src/types/events';

jest.mock('../../../src/container', () => ({
  commandBus: { execute: jest.fn() },
  queryBus: { execute: jest.fn() },
  orderEventsService: {
    subscribe: jest.fn(),
  },
}));

describe('orderController.streamOrderEvents', () => {
  let req: Partial<Request>;
  let res: Partial<Response>;
  let next: NextFunction;
  let closeHandler: (() => void) | undefined;

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    closeHandler = undefined;

    req = {
      params: { id: 'order-1' },
      on: jest.fn((event: string, cb: () => void) => {
        if (event === 'close') closeHandler = cb;
        return req as Request;
      }),
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      setHeader: jest.fn(),
      flushHeaders: jest.fn(),
      write: jest.fn(),
      end: jest.fn(),
    };

    next = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns 404 when order does not exist', async () => {
    (queryBus.execute as jest.Mock).mockResolvedValue(null);

    await streamOrderEvents(req as Request, res as Response, next);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({
      error: 'Order not found',
      code: 'ORDER_NOT_FOUND',
    });
  });

  it('emits immediately and closes when order is already completed', async () => {
    const updatedAt = new Date('2026-01-01T00:00:00.000Z');
    (queryBus.execute as jest.Mock).mockResolvedValue({
      id: 'order-1',
      productId: 'prod-1',
      quantity: 2,
      status: 'completed',
      eventId: 'evt-1',
      updatedAt,
    });

    await streamOrderEvents(req as Request, res as Response, next);

    expect(res.setHeader).toHaveBeenCalledWith('Content-Type', 'text/event-stream');
    expect(res.write).toHaveBeenCalledWith(
      expect.stringContaining('event: order.status\ndata: '),
    );
    expect(res.write).toHaveBeenCalledWith(expect.stringContaining('"status":"completed"'));
    expect(res.end).toHaveBeenCalledTimes(1);
    expect(orderEventsService.subscribe).not.toHaveBeenCalled();
  });

  it('subscribes when order is pending, emits on update, and cleans up', async () => {
    (queryBus.execute as jest.Mock).mockResolvedValue({
      id: 'order-1',
      productId: 'prod-1',
      quantity: 1,
      status: 'pending',
      eventId: 'evt-1',
      updatedAt: new Date(),
    });

    const mockUnsubscribe = jest.fn();
    let capturedListener: ((event: OrderStatusUpdateEvent) => void) | undefined;
    (orderEventsService.subscribe as jest.Mock).mockImplementation((_id, listener) => {
      capturedListener = listener;
      return mockUnsubscribe;
    });

    await streamOrderEvents(req as Request, res as Response, next);

    expect(orderEventsService.subscribe).toHaveBeenCalledWith('order-1', expect.any(Function));

    // Heartbeat fires after 25s
    jest.advanceTimersByTime(25000);
    expect(res.write).toHaveBeenCalledWith(': keepalive\n\n');

    // Emit status update
    const update: OrderStatusUpdateEvent = {
      eventId: 'evt-2',
      orderId: 'order-1',
      productId: 'prod-1',
      quantity: 1,
      status: 'cancelled',
      reason: 'Declined',
      timestamp: '2026-01-01T00:00:01.000Z',
    };
    capturedListener?.(update);

    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
    expect(res.write).toHaveBeenCalledWith(`event: order.status\ndata: ${JSON.stringify(update)}\n\n`);
    expect(res.end).toHaveBeenCalledTimes(1);

    // Close handler also invokes cleanup safely
    closeHandler?.();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(2);
  });
});
