import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import { TransfersInTransit } from "@/modules/transfers/ui/components/transfers-in-transit";

const transfer: TransferSummary = {
  id: "a",
  number: 1001,
  status: "sent",
  reason: "shop-running-low",
  orderNumber: null,
  fromName: "Main Warehouse",
  toName: "High Street Shop",
  itemCount: 5,
  missingCount: 0,
  needsCheck: false,
  requestedAt: new Date("2026-12-24T12:00:00Z"),
};

test("only lists transfers that have been sent and haven't arrived", () => {
  render(
    <TransfersInTransit
      transfers={[
        { ...transfer, id: "b", number: 1002, status: "requested" },
        transfer,
        { ...transfer, id: "c", number: 1003, status: "received" },
        { ...transfer, id: "d", number: 1004, status: "cancelled" },
      ]}
    />,
  );

  expect(screen.getByRole("listitem")).toHaveTextContent(
    "Transfer 1001Main Warehouse to High Street Shop5 items",
  );
});
