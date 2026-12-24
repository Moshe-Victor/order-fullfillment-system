import { findTransfer } from "@/modules/transfers/application/find-transfer";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import {
  checkCounts,
  type CountedItem,
} from "@/modules/transfers/domain/transfer-count";
import { checkCanReceive } from "@/modules/transfers/domain/transfer-progress";

export interface ReceiveTransferDependencies {
  transferRepository: TransferRepository;
}

// Records what arrived, and adds it to the stock there. Missing items are flagged to the manager.
export class ReceiveTransferUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: ReceiveTransferDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(id: string, counted: CountedItem[]): Promise<void> {
    const { status, lines } = await findTransfer(this.transferRepository, id);
    checkCanReceive(status);
    checkCounts(lines, counted);

    await this.transferRepository.receive(id, counted);
  }
}
