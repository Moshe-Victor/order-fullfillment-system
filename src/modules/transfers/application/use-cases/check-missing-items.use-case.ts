import { findTransfer } from "@/modules/transfers/application/find-transfer";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import { ConflictError } from "@/shared/domain/errors/domain.errors";

export interface CheckMissingItemsDependencies {
  transferRepository: TransferRepository;
}

// Records that the manager has looked into a transfer's missing items, which takes its flag off.
export class CheckMissingItemsUseCase {
  private readonly transferRepository: TransferRepository;

  constructor({ transferRepository }: CheckMissingItemsDependencies) {
    this.transferRepository = transferRepository;
  }

  async execute(id: string): Promise<void> {
    const { needsCheck } = await findTransfer(this.transferRepository, id);
    if (!needsCheck) {
      throw new ConflictError("This transfer has nothing left to check.");
    }

    await this.transferRepository.markChecked(id);
  }
}
