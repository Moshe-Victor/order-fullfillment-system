// Shared domain rule. Checks whether a value has the canonical UUID format (8-4-4-4-12 hexadecimal digits).
// Entities in every module use it to validate identities, so the rule is defined once in the shared domain.
// Without it, each entity would keep its own copy of the pattern, and the copies could drift apart.

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
    return uuidPattern.test(value);
}
