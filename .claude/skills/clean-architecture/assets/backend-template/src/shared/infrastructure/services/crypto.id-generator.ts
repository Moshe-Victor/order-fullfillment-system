// Infrastructure implementation of the `IdGenerator` domain contract, using the standard Web Crypto API built into Node.
// `crypto.randomUUID()` produces cryptographically random UUID v4 values without any third-party package.
// Without it, the domain contract would have no concrete implementation to inject into the use cases.

import type {IdGenerator} from "../../domain/services/id-generator.ts";

export class CryptoIdGenerator implements IdGenerator {
    generate(): string {
        return crypto.randomUUID();
    }
}
