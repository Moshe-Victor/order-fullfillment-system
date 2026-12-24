import "server-only";

import { SystemClock } from "@/infrastructure/clock/system.clock";
import { CryptoIdGenerator } from "@/infrastructure/ids/crypto.id-generator";
import { createSupabaseServerClient } from "@/infrastructure/supabase/server-client";
import { SupabaseOrderRepository } from "@/modules/orders/adapters/repositories/supabase.order-repository";
import { SupabaseAvailableStockReader } from "@/modules/orders/adapters/supabase.available-stock-reader";
import { SupabaseOrderChoicesReader } from "@/modules/orders/adapters/supabase.order-choices-reader";
import { CancelOrderUseCase } from "@/modules/orders/application/use-cases/cancel-order.use-case";
import { ConfirmOrderUseCase } from "@/modules/orders/application/use-cases/confirm-order.use-case";
import { CreateOrderUseCase } from "@/modules/orders/application/use-cases/create-order.use-case";
import { EditOrderUseCase } from "@/modules/orders/application/use-cases/edit-order.use-case";
import { GetOrderUseCase } from "@/modules/orders/application/use-cases/get-order.use-case";
import { GetOrderChoicesUseCase } from "@/modules/orders/application/use-cases/get-order-choices.use-case";
import { GetOrderOverviewUseCase } from "@/modules/orders/application/use-cases/get-order-overview.use-case";
import { ListOrdersUseCase } from "@/modules/orders/application/use-cases/list-orders.use-case";
import { MarkItemsFoundUseCase } from "@/modules/orders/application/use-cases/mark-items-found.use-case";
import { MoveOrderOnUseCase } from "@/modules/orders/application/use-cases/move-order-on.use-case";
import { ReplaceMissingItemsUseCase } from "@/modules/orders/application/use-cases/replace-missing-items.use-case";
import { ReportMissingItemsUseCase } from "@/modules/orders/application/use-cases/report-missing-items.use-case";

async function createDependencies() {
  const supabase = await createSupabaseServerClient();

  return {
    orderRepository: new SupabaseOrderRepository(supabase),
    orderChoicesReader: new SupabaseOrderChoicesReader(supabase),
    availableStockReader: new SupabaseAvailableStockReader(supabase),
  };
}

export async function createListOrdersUseCase() {
  return new ListOrdersUseCase(await createDependencies());
}

export async function createGetOrderOverviewUseCase() {
  return new GetOrderOverviewUseCase({
    ...(await createDependencies()),
    clock: new SystemClock(),
  });
}

export async function createGetOrderUseCase() {
  return new GetOrderUseCase(await createDependencies());
}

export async function createGetOrderChoicesUseCase() {
  return new GetOrderChoicesUseCase(await createDependencies());
}

export async function createCreateOrderUseCase() {
  return new CreateOrderUseCase({
    ...(await createDependencies()),
    idGenerator: new CryptoIdGenerator(),
  });
}

export async function createEditOrderUseCase() {
  return new EditOrderUseCase(await createDependencies());
}

export async function createConfirmOrderUseCase() {
  return new ConfirmOrderUseCase(await createDependencies());
}

export async function createMoveOrderOnUseCase() {
  return new MoveOrderOnUseCase(await createDependencies());
}

export async function createCancelOrderUseCase() {
  return new CancelOrderUseCase(await createDependencies());
}

export async function createReportMissingItemsUseCase() {
  return new ReportMissingItemsUseCase(await createDependencies());
}

export async function createMarkItemsFoundUseCase() {
  return new MarkItemsFoundUseCase(await createDependencies());
}

export async function createReplaceMissingItemsUseCase() {
  return new ReplaceMissingItemsUseCase(await createDependencies());
}
