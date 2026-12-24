import type { TransferDetails } from "@/modules/transfers/application/dtos/transfer-details.dto";
import type { TransferSummary } from "@/modules/transfers/application/dtos/transfer-summary.dto";
import type { TransferRequest } from "@/modules/transfers/domain/entities/transfer-request.entity";
import type { CountedItem } from "@/modules/transfers/domain/transfer-count";

// What the use cases need from wherever transfers are stored. Every change moves the stock and
// records who did it in the same step. Each one throws a ConflictError, and changes nothing, if
// someone else got there first.
export interface TransferRepository {
  // Newest first.
  findAll(): Promise<TransferSummary[]>;
  findById(id: string): Promise<TransferDetails | null>;
  // Sets the items aside at the location they'll leave from.
  add(request: TransferRequest): Promise<void>;
  // Takes the items off the stock where they leave from. They're then in transit.
  send(id: string): Promise<void>;
  // Adds what was counted to the stock where it arrived. If any are missing, it's flagged.
  receive(id: string, counted: CountedItem[]): Promise<void>;
  // Frees the items that were set aside.
  cancel(id: string): Promise<void>;
  // Takes the flag off a transfer that arrived with items missing.
  markChecked(id: string): Promise<void>;
}
