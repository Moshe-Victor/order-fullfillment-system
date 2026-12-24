import { expect, test } from "vitest";

import {
  checkCanCancel,
  checkCanReceive,
  checkCanSend,
} from "@/modules/transfers/domain/transfer-progress";
import {
  transferStatuses,
  type TransferStatus,
} from "@/modules/transfers/domain/transfer-status";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

function allowedFrom(check: (status: TransferStatus) => void) {
  return transferStatuses.filter((status) => {
    try {
      check(status);
      return true;
    } catch (error) {
      expect(error).toBeInstanceOf(ConflictError);
      return false;
    }
  });
}

test("a transfer is requested, then sent, then received, and can be cancelled until it's sent", () => {
  expect(allowedFrom(checkCanSend)).toEqual(["requested"]);
  expect(allowedFrom(checkCanReceive)).toEqual(["sent"]);
  expect(allowedFrom(checkCanCancel)).toEqual(["requested"]);
});

test("says why a transfer can't be cancelled", () => {
  expect(() => checkCanCancel("sent")).toThrow(
    "already been sent, so it can't be cancelled",
  );
});
