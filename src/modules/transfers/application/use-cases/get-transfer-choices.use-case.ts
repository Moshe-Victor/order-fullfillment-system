import type { TransferChoices } from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferChoicesReader } from "@/modules/transfers/application/ports/transfer-choices.reader";
import { compareItems } from "@/shared/domain/compare-items";

export interface GetTransferChoicesDependencies {
  transferChoicesReader: TransferChoicesReader;
}

// Lists the locations and items that the transfer form offers, each in a sensible order.
export class GetTransferChoicesUseCase {
  private readonly transferChoicesReader: TransferChoicesReader;

  constructor({ transferChoicesReader }: GetTransferChoicesDependencies) {
    this.transferChoicesReader = transferChoicesReader;
  }

  async execute(): Promise<TransferChoices> {
    const [locations, items] = await Promise.all([
      this.transferChoicesReader.findLocations(),
      this.transferChoicesReader.findItems(),
    ]);

    return {
      locations: [...locations].sort(
        (a, b) =>
          Number(a.kind === "shop") - Number(b.kind === "shop") ||
          a.name.localeCompare(b.name, "en-GB"),
      ),
      items: [...items].sort(compareItems),
    };
  }
}
