import type { TransferStatus } from "@/modules/transfers/domain/transfer-status";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

// The database has the same rules: requested, then sent, then received. Only a requested transfer
// can be cancelled.
const refusals: Record<Exclude<TransferStatus, "requested">, string> = {
  sent: "This transfer has already been sent.",
  received: "This transfer has already been received.",
  cancelled: "This transfer has been cancelled.",
};

export function checkCanSend(status: TransferStatus): void {
  if (status !== "requested") throw new ConflictError(refusals[status]);
}

export function checkCanCancel(status: TransferStatus): void {
  if (status === "sent") {
    throw new ConflictError(
      "This transfer has already been sent, so it can't be cancelled.",
    );
  }
  if (status !== "requested") throw new ConflictError(refusals[status]);
}

export function checkCanReceive(status: TransferStatus): void {
  if (status === "requested") {
    throw new ConflictError("This transfer hasn't been sent yet.");
  }
  if (status !== "sent") throw new ConflictError(refusals[status]);
}
