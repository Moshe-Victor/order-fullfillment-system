import type { OrderInput } from "@/modules/orders/application/dtos/order-form.dto";
import type { OrderChoicesReader } from "@/modules/orders/application/ports/order-choices.reader";
import { DraftOrder } from "@/modules/orders/domain/entities/draft-order.entity";
import { ValidationError } from "@/shared/domain/errors/domain.errors";

// Turns what someone filled in into a checked draft. Creating and editing an order share it.
export async function makeDraftOrder(
  id: string,
  { sendingLocationId, ...input }: OrderInput,
  orderChoicesReader: OrderChoicesReader,
): Promise<DraftOrder> {
  const locations = await orderChoicesReader.findLocations();
  const sendingLocation = locations.find(
    (location) => location.id === sendingLocationId,
  );
  if (!sendingLocation) throw new ValidationError("Choose a location.");

  return DraftOrder.create({ ...input, id, sendingLocation });
}
