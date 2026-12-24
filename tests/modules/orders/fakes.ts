import type {
  OrderLine,
  OrderRecord,
} from "@/modules/orders/application/dtos/order-details.dto";
import type {
  CustomerChoice,
  ItemChoice,
  LocationChoice,
  OrderInput,
} from "@/modules/orders/application/dtos/order-form.dto";
import type { AvailableStockReader } from "@/modules/orders/application/ports/available-stock.reader";
import type { OrderRepository } from "@/modules/orders/application/ports/order.repository";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";
import type { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import { planSupply, type Supply } from "@/modules/orders/domain/order-supply";
import type { OrderStatus } from "@/modules/orders/domain/order-status";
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

const tenOfEach = {
  [mediumTshirt.variantId]: 10,
  [smallTshirt.variantId]: 10,
  [belt.variantId]: 10,
};

// How many of each item every location can still promise.
export class InMemoryStock implements AvailableStockReader {
  readonly atWarehouse: Record<string, number> = { ...tenOfEach };
  readonly atShop: Record<string, number> = { ...tenOfEach };

  at(locationId: string) {
    return locationId === shop.id ? this.atShop : this.atWarehouse;
  }

  async findAvailable() {
    return [
      { ...shop, available: { ...this.atShop } },
      { ...warehouse, available: { ...this.atWarehouse } },
    ];
  }
}

// Keeps orders in memory instead of a database. Like the database, it sets stock aside when an
// order is confirmed, wherever it is, and frees it when the order is cancelled.
export class InMemoryOrderRepository implements OrderRepository {
  readonly records: OrderRecord[] = [];
  private readonly stock: InMemoryStock;

  constructor(stock = new InMemoryStock()) {
    this.stock = stock;
  }

  async findAll(customerId?: string) {
    return this.records
      .filter(({ customer }) => !customerId || customer.id === customerId)
      .map(({ customer, ...order }) => ({
        ...order,
        customerName: customer.name,
        sendingLocationName: order.sendingLocation.name,
        confirmedAt:
          order.history.find(({ step }) => step === "confirmed")?.at ?? null,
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

  async confirm(id: string, version: number) {
    const index = this.records.findIndex((order) => order.id === id);
    const order = this.records[index];
    if (order.version !== version) throw new ConflictError();

    this.records[index] = {
      ...this.supply(
        order,
        planSupply(
          order.lines,
          order.sendingLocation.id,
          await this.stock.findAvailable(),
        ),
      ),
      version: version + 1,
      status: "confirmed",
      history: [
        {
          step: "confirmed",
          by: "Priya Shah",
          at: new Date("2026-12-24T12:30:00Z"),
        },
      ],
    };
  }

  async changeStatus(id: string, version: number, status: OrderStatus) {
    const index = this.records.findIndex((order) => order.id === id);
    const order = this.records[index];
    if (order.version !== version) throw new ConflictError();

    if (status === "cancelled") {
      for (const {
        variantId,
        reservedQuantity,
        missingQuantity,
      } of order.lines) {
        this.stock.at(order.sendingLocation.id)[variantId] +=
          reservedQuantity - missingQuantity;
      }
    }
    this.records[index] = {
      ...order,
      version: version + 1,
      status,
      history: [
        ...order.history,
        { step: status, by: "Tom Baker", at: new Date("2026-12-24T13:00:00Z") },
      ],
    };
  }

  async reportMissing(
    id: string,
    version: number,
    missing: { variantId: string; quantity: number }[],
  ) {
    this.changeLines(id, version, (line) => ({
      ...line,
      missingQuantity:
        missing.find(({ variantId }) => variantId === line.variantId)
          ?.quantity ?? 0,
    }));
  }

  async replaceMissing(id: string, version: number, supplies: Supply[]) {
    this.changeLines(id, version, (line) => ({
      ...line,
      reservedQuantity: line.reservedQuantity - line.missingQuantity,
      missingQuantity: 0,
    }));
    const index = this.records.findIndex((order) => order.id === id);
    this.records[index] = this.supply(this.records[index], supplies);
  }

  // What happens when some of an order's transfers arrive.
  arrive(id: string, variantId: string, sent: number, received: number) {
    const { version } = this.records.find((order) => order.id === id)!;

    this.changeLines(id, version, (line) =>
      line.variantId === variantId
        ? {
            ...line,
            comingQuantity: line.comingQuantity - sent,
            reservedQuantity: line.reservedQuantity + received,
          }
        : line,
    );
  }

  private changeLines(
    id: string,
    version: number,
    change: (line: OrderLine) => OrderLine,
  ) {
    const index = this.records.findIndex((order) => order.id === id);
    const order = this.records[index];
    if (order.version !== version) throw new ConflictError();

    this.records[index] = {
      ...order,
      version: version + 1,
      lines: order.lines.map(change),
    };
  }

  // Takes the items off what each location can promise.
  private supply(order: OrderRecord, supplies: Supply[]): OrderRecord {
    const lines = order.lines.map((line) => ({ ...line }));

    for (const { variantId, fromLocationId, quantity } of supplies) {
      const line = lines.find((item) => item.variantId === variantId)!;
      this.stock.at(fromLocationId)[variantId] -= quantity;
      if (fromLocationId === order.sendingLocation.id) {
        line.reservedQuantity += quantity;
      } else {
        line.comingQuantity += quantity;
      }
    }

    return { ...order, lines };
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
        reservedQuantity: 0,
        missingQuantity: 0,
        comingQuantity: 0,
      })),
      createdBy: "Priya Shah",
      createdAt: new Date("2026-12-24T12:00:00Z"),
      history: [],
      transfers: [],
    };
  }
}
