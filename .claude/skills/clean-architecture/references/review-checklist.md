# Architecture review checklist

Works for backend (Express) and frontend (React) projects. Run `node .claude/skills/clean-architecture/scripts/check-architecture.mjs <project-root>` first. It catches the mechanical problems:
- imports that cross layers or modules
- packages, `fetch`, `window` or `localStorage` used in domain or application
- missing `.ts`/`.tsx` extensions
- enums and constructor parameter properties
- use cases that create their own dependencies or call `new Date()` / `crypto.randomUUID()`
- stray files sitting directly in a module folder

Then read the code for the judgment calls below, which the script can't see.

Report findings grouped by severity: **breaks the dependency rule** > **bug** > **convention drift**. Each finding gets a `file:line` and a concrete fix. Change nothing unless the user asks.

## Dependency rule and DIP
- Does each use case receive every collaborator through its constructor, typed as an interface (`import type`)?
- Does each use case constructor take a single object typed by an exported `<Action>Dependencies` interface and destructure it, with dependencies named after their contracts (`paymentRepository`, not `repository`)? Positional parameters are a finding (the architecture script flags them).
- Are concrete classes instantiated only by the wiring (central `app.composition.*`, or `<module>.composition.*` plus `main.*`) or in tests?
- Is the project using **one** wiring style? A central root plus per-module composition files means two places own the wiring; recommend picking one.
- Per-module style: is shared infrastructure (a database connection, `IdGenerator`, `Clock`) created once in `main.*` and passed in, never created inside a `<module>.composition.*`? Does each module's `deps` list only what it uses?
- Central style: has `app.composition.*` grown hard to read (roughly three or more CRUD modules)? Suggest switching to per-module wiring (SKILL.md Workflow D) instead of splitting it into helpers.
- Do repository interfaces describe what the business or UI needs, with no SQL, table names, ORM types, URLs or `Response` objects?
- Is any delivery concern leaking inward: status codes, `request`/`response`, zod types, React types, hooks?
- **Frontend:** do components and hooks get use cases from the module context, never `new XUseCase(...)` or a direct repository/`fetch` call?

## Entities
- Is there a private constructor plus a static `create()` that normalizes and then validates? On the frontend, is there also a `validateDraft()` for data without an id?
- Are all fields `readonly`, with `Object.freeze(this)`? Are array fields copied and frozen as well?
- Do changes return a new instance through the same validation?
- Are ids and timestamps passed in rather than generated inside the entity?
- Is every failure a `throw new ValidationError('...')`? Watch for errors created but never thrown, and for generic `Error` objects.
- **Frontend:** are API responses turned into entities through `create()`, so malformed data fails fast, rather than cast with `as Product`?

## Errors
- **Backend:** does every domain error class have a branch in `error-handler.ts`, and does each branch end with `return;`? A missing `return` sends the response twice ("headers already sent") and turns a 404 into a 500.
- **Backend:** do missing records give 404, duplicates 409 and invalid data 400?
- **Frontend:** do HTTP repositories go through `fetchJson`, so the UI only deals with domain errors? Do hooks catch errors and expose a message, rather than components using try/catch?

## Presentation
- **Backend:** do routes with a body use `requireJson`, `json({limit: '64kb'})` and `validateBody(schema)`? Do schemas stick to shape and types? Are the status codes right (201 / 200 / 204 / 405 with `Allow`)?
- **Frontend:** are components presentational (props in, events out)? Is the state in hooks? Do pages compose hooks and components? Does the shell (`ui/`) avoid importing feature modules?

## Naming and files
- Are file names kebab-case with type suffixes (`.entity`, `.repository`, `.use-case`, `.controller`, `.schema`, `.routes`, `.context`, `.hook`, `.component`, `.page`, `.composition`), and is each test at the mirrored path?
- Look for typos baked into file names (the reference backend has `in-memory.user-respository.ts` and `find-user-by-emai.use-case.ts`). Recommend renaming them and updating the imports.
- Do copy-pasted header comments describe the wrong file?
- Does every layer folder have a README?
- Do the `package.json` scripts work? (`typecheck` should run `tsc`.)

## Tests
- Is there an entity test for each business rule, using `test.each` for input variations?
- Do the use-case tests use in-memory repositories and fixed `IdGenerator`/`Clock` fakes, never real infrastructure?
- **Frontend:** are HTTP repositories tested against a fake `fetchFn` (URL, method, body, error mapping)?
- Are errors asserted with the class and message: `toThrow(new ValidationError('...'))` / `rejects.toThrow(...)`?
- Do `npm test` and `npx tsc` pass, and `npm run build` on the frontend?
