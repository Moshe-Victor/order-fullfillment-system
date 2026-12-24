import { describe, expect, test } from "vitest";

import {
  countByStatus,
  sumConfirmed,
} from "@/modules/orders/domain/order-overview";
import type { OrderStatus } from "@/modules/orders/domain/order-status";

test("counts the orders at each status, with 0 for the ones that have none", () => {
  expect(
    countByStatus([
      { status: "draft" },
      { status: "picking" },
      { status: "draft" },
    ]),
  ).toEqual({
    draft: 2,
    confirmed: 0,
    picking: 1,
    packed: 0,
    dispatched: 0,
    delivered: 0,
    cancelled: 0,
  });
});

describe("the value of confirmed orders", () => {
  const now = new Date("2026-12-24T15:00:00Z");

  function order(
    confirmedAt: string | null,
    totalPence = 1000,
    status: OrderStatus = "confirmed",
  ) {
    return {
      status,
      totalPence,
      confirmedAt: confirmedAt === null ? null : new Date(confirmedAt),
    };
  }

  test("today starts at midnight", () => {
    const orders = [
      order("2026-12-24T00:00:00Z", 1000),
      order("2026-12-24T14:59:00Z", 295),
      order("2026-12-23T23:59:59Z", 5000),
    ];

    expect(sumConfirmed(orders, 1, now)).toEqual({
      orderCount: 2,
      totalPence: 1295,
    });
  });

  test("the last 7 days are today and the six before it", () => {
    const orders = [
      order("2026-12-24T10:00:00Z", 1),
      order("2026-12-18T00:00:00Z", 20),
      order("2026-12-17T23:59:59Z", 300),
    ];

    expect(sumConfirmed(orders, 7, now)).toEqual({
      orderCount: 2,
      totalPence: 21,
    });
  });

  test("an order still counts after it has moved on", () => {
    const orders = (
      ["confirmed", "picking", "packed", "dispatched", "delivered"] as const
    ).map((status) => order("2026-12-24T10:00:00Z", 100, status));

    expect(sumConfirmed(orders, 1, now)).toEqual({
      orderCount: 5,
      totalPence: 500,
    });
  });

  test("drafts and cancelled orders are left out", () => {
    const orders = [
      order(null, 1000, "draft"),
      order(null, 1000, "cancelled"),
      order("2026-12-24T10:00:00Z", 1000, "cancelled"),
    ];

    expect(sumConfirmed(orders, 7, now)).toEqual({
      orderCount: 0,
      totalPence: 0,
    });
  });
});
