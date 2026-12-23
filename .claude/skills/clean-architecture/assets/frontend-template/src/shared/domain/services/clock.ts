// Domain contract. Defines how the current time is obtained without depending on the system clock directly.
// Inverts the dependency so that use cases ask an abstraction for "now" when stamping entities (e.g. createdAt, updatedAt).
// Without it, timestamps would come from `new Date()` scattered across use cases and tests could not predict them.

export interface Clock {
    now(): Date;
}
