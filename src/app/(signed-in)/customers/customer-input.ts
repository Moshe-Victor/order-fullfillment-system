import { z } from "zod";

import { readAddress } from "@/shared/forms/address-fields";

const text = z.string().max(300);

const customerSchema = z.object({
  name: text,
  email: text,
  phone: text,
  address: z.object({ line1: text, line2: text, town: text, postcode: text }),
});

// Checks the shape of what the customer form sent. The use cases check the rest.
export function readCustomer(form: FormData) {
  return customerSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    address: readAddress(form),
  });
}
