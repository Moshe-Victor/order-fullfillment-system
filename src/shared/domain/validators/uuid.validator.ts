const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Checks that a value looks like a UUID, the kind of id every record uses.
export function isUuid(value: string): boolean {
  return uuidPattern.test(value);
}
