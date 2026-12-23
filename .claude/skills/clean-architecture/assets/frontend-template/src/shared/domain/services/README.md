# Domain Services

This is where the contracts for business capabilities that do not belong to a single entity, such as generating identities (`IdGenerator`) or reading the current time (`Clock`), are defined, without specifying how they are implemented.

They consist solely of interfaces and abstractions, and are implemented in the infrastructure layer.
