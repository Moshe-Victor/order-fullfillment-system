import "server-only";

import { CryptoIdGenerator } from "@/infrastructure/ids/crypto.id-generator";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseTransferRepository } from "@/modules/transfers/adapters/repositories/supabase.transfer-repository";
import { SupabaseTransferChoicesReader } from "@/modules/transfers/adapters/supabase.transfer-choices-reader";
import { CancelTransferUseCase } from "@/modules/transfers/application/use-cases/cancel-transfer.use-case";
import { CheckMissingItemsUseCase } from "@/modules/transfers/application/use-cases/check-missing-items.use-case";
import { GetTransferUseCase } from "@/modules/transfers/application/use-cases/get-transfer.use-case";
import { GetTransferChoicesUseCase } from "@/modules/transfers/application/use-cases/get-transfer-choices.use-case";
import { ListTransfersUseCase } from "@/modules/transfers/application/use-cases/list-transfers.use-case";
import { ReceiveTransferUseCase } from "@/modules/transfers/application/use-cases/receive-transfer.use-case";
import { RequestTransferUseCase } from "@/modules/transfers/application/use-cases/request-transfer.use-case";
import { SendTransferUseCase } from "@/modules/transfers/application/use-cases/send-transfer.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return {
    transferRepository: new SupabaseTransferRepository(supabase),
    transferChoicesReader: new SupabaseTransferChoicesReader(supabase),
  };
}

export async function createListTransfersUseCase() {
  return new ListTransfersUseCase(await createDependencies());
}

export async function createGetTransferUseCase() {
  return new GetTransferUseCase(await createDependencies());
}

export async function createGetTransferChoicesUseCase() {
  return new GetTransferChoicesUseCase(await createDependencies());
}

export async function createRequestTransferUseCase() {
  return new RequestTransferUseCase({
    ...(await createDependencies()),
    idGenerator: new CryptoIdGenerator(),
  });
}

export async function createSendTransferUseCase() {
  return new SendTransferUseCase(await createDependencies());
}

export async function createReceiveTransferUseCase() {
  return new ReceiveTransferUseCase(await createDependencies());
}

export async function createCancelTransferUseCase() {
  return new CancelTransferUseCase(await createDependencies());
}

export async function createCheckMissingItemsUseCase() {
  return new CheckMissingItemsUseCase(await createDependencies());
}
