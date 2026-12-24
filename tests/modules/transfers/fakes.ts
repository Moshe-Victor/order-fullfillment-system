import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type {
  ItemChoice,
  LocationChoice,
  TransferInput,
} from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import type { TransferChoicesReader } from "@/modules/transfers/application/ports/transfer-choices.reader";
import type { TransferRequest } from "@/modules/transfers/domain/entities/transfer-request.entity";
import {
  type CountedItem,
  countMissing,
} from "@/modules/transfers/domain/transfer-count";
import type { TransferStep } from "@/modules/transfers/domain/transfer-status";

export const transferId = "70000000-0000-4000-8000-000000000001";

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

export const tshirt: ItemChoice = {
  variantId: "30000000-0000-4000-8000-000000000001",
  productName: "Classic T-shirt",
  colour: "Blue",
  size: "M",
  code: "TSH-001-BLU-M",
  available: { [warehouse.id]: 10, [shop.id]: 3 },
};
export const belt: ItemChoice = {
  variantId: "30000000-0000-4000-8000-000000000003",
  productName: "Plaited Belt",
  colour: "Brown",
  size: "L",
  code: "BEL-008-BRN-L",
  available: { [warehouse.id]: 10, [shop.id]: 3 },
};

export const transferInput: TransferInput = {
  fromLocationId: warehouse.id,
  toLocationId: shop.id,
  reason: "shop-running-low",
  items: [{ variantId: tshirt.variantId, quantity: 5 }],
};

interface Numbers {
  onHand: number;
  reserved: number;
  requested: number;
  inTransit: number;
}

// Keeps transfers and stock in memory instead of a database, and moves the stock like it does.
// Every location starts with 10 of everything in the warehouse, and 3 in the shop.
export class InMemoryTransfers
  implements TransferRepository, TransferChoicesReader
{
  readonly records: TransferDetails[] = [];
  private readonly stock = new Map<string, Numbers>();

  stockOf(variantId: string, locationId: string): Numbers {
    const key = `${variantId} ${locationId}`;
    const numbers = this.stock.get(key) ?? {
      onHand: locationId === warehouse.id ? 10 : 3,
      reserved: 0,
      requested: 0,
      inTransit: 0,
    };
    this.stock.set(key, numbers);

    return numbers;
  }

  async findLocations() {
    return [shop, warehouse];
  }

  async findItems() {
    return [belt, tshirt];
  }

  async findAvailable(locationId: string, variantIds: string[]) {
    return Object.fromEntries(
      variantIds.map((id) => {
        const { onHand, reserved } = this.stockOf(id, locationId);
        return [id, onHand - reserved];
      }),
    );
  }

  async findAll() {
    return this.records.map((record) => ({
      ...record,
      orderNumber: record.order?.number ?? null,
      fromName: record.from.name,
      toName: record.to.name,
      itemCount: record.lines.reduce((sum, line) => sum + line.quantity, 0),
      missingCount: countMissing(record.lines),
      requestedAt: record.history[0].at,
    }));
  }

  async findById(id: string) {
    return this.records.find((record) => record.id === id) ?? null;
  }

  async add(request: TransferRequest) {
    this.records.push({
      id: request.id,
      number: this.records.length + 1,
      status: "requested",
      reason: request.reason,
      from: [warehouse, shop].find(({ id }) => id === request.fromLocationId)!,
      to: [warehouse, shop].find(({ id }) => id === request.toLocationId)!,
      order: null,
      needsCheck: false,
      lines: request.items.map(({ variantId, quantity }) => ({
        ...[tshirt, belt].find((item) => item.variantId === variantId)!,
        quantity,
        receivedQuantity: null,
      })),
      history: [],
    });
    this.move(request.id, "requested", ({ quantity }, from, to) => {
      from.reserved += quantity;
      to.requested += quantity;
    });
  }

  async send(id: string) {
    this.move(id, "sent", ({ quantity }, from, to) => {
      from.reserved -= quantity;
      from.onHand -= quantity;
      to.requested -= quantity;
      to.inTransit += quantity;
    });
  }

  async cancel(id: string) {
    this.move(id, "cancelled", ({ quantity }, from, to) => {
      from.reserved -= quantity;
      to.requested -= quantity;
    });
  }

  async receive(id: string, counted: CountedItem[]) {
    this.move(id, "received", (line, _from, to) => {
      line.receivedQuantity = counted.find(
        ({ variantId }) => variantId === line.variantId,
      )!.quantity;
      to.inTransit -= line.quantity;
      to.onHand += line.receivedQuantity;
    });
    const record = this.records.find((transfer) => transfer.id === id)!;
    record.needsCheck = countMissing(record.lines) > 0;
  }

  async markChecked(id: string) {
    this.move(id, "checked", () => {});
    this.records.find((transfer) => transfer.id === id)!.needsCheck = false;
  }

  private move(
    id: string,
    step: TransferStep,
    change: (
      line: TransferDetails["lines"][number],
      from: Numbers,
      to: Numbers,
    ) => void,
  ) {
    const record = this.records.find((transfer) => transfer.id === id)!;
    if (step !== "checked") record.status = step;
    record.history.push({
      step,
      by: "Tom Baker",
      at: new Date("2026-12-24T12:00:00Z"),
    });
    for (const line of record.lines) {
      change(
        line,
        this.stockOf(line.variantId, record.from.id),
        this.stockOf(line.variantId, record.to.id),
      );
    }
  }
}
