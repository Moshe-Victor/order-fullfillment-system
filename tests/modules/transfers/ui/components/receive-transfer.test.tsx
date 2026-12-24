import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import {
  ReceiveTransfer,
  type ReceiveTransferState,
} from "@/modules/transfers/ui/components/receive-transfer";

import { tshirt } from "../../fakes";

test("the count starts empty, and is sent and kept", async () => {
  const action = vi.fn(async (): Promise<ReceiveTransferState> => ({
    error: "Someone else got there first.",
  }));
  render(
    <ReceiveTransfer
      lines={[{ ...tshirt, quantity: 5, receivedQuantity: null }]}
      locationName="High Street Shop"
      action={action}
    />,
  );
  const count = screen.getByLabelText(
    "How many arrived of Classic T-shirt, Blue, M",
  );
  expect(count).toHaveValue(null);

  fireEvent.change(count, { target: { value: "4" } });
  fireEvent.click(screen.getByRole("button", { name: "Mark as received" }));

  await waitFor(() =>
    expect(action).toHaveBeenCalledWith({}, [
      { variantId: tshirt.variantId, quantity: 4 },
    ]),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent("got there first");
  expect(count).toHaveValue(4);
});
