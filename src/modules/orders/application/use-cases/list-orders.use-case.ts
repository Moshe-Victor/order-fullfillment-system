import type { OrderSummary } from "@/modules/orders/application/dtos/order-summary.dto";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import { summariseOrder } from "@/modules/orders/application/summarise-order";

export interface ListOrdersDependencies {
  orderRepository: OrderRepository;
}

// Lists orders with their totals, newest first. Give a customer's id to see only their orders.
export class ListOrdersUseCase {
  private readonly orderRepository: OrderRepository;

  constructor({ orderRepository }: ListOrdersDependencies) {
    this.orderRepository = orderRepository;
  }

  async execute(customerId?: string): Promise<OrderSummary[]> {
    const orders = await this.orderRepository.findAll(customerId);

    return orders.map(summariseOrder);
  }
}
