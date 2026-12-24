import type { ItemChoice } from "@/modules/transfers/application/dtos/transfer-form.dto";
import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import { searchByWords } from "@/shared/domain/search";

// Finds transfers by number or either location.
export function searchTransfers(
  transfers: TransferSummary[],
  search: string,
): TransferSummary[] {
  return searchByWords(transfers, search, ({ number, fromName, toName }) => [
    String(number),
    fromName,
    toName,
  ]);
}

// Finds items for the transfer form by product name, colour, size or code.
export function searchItemChoices(
  items: ItemChoice[],
  search: string,
): ItemChoice[] {
  return searchByWords(items, search, ({ productName, colour, size, code }) => [
    productName,
    colour,
    size,
    code,
  ]);
}
