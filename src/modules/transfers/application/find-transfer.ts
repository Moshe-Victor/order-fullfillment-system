import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import { NotFoundError } from "@/shared/domain/errors/domain.errors";
import { isUuid } from "@/shared/domain/validators/uuid.validator";

// Finds one transfer, or throws a NotFoundError. The use cases share it.
export async function findTransfer(
  transferRepository: TransferRepository,
  id: string,
): Promise<TransferDetails> {
  // The id can come from the page's address, so it could be anything.
  const transfer = isUuid(id) ? await transferRepository.findById(id) : null;
  if (!transfer) throw new NotFoundError("That transfer doesn't exist.");

  return transfer;
}
