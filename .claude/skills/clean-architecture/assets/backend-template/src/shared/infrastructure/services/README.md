# Services for Infrastructure

This is where the service contracts defined in the shared domain layer are implemented.

For example, `CryptoIdGenerator` generates UUIDs with the built-in Web Crypto API, and `SystemClock` returns the current system time. Replacing them with another technique should not affect the entities or use cases.
