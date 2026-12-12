import { Request, Response, NextFunction } from 'express';
import { commandBus, queryBus, orderEventsService } from '../container';
import { CreateOrderCommand } from '../application/commands/createOrder.command';
import { CreateOrderResult } from '../application/commands/createOrder.handler';
import { GetOrderByIdQuery } from '../application/queries/getOrderById.query';
import { OrderViewData } from '../ports/orderRepository.port';
import { OrderStatusUpdateEvent } from '../types/events';

export async function createOrder(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const command = new CreateOrderCommand(
      req.body.productId,
      req.body.quantity,
      req.body.customerEmail,
    );
    const { order, eventId } = await commandBus.execute<CreateOrderResult>(command);

    // 202 Accepted: stock is reserved, payment processing is asynchronous
    res.status(202).json({
      message: 'Order accepted. Payment is being processed.',
      orderId: order.id,
      status: order.status,
      eventId,
    });
  } catch (err) {
    next(err);
  }
}

export async function getOrder(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = new GetOrderByIdQuery(req.params.id);
    const order = await queryBus.execute<OrderViewData | null>(query);
    if (!order) {
      res.status(404).json({ error: 'Order not found', code: 'ORDER_NOT_FOUND' });
      return;
    }
    res.json(order);
  } catch (err) {
    next(err);
  }
}

export async function streamOrderEvents(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const orderId = req.params.id;
    const order = await queryBus.execute<OrderViewData | null>(new GetOrderByIdQuery(orderId));
    if (!order) {
      res.status(404).json({ error: 'Order not found', code: 'ORDER_NOT_FOUND' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const sendAndClose = (payload: OrderStatusUpdateEvent): void => {
      res.write(`event: order.status\ndata: ${JSON.stringify(payload)}\n\n`);
      res.end();
    };

    // If the worker already finalised this order before SSE connected, emit immediately
    if (order.status === 'completed' || order.status === 'cancelled') {
      sendAndClose({
        eventId: order.eventId,
        orderId: order.id,
        productId: order.productId,
        quantity: order.quantity,
        status: order.status,
        timestamp: order.updatedAt instanceof Date ? order.updatedAt.toISOString() : String(order.updatedAt),
      });
      return;
    }

    const heartbeat = setInterval(() => {
      res.write(': keepalive\n\n');
    }, 25000);

    let unsubscribe = (): void => {};

    const cleanup = (): void => {
      clearInterval(heartbeat);
      unsubscribe();
    };

    unsubscribe = orderEventsService.subscribe(orderId, (event) => {
      cleanup();
      sendAndClose(event);
    });

    req.on('close', cleanup);
  } catch (err) {
    next(err);
  }
}
