import type { TransferInput } from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferRepository } from "@/modules/transfers/application/ports/transfer.repository";
import type { TransferChoicesReader } from "@/modules/transfers/application/ports/transfer-choices.reader";
import { TransferRequest } from "@/modules/transfers/domain/entities/transfer-request.entity";
import type { IdGenerator } from "@/shared/domain/services/id-generator";

export interface RequestTransferDependencies {
  transferRepository: TransferRepository;
  transferChoicesReader: TransferChoicesReader;
  idGenerator: IdGenerator;
}

// Asks for stock to move, and sets it aside where it'll leave from.
export class RequestTransferUseCase {
  private readonly transferRepository: TransferRepository;
  private readonly transferChoicesReader: TransferChoicesReader;
  private readonly idGenerator: IdGenerator;

  constructor(dependencies: RequestTransferDependencies) {
    this.transferRepository = dependencies.transferRepository;
    this.transferChoicesReader = dependencies.transferChoicesReader;
    this.idGenerator = dependencies.idGenerator;
  }

  async execute(input: TransferInput): Promise<TransferRequest> {
    const request = TransferRequest.create({
      ...input,
      id: this.idGenerator.generate(),
    });

    request.checkEnough(
      await this.transferChoicesReader.findAvailable(
        request.fromLocationId,
        request.items.map(({ variantId }) => variantId),
      ),
    );

    await this.transferRepository.add(request);

    return request;
  }
}
