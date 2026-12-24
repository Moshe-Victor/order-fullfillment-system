import { z } from "zod";

const text = z.string().max(300);

const detailsSchema = z.object({
  name: text,
  roles: z.array(text).max(10),
  locationId: z.uuid().nullable(),
});

const newUserSchema = detailsSchema.extend({ email: text, password: text });

function readFields(form: FormData) {
  return {
    name: form.get("name"),
    roles: form.getAll("roles"),
    // Missing unless "Warehouse and shop staff" is ticked.
    locationId: form.get("locationId") || null,
  };
}

// Both check the shape of what the user form sent. The use cases check the rest.
export function readUserDetails(form: FormData) {
  return detailsSchema.safeParse(readFields(form));
}

export function readNewUser(form: FormData) {
  return newUserSchema.safeParse({
    ...readFields(form),
    email: form.get("email"),
    password: form.get("password"),
  });
}
