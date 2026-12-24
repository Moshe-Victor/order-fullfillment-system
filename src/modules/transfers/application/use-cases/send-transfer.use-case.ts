import { findTransfer } from "@/modules/transfers/application/find-transfer";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import { checkCanSend } from "@/modules/transfers/domain/transfer-progress";

export interface SendTransferDependencies {
  transferRepository: TransferRepository;
}

// Records that a transfer has left. Its items are then in transit.
export class SendTransferUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: SendTransferDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(id: string): Promise<void> {
    const { status } = await findTransfer(this.transferRepository, id);
    checkCanSend(status);

    await this.transferRepository.send(id);
  }
}
