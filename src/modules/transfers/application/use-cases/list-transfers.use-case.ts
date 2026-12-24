import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";

export interface ListTransfersDependencies {
  transferRepository: TransferRepository;
}

// Lists every transfer, newest first.
export class ListTransfersUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: ListTransfersDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(): Promise<TransferSummary[]> {
    return this.transferRepository.findAll();
  }
}
