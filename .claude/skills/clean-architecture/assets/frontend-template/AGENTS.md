# AGENTS.md

A TypeScript frontend (React + Vite) built on **Clean Architecture**. Business rules live in the domain and must not depend on the UI framework (React), the HTTP API, the browser or any other external tool. It follows the same module and layer structure as the backend.

## Commands

- `npm run dev`: start the dev server (Vite)
- `npm run build`: type-check and build for production
- `npm test`: run all tests once (Vitest)
- `npm run test:watch`: watch mode
- `npx tsc` (or `npm run typecheck`): type-check (`noEmit` is set; Vite does the bundling)

Requires Node >= 24. The backend URL comes from `VITE_API_URL` (copy `.env.example` to `.env`).

## Folder structure

Code is grouped **by feature module first, then by layer**, exactly as in the backend:

```
src/
  main.tsx                   renders the app (and mounts modules when there is no central root)
  app.composition.tsx        OPTIONAL central composition root (see "Wiring")
  <module>/                  e.g. products
    <module>.composition.tsx OPTIONAL per-module composition (see "Wiring")
    domain/
      entities/              business objects and their validity rules (also validate API data and drafts)
      repositories/          repository contracts (interfaces only)
    application/
      use-cases/             one class per user action
    infrastructure/
      repositories/          implementations: http.<entity>-repository.ts (backend API), in-memory.<entity>-repository.ts
    presentation/            the only framework-specific layer
      <module>.context.tsx   injects the module's use cases into the component tree
      hooks/                 screen state that calls use cases
      components/            presentational components
      pages/                 screens composed from hooks and components
  ui/
    presentation/            application shell (layout) and shared presentational components
  shared/
    domain/
      errors/                domain errors shared across modules
      services/              cross-module service contracts (e.g. IdGenerator, Clock)
      validators/            pure validation rules shared across modules (e.g. isUuid)
    infrastructure/
      http/                  fetchJson: maps HTTP errors to domain errors
      services/              implementations of shared contracts (e.g. CryptoIdGenerator, SystemClock)
tests/                       mirrors src/ exactly
  <module>/<layer>/<folder>/<file>.test.ts
```

Each layer folder has a `README.md` explaining its purpose. When you add a new folder, add a short README in the same style.

## Dependency rule

Dependencies point **inward only**: `presentation -> application -> domain` and `infrastructure -> domain`.

- `domain` imports nothing outside `domain` (its own module or `shared/domain`). No React, no `fetch`, no `window`/`localStorage`.
- `application` imports only from `domain`. It never imports `infrastructure` or `presentation`, and never touches the browser or the network.
- `infrastructure` implements domain contracts (HTTP, storage). Nothing in `domain` or `application` imports it.
- `presentation` (React) calls use cases, never repositories or `fetch`, and turns domain errors into messages.
- A module never imports another module's internals. If one module needs data from another, define a contract in the consuming module's domain and implement it in infrastructure.

## Dependency Inversion Principle (required)

Always apply DIP when creating **use cases** or **repositories**:

1. **Define the contract in the domain** as an `interface` in `src/<module>/domain/repositories/<entity>.repository.ts`, describing what the UI needs with no transport details.
2. **Implement it in infrastructure**: `HttpProductRepository` in `http.product-repository.ts` (injected `baseUrl` and `fetchFn`, using `fetchJson`), plus `InMemoryProductRepository` in `in-memory.product-repository.ts` for tests and offline work.
3. **Use cases depend on the interface, never on a concrete class**, injected through the constructor as a single object typed by an exported `<Action>Dependencies` interface and destructured; never positional parameters. Name each dependency after its contract (`productRepository`, `idGenerator`, `clock`), so call sites read `new ListProductsUseCase({productRepository})`.
4. Components and hooks receive use cases through the module's React context (`<ProductsProvider useCases={...}>` + `useProductsUseCases()`); they never instantiate repositories or use cases. Wiring happens at the outer edge (see "Wiring").

## Wiring (composition)

Concrete classes are instantiated in exactly one kind of place, outside domain and application. A project uses one of two styles; don't mix them:

- **Central root**: `src/app.composition.tsx` creates every repository and use case and returns the app element with each module's provider and page mounted inside `<App>`. `main.tsx` only renders `createApp()`.
- **Per module**: there is no `app.composition.tsx`. Each module has `src/<module>/<module>.composition.tsx` exporting `create<Module>Module(config)`, which wires that module and returns its element (provider + page). `main.tsx` creates shared configuration (`apiUrl`, `fetchFn`) once and mounts each module inside `<App>`.

This project uses: __WIRING_MODE__.

A composition file may import any layer of its own module plus `shared/` and `ui/`, but never another module's internals.

## Conventions

### Files and naming
- kebab-case file names with a type suffix: `product.entity.ts`, `product.repository.ts`, `create-product.use-case.ts`, `http.product-repository.ts`, `products.context.tsx`, `use-products.hook.ts`, `product-list.component.tsx`, `products.page.tsx`, `domain.errors.ts`.
- Names: `Product` (entity, no `Entity` suffix), `ProductRepository` (interface), `HttpProductRepository`, `CreateProductUseCase`; React: `ProductList` (component), `useProducts` (hook), `ProductsPage` (page), `ProductsProvider` / `useProductsUseCases` (context).
- Files that contain JSX use `.tsx`; everything else uses `.ts`.

### TypeScript
- `strict`, `verbatimModuleSyntax`, `erasableSyntaxOnly` and `allowImportingTsExtensions` are on. That means:
  - Imports use **relative paths with the `.ts`/`.tsx` extension**.
  - Type-only imports use `import type` (e.g. interfaces, use case types in presentation).
  - **No constructor parameter properties**, no `enum`s, no `namespace`s. Declare fields and assign them in the constructor.
  - Closed sets of values are a `const` array plus a derived union type.
- Repository methods are `async` and return `Promise`. A missing record is `undefined`, not `null`.

### Entities
- Private constructor plus a static `create()` factory (with the id from the backend) that normalizes and validates; it is also how API responses are turned into entities, so malformed data fails fast.
- A static `validateDraft()` runs the same rules on data that has no id yet (forms), before it is sent.
- Fields are `readonly`, and the instance is `Object.freeze`d. Changes go through `update(changes)`, which returns a new validated instance.
- Invalid data throws `ValidationError`.

### Errors
- Use the domain errors in `src/shared/domain/errors/domain.errors.ts`. `fetchJson` maps backend responses to them (400 -> `ValidationError`, 404 -> `NotFoundError`, 409 -> `ConflictError`), so the UI handles one set of errors whatever the source.
- Hooks catch errors and expose a message; components only render it.

### Comments
- Each domain/application/infrastructure/composition file opens with a short comment explaining **what it is, why it exists, and what would go wrong without it**. Follow that style.

### Tests
- Vitest (node environment), with explicit imports: `import {describe, expect, test, beforeEach} from "vitest";`.
- Test files live under `tests/` at the path mirroring `src/`, named `<source-name>.test.ts`.
- Test entities, use cases (against the in-memory repository) and HTTP repositories (against a fake `fetchFn`). Presentation is verified by `npm run build` and by running the app.
- Assert errors with the concrete class and message: `toThrow(new ValidationError('...'))`, and `rejects.toThrow(...)` for async code.
- Run `npm test` after every change. The suite must stay green.
