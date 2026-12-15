import { Request, Response, NextFunction } from 'express';
import { createOrder, streamOrderEvents } from '../../../src/controllers/orderController';
import { commandBus, queryBus, orderEventsService } from '../../../src/container';
import { CreateOrderCommand } from '../../../src/application/commands/createOrder.command';
import { OrderStatusUpdateEvent } from '../../../src/types/events';

jest.mock('../../../src/container', () => ({
  commandBus: { execute: jest.fn() },
  queryBus: { execute: jest.fn() },
  orderEventsService: {
    subscribe: jest.fn(),
  },
}));

describe('orderController.createOrder', () => {
  it('dispatches CreateOrderCommand with items and customerEmail and returns 202', async () => {
    const req = {
      body: {
        items: [
          { productId: 'prod-1', quantity: 2 },
          { productId: 'prod-2', quantity: 1 },
        ],
        customerEmail: 'buyer@example.com',
      },
    } as Partial<Request>;
    const res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    } as Partial<Response>;
    const next = jest.fn();

    (commandBus.execute as jest.Mock).mockResolvedValue({
      order: { id: 'order-99', status: 'pending' },
      eventId: 'evt-99',
    });

    await createOrder(req as Request, res as Response, next);

    expect(commandBus.execute).toHaveBeenCalledWith(
      expect.any(CreateOrderCommand),
    );
    const dispatched = (commandBus.execute as jest.Mock).mock.calls[0][0] as CreateOrderCommand;
    expect(dispatched.items).toEqual([
      { productId: 'prod-1', quantity: 2 },
      { productId: 'prod-2', quantity: 1 },
    ]);
    expect(dispatched.customerEmail).toBe('buyer@example.com');
    expect(res.status).toHaveBeenCalledWith(202);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Order accepted. Payment is being processed.',
      orderId: 'order-99',
      status: 'pending',
      eventId: 'evt-99',
    });
  });
});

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
      items: [{ productId: 'prod-1', quantity: 2 }],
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
    expect(res.write).toHaveBeenCalledWith(expect.stringContaining('"items":[{"productId":"prod-1","quantity":2}]'));
    expect(res.end).toHaveBeenCalledTimes(1);
    expect(orderEventsService.subscribe).not.toHaveBeenCalled();
  });

  it('subscribes when order is pending, emits on update, and cleans up', async () => {
    (queryBus.execute as jest.Mock).mockResolvedValue({
      id: 'order-1',
      items: [{ productId: 'prod-1', quantity: 1 }],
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
      items: [{ productId: 'prod-1', quantity: 1 }],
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
