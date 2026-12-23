# AGENTS.md

A TypeScript backend built on **Clean Architecture**. Business rules live in the domain and must not depend on frameworks (Express), databases or any other external tool.

## Commands

- `npm test`: run all tests once (Vitest)
- `npm run test:watch`: watch mode
- `npx tsc` (or `npm run typecheck`): type-check (`noEmit` is set; there is no build step)
- `npm run dev`: start the API with reload (default port 3000, override with `PORT`)

Requires Node >= 24. TypeScript files run directly, so there is no compile output.

## Folder structure

Code is grouped **by feature module first, then by layer**:

```
src/
  main.ts                    starts the HTTP server (and mounts module routers when there is no central root)
  app.composition.ts         OPTIONAL central composition root (see "Wiring")
  <module>/                  e.g. payments
    <module>.composition.ts  OPTIONAL per-module composition (see "Wiring")
    domain/
      entities/              business objects and their validity rules
      repositories/          repository contracts (interfaces only)
    application/
      use-cases/             one class per application action
    infrastructure/
      repositories/          concrete implementations of domain contracts
    presentation/
      schemas/               zod schemas for request bodies (shape/type checks only)
      controllers/           one controller per use case
      routes/                Express router factory for the module
  server/
    presentation/            Express app setup, HTTP middlewares, error handler, public routes
  shared/
    domain/
      errors/                domain errors shared across modules
      services/              cross-module service contracts (e.g. IdGenerator, Clock)
      validators/            pure validation rules shared across modules (e.g. isUuid)
    infrastructure/
      services/              implementations of shared contracts (e.g. CryptoIdGenerator, SystemClock)
tests/                       mirrors src/ exactly
  <module>/<layer>/<folder>/<file>.test.ts
```

Each layer folder has a `README.md` explaining its purpose. When you add a new folder, add a short README in the same style.

## Dependency rule

Dependencies point **inward only**: `presentation -> application -> domain` and `infrastructure -> domain`.

- `domain` imports nothing outside `domain` (its own module or `shared/domain`).
- `application` imports only from `domain`. It never imports `infrastructure` or `presentation`.
- `infrastructure` implements domain contracts. Nothing in `domain` or `application` imports it.
- `presentation` calls use cases and maps domain errors to responses.
- A module never imports another module's internals. If one module needs data from another, define a contract in the consuming module's domain and implement it in infrastructure.

## Dependency Inversion Principle (required)

Always apply DIP when creating **use cases** or **repositories**:

1. **Define the contract in the domain** as an `interface` in `src/<module>/domain/repositories/<entity>.repository.ts`, describing the business operations with no storage details.
2. **Implement it in infrastructure** as a class that `implements` the interface, in `src/<module>/infrastructure/repositories/<impl>.<entity>-repository.ts` (e.g. `InMemoryPaymentRepository` in `in-memory.payment-repository.ts`).
3. **Use cases depend on the interface, never on a concrete class.** Inject it through the constructor, as a single object typed by an exported `<Action>Dependencies` interface and destructured; never positional parameters. Name each dependency after its contract (`paymentRepository`, `idGenerator`, `clock`), so call sites read `new FindPaymentByIdUseCase({paymentRepository})`:

```ts
import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";

export interface FindPaymentByIdDependencies {
    paymentRepository: PaymentRepository;
}

export class FindPaymentByIdUseCase {
    private readonly paymentRepository: PaymentRepository;

    constructor({
        paymentRepository,
    }: FindPaymentByIdDependencies) {
        this.paymentRepository = paymentRepository;
    }

    async execute(id: string): Promise<Payment> { /* ... */ }
}
```

4. Use cases never instantiate their own dependencies (`new InMemoryPaymentRepository()`, `new Date()` or `crypto.randomUUID()` inside a use case is forbidden). Ids come from `IdGenerator`, the current time from `Clock`. Wiring happens at the outer edge (see "Wiring").

## Wiring (composition)

Concrete classes are instantiated in exactly one kind of place, outside domain and application. A project uses one of two styles; don't mix them:

- **Central root**: `src/app.composition.ts` creates every repository, service, use case and controller, and mounts each module's router. `main.ts` only starts the server.
- **Per module**: there is no `app.composition.ts`. Each module has `src/<module>/<module>.composition.ts` exporting `create<Module>Module(deps): Router`, which wires that module only. `deps` lists only what that module uses. `main.ts` creates the shared services (`IdGenerator`, `Clock`) and any shared infrastructure (e.g. the single database connection) once, passes them in, and mounts each module's router. A module never opens its own connection.

This project uses: __WIRING_MODE__.

A composition file may import any layer of its own module plus `shared/` and `server/`, but never another module's internals.

## Conventions

### Files and naming
- kebab-case file names with a type suffix: `payment.entity.ts`, `payment.repository.ts`, `create-payment.use-case.ts`, `create-payment.controller.ts`, `create-payment.schema.ts`, `payment.routes.ts`, `domain.errors.ts`.
- Classes: `Payment` (entity, no `Entity` suffix), `PaymentRepository` (interface), `InMemoryPaymentRepository`, `CreatePaymentUseCase`, `CreatePaymentController`. Router factories: `createPaymentsRouter`.

### TypeScript
- `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and `allowImportingTsExtensions` are on. That means:
  - Imports use **relative paths with the `.ts` extension**.
  - Type-only imports use `import type` (e.g. interfaces).
  - **No constructor parameter properties** (`constructor(private readonly x: X)`), no `enum`s, no `namespace`s. Declare fields and assign them in the constructor.
  - Closed sets of values are a `const` array plus a derived union type: `const paymentStatuses = ['pending', 'completed'] as const; type PaymentStatus = (typeof paymentStatuses)[number];`
- Repository methods are `async` and return `Promise`. A missing record is `undefined`, not `null`.

### Entities
- Private constructor plus a static `create()` factory that normalizes input (trim, lowercase email) and validates it. Ids and timestamps are passed in (`id`, `now`), never generated inside the entity.
- Fields are `readonly`, and the instance is `Object.freeze`d (array fields are copied and frozen too).
- Changes go through an instance method (e.g. `update(changes, now)`) that returns a **new** validated instance; identity and creation fields never change.
- Invalid data throws `ValidationError`.

### Errors
- Use the domain errors in `src/shared/domain/errors/domain.errors.ts`: `ValidationError` for invalid data (400), `NotFoundError` for missing records (404), `ConflictError` for duplicates (409). Add new error classes there, map them in `error-handler.ts` (each branch ends with `return;`), and don't throw generic `Error`s for business failures.
- Always `throw` them: creating an error without throwing it does nothing.

### Presentation
- zod schemas check shape and types only; business rules stay in the entity.
- Routes with a body use `requireJson`, `json({limit: '64kb'})` and `validateBody(schema)`.
- Status codes: create 201, read/update 200, delete 204, unsupported method on the collection 405 with an `Allow` header.

### Comments
- Each domain/application/infrastructure file opens with a short comment explaining **what it is, why it exists, and what would go wrong without it**. Follow that style.

### Tests
- Vitest, with explicit imports: `import {describe, expect, test, beforeEach} from "vitest";`.
- Test files live under `tests/` at the path mirroring `src/`, named `<source-name>.test.ts`.
- Test behaviour through public APIs. Keep tests to the cases that matter: the happy path, each business rule, and each error path. Use `test.each` for input variations.
- Assert errors with the concrete class and message: `toThrow(new ValidationError('...'))`, and `rejects.toThrow(...)` for async code.
- Use cases are tested against an in-memory repository (or another fake implementing the domain interface), never against real infrastructure. Use fixed fakes for `IdGenerator` and `Clock`.
- Run `npm test` after every change. The suite must stay green.
