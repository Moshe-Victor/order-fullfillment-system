import { z } from "zod";

const text = z.string().max(300);

// Checks the shape of what the order form sent. The use cases check the rest.
export const orderInputSchema = z.object({
  customerId: text,
  method: z.enum(["delivery", "collection"]),
  sendingLocationId: text,
  address: z.object({ line1: text, line2: text, town: text, postcode: text }),
  items: z.array(z.object({ variantId: text, quantity: z.number() })).max(500),
});
