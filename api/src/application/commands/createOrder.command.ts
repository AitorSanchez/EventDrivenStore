// ─────────────────────────────────────────────────────────────────────────────
// Command DTO: CreateOrderCommand
// Immutable data object representing the intent to place an order.
// ─────────────────────────────────────────────────────────────────────────────

import { Command } from '../bus/commandBus';
import { OrderItem } from '../../ports/orderRepository.port';

export class CreateOrderCommand implements Command {
  static readonly COMMAND_TYPE = 'CreateOrder';
  readonly type = CreateOrderCommand.COMMAND_TYPE;

  constructor(
    public readonly items: OrderItem[],
    public readonly customerEmail: string,
  ) {}
}
