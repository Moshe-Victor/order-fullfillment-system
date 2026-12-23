// Domain contract. Defines how new entity identities are obtained without specifying how they are generated.
// Inverts the dependency so that entities and use cases depend on an abstraction rather than on a crypto library or runtime API.
// Without it, use cases would be tied to one generation technique and tests could not predict the ids they produce.

export interface IdGenerator {
    generate(): string;
}
