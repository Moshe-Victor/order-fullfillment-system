import { expect, test } from "vitest";

import { CancelTransferUseCase } from "@/modules/transfers/application/use-cases/cancel-transfer.use-case";
import { CheckMissingItemsUseCase } from "@/modules/transfers/application/use-cases/check-missing-items.use-case";
import { GetTransferUseCase } from "@/modules/transfers/application/use-cases/get-transfer.use-case";
import { GetTransferChoicesUseCase } from "@/modules/transfers/application/use-cases/get-transfer-choices.use-case";
import { ListTransfersUseCase } from "@/modules/transfers/application/use-cases/list-transfers.use-case";
import { ReceiveTransferUseCase } from "@/modules/transfers/application/use-cases/receive-transfer.use-case";
import { RequestTransferUseCase } from "@/modules/transfers/application/use-cases/request-transfer.use-case";
import { SendTransferUseCase } from "@/modules/transfers/application/use-cases/send-transfer.use-case";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/shared/domain/errors/domain.errors";

import {
  belt,
  InMemoryTransfers,
  shop,
  transferId,
  transferInput,
  tshirt,
  warehouse,
} from "../../fakes";

const { variantId } = tshirt;

function setUp() {
  const transfers = new InMemoryTransfers();
  const dependencies = {
    transferRepository: transfers,
    transferChoicesReader: transfers,
    idGenerator: { generate: () => transferId },
  };

  return {
    transfers,
    atWarehouse: () => transfers.stockOf(variantId, warehouse.id),
    atShop: () => transfers.stockOf(variantId, shop.id),
    list: new ListTransfersUseCase(dependencies),
    get: new GetTransferUseCase(dependencies),
    getChoices: new GetTransferChoicesUseCase(dependencies),
    request: new RequestTransferUseCase(dependencies),
    send: new SendTransferUseCase(dependencies),
    receive: new ReceiveTransferUseCase(dependencies),
    cancel: new CancelTransferUseCase(dependencies),
    checkMissing: new CheckMissingItemsUseCase(dependencies),
  };
}

test("5 items move from the warehouse to a shop, one step at a time", async () => {
  const { atWarehouse, atShop, get, request, send, receive } = setUp();

  await request.execute(transferInput);
  expect(atWarehouse()).toMatchObject({ onHand: 10, reserved: 5 });
  expect(atShop()).toMatchObject({ onHand: 3, requested: 5, inTransit: 0 });

  await send.execute(transferId);
  expect(atWarehouse()).toMatchObject({ onHand: 5, reserved: 0 });
  expect(atShop()).toMatchObject({ onHand: 3, requested: 0, inTransit: 5 });

  await receive.execute(transferId, [{ variantId, quantity: 5 }]);
  expect(atWarehouse()).toMatchObject({ onHand: 5, reserved: 0 });
  expect(atShop()).toMatchObject({ onHand: 8, requested: 0, inTransit: 0 });

  const { status, needsCheck, history } = await get.execute(transferId);
  expect({ status, needsCheck }).toEqual({
    status: "received",
    needsCheck: false,
  });
  expect(history.map(({ step }) => step)).toEqual([
    "requested",
    "sent",
    "received",
  ]);
});

test("missing items are flagged until the manager has checked them", async () => {
  const { atShop, checkMissing, list, request, send, receive } = setUp();
  await request.execute(transferInput);
  await send.execute(transferId);
  await receive.execute(transferId, [{ variantId, quantity: 3 }]);

  expect(atShop()).toMatchObject({ onHand: 6, inTransit: 0 });
  expect(await list.execute()).toMatchObject([
    { itemCount: 5, missingCount: 2, needsCheck: true },
  ]);

  await checkMissing.execute(transferId);
  expect(await list.execute()).toMatchObject([
    { missingCount: 2, needsCheck: false },
  ]);
  await expect(checkMissing.execute(transferId)).rejects.toThrow(ConflictError);
});

test("cancelling frees the items, and nothing can happen afterwards", async () => {
  const { atWarehouse, atShop, request, send, cancel } = setUp();
  await request.execute(transferInput);

  await cancel.execute(transferId);

  expect(atWarehouse()).toMatchObject({ onHand: 10, reserved: 0 });
  expect(atShop()).toMatchObject({ onHand: 3, requested: 0 });
  await expect(send.execute(transferId)).rejects.toThrow(ConflictError);
  await expect(cancel.execute(transferId)).rejects.toThrow(ConflictError);
});

test("steps can't be skipped, repeated or undone", async () => {
  const { atWarehouse, request, send, receive, cancel } = setUp();
  const everything = [{ variantId, quantity: 5 }];
  await request.execute(transferInput);

  await expect(receive.execute(transferId, everything)).rejects.toThrow(
    "hasn't been sent yet",
  );
  await send.execute(transferId);
  await expect(send.execute(transferId)).rejects.toThrow(ConflictError);
  await expect(cancel.execute(transferId)).rejects.toThrow(ConflictError);
  expect(atWarehouse()).toMatchObject({ onHand: 5, reserved: 0 });
});

test("a location can't promise more than it has available", async () => {
  const { transfers, atWarehouse, request } = setUp();
  await request.execute(transferInput);

  // 5 of the 10 are already set aside.
  await expect(
    request.execute({ ...transferInput, items: [{ variantId, quantity: 6 }] }),
  ).rejects.toThrow(ConflictError);

  expect(transfers.records).toHaveLength(1);
  expect(atWarehouse().reserved).toBe(5);
});

test("a wrong count changes nothing", async () => {
  const { atShop, get, request, send, receive } = setUp();
  await request.execute(transferInput);
  await send.execute(transferId);

  await expect(
    receive.execute(transferId, [{ variantId, quantity: 6 }]),
  ).rejects.toThrow(ValidationError);

  expect(atShop()).toMatchObject({ onHand: 3, inTransit: 5 });
  expect((await get.execute(transferId)).status).toBe("sent");
});

test("a transfer that doesn't exist can't be opened or sent", async () => {
  const { get, send } = setUp();

  await expect(get.execute("not-an-id")).rejects.toThrow(NotFoundError);
  await expect(send.execute(transferId)).rejects.toThrow(NotFoundError);
});

test("the form offers the warehouse first, and items in order", async () => {
  expect(await setUp().getChoices.execute()).toEqual({
    locations: [warehouse, shop],
    items: [tshirt, belt],
  });
});
