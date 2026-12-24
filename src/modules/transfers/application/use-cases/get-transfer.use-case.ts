import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import { findTransfer } from "@/modules/transfers/application/find-transfer";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import { compareItems } from "@/shared/domain/compare-items";

export interface GetTransferDependencies {
  transferRepository: TransferRepository;
}

// Finds one transfer, with its items in order and its history.
export class GetTransferUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: GetTransferDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(id: string): Promise<TransferDetails> {
    const transfer = await findTransfer(this.transferRepository, id);

    return { ...transfer, lines: [...transfer.lines].sort(compareItems) };
  }
}
