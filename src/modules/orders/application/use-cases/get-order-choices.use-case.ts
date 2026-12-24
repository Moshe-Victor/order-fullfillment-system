import { compareItems } from "@/modules/orders/application/compare-items";
import type { OrderChoices } from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";

export interface GetOrderChoicesDependencies {
  orderChoicesReader: OrderChoicesReader;
}

// Lists the customers, locations and items that the order form offers, each in a sensible order.
export class GetOrderChoicesUseCase {
  private readonly orderChoicesReader: OrderChoicesReader;

  constructor({ orderChoicesReader }: GetOrderChoicesDependencies) {
    this.orderChoicesReader = orderChoicesReader;
  }

  async execute(): Promise<OrderChoices> {
    const [customers, locations, items] = await Promise.all([
      this.orderChoicesReader.findCustomers(),
      this.orderChoicesReader.findLocations(),
      this.orderChoicesReader.findItems(),
    ]);

    return {
      customers: [...customers].sort((a, b) =>
        a.name.localeCompare(b.name, "en-GB"),
      ),
      locations: [...locations].sort(
        (a, b) =>
          Number(a.kind === "shop") - Number(b.kind === "shop") ||
          a.name.localeCompare(b.name, "en-GB"),
      ),
      items: [...items].sort(compareItems),
    };
  }
}
