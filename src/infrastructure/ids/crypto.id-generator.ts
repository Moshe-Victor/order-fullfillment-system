import type { IdGenerator } from "@/shared/domain/services/id-generator";

// Makes random ids that are never repeated in practice.
export class CryptoIdGenerator implements IdGenerator {
  generate(): string {
    return crypto.randomUUID();
  }
}
