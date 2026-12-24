import { findTransfer } from "@/modules/transfers/application/find-transfer";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import { checkCanCancel } from "@/modules/transfers/domain/transfer-progress";

export interface CancelTransferDependencies {
  transferRepository: TransferRepository;
}

// Cancels a transfer that hasn't been sent, and frees the items set aside for it.
export class CancelTransferUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: CancelTransferDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(id: string): Promise<void> {
    const { status } = await findTransfer(this.transferRepository, id);
    checkCanCancel(status);

    await this.transferRepository.cancel(id);
  }
}
