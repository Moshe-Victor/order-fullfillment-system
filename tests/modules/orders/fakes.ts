import type { OrderRecord } from "@/modules/orders/application/dtos/order-details.dto";
import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
  OrderInput,
} from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

export const orderId = "60000000-0000-4000-8000-000000000001";

export const warehouse: LocationChoice = {
  id: "10000000-0000-4000-8000-000000000001",
  name: "Main Warehouse",
  kind: "warehouse",
};
export const shop: LocationChoice = {
  id: "10000000-0000-4000-8000-000000000002",
  name: "High Street Shop",
  kind: "shop",
};

export const amelia: CustomerChoice = {
  id: "50000000-0000-4000-8000-000000000001",
  name: "Amelia Wright",
  email: "amelia@example.com",
  phone: "",
  address: {
    line1: "1 Mill Lane",
    line2: "",
    town: "Leeds",
    postcode: "LS1 1CV",
  },
};
export const ben: CustomerChoice = {
  id: "50000000-0000-4000-8000-000000000002",
  name: "Ben Carter",
  email: "ben@example.com",
  phone: "",
  address: null,
};

export const mediumTshirt: ItemChoice = {
  variantId: "30000000-0000-4000-8000-000000000001",
  productName: "Classic T-shirt",
  colour: "Blue",
  size: "M",
  code: "TSH-001-BLU-M",
  unitPricePence: 1400,
};
export const smallTshirt: ItemChoice = {
  ...mediumTshirt,
  variantId: "30000000-0000-4000-8000-000000000002",
  size: "S",
  code: "TSH-001-BLU-S",
};
export const belt: ItemChoice = {
  variantId: "30000000-0000-4000-8000-000000000003",
  productName: "Plaited Belt",
  colour: "Brown",
  size: "L",
  code: "BEL-008-BRN-L",
  unitPricePence: 1850,
};

export const deliveryInput: OrderInput = {
  customerId: amelia.id,
  method: "delivery",
  sendingLocationId: warehouse.id,
  address: {
    line1: "1 Mill Lane",
    line2: "",
    town: "Leeds",
    postcode: "ls1 1cv",
  },
  items: [{ variantId: mediumTshirt.variantId, quantity: 2 }],
};

// Offers the same few customers, locations and items every time, deliberately out of order.
export const orderChoicesReader: OrderChoicesReader = {
  findCustomers: async () => [ben, amelia],
  findLocations: async () => [shop, warehouse],
  findItems: async () => [belt, mediumTshirt, smallTshirt],
};

// Keeps orders in memory instead of a database.
export class InMemoryOrderRepository implements OrderRepository {
  readonly records: OrderRecord[] = [];

  async findAll(customerId?: string) {
    return this.records
      .filter(({ customer }) => !customerId || customer.id === customerId)
      .map(({ customer, ...order }) => ({
        ...order,
        customerName: customer.name,
      }));
  }

  async findById(id: string) {
    return this.records.find((order) => order.id === id) ?? null;
  }

  async add(order: DraftOrder) {
    this.records.push(this.toRecord(order, 1001 + this.records.length, 1));
  }

  async save(order: DraftOrder, version: number) {
    const index = this.records.findIndex(({ id }) => id === order.id);
    if (this.records[index].version !== version) throw new ConflictError();

    this.records[index] = this.toRecord(
      order,
      this.records[index].number,
      version + 1,
    );
  }

  private toRecord(
    order: DraftOrder,
    number: number,
    version: number,
  ): OrderRecord {
    const customer = order.customerId === amelia.id ? amelia : ben;

    return {
      id: order.id,
      number,
      version,
      status: "draft",
      customer,
      method: order.method,
      sendingLocation: order.sendingLocationId === shop.id ? shop : warehouse,
      address: order.address,
      lines: order.items.map(({ variantId, quantity }) => ({
        ...[belt, mediumTshirt, smallTshirt].find(
          (item) => item.variantId === variantId,
        )!,
        quantity,
      })),
      createdBy: "Priya Shah",
      createdAt: new Date("2026-12-24T12:00:00Z"),
    };
  }
}
