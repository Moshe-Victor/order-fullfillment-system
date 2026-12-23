---
name: clean-architecture
description: Build, extend and review TypeScript projects that follow this Clean Architecture house style, backend (Express API) or frontend (React + Vite): feature modules split into domain / application / infrastructure / presentation, Dependency Inversion (use cases depend on repository interfaces), frozen entities with create() factories, shared errors and IdGenerator/Clock contracts, tests mirrored under tests/, and wiring done either in an optional central app.composition file or per module. Use it whenever the user wants to add a module, entity, CRUD, use case, repository, endpoint, page, screen or component, implement a partially written entity (e.g. "implement CRUD for payments", "create a products module with id, name, price..."), scaffold a new backend or frontend project in the same style, connect a frontend to the API, or check code for layer, dependency-rule or convention violations. Use it even if they only say "follow the existing architecture" or "same as users/payments".
---

# Clean Architecture (backend + frontend)

This skill encodes the house style of the `clean-backend` reference project and extends it to frontends with the same structure. Every code example in the references comes from real code that passes its tests.

**Shared by both:**
- **Folders:** code is grouped by **feature module, then layer** (`src/<module>/{domain,application,infrastructure,presentation}`), with `shared/` for cross-module errors, contracts and validators.
- **Dependency rule:** dependencies point inward only (`presentation → application → domain`, `infrastructure → domain`).
- **Use cases:** they receive interfaces through a single typed dependencies object (`constructor({paymentRepository, clock}: UpdatePaymentDependencies)`, never positional parameters) and are created only by the wiring.
- **Entities:** frozen, with a private constructor and a validating `create()`.
- **Errors:** business failures throw `ValidationError` / `NotFoundError` / `ConflictError`.
- **TypeScript:** `strict` + `verbatimModuleSyntax` + `erasableSyntaxOnly`, imports with `.ts`/`.tsx` extensions, no enums, no constructor parameter properties.
- **Files:** kebab-case names with type suffixes, a header comment saying what/why/what-if-not, and a README per folder.
- **Tests:** they mirror `src/` under `tests/` and run against in-memory fakes.

**Backend only:** Express presentation (zod schemas → controllers → router), `error-handler.ts` maps errors to 400/404/409, and the use cases generate ids and time (`IdGenerator`, `Clock`).

**Frontend only:**
- React lives only in `presentation/` and the composition. The presentation folder has a context that injects the use cases, plus `hooks/`, `components/` and `pages/`; a `ui/` shell wraps the app.
- Infrastructure holds `Http<X>Repository` classes, which reach the API through `fetchJson` (it maps HTTP errors to domain errors).
- The backend assigns ids, and entities offer `validateDraft()` for form data that has no id yet.

## First, orient yourself

1. **Backend or frontend?** `express` in `package.json` or a `server/` folder means backend; `react`/`vite` or a `ui/` folder means frontend. For a new project, take it from the request; if it's genuinely unclear, ask.
2. **Wiring style.** The composition root is optional:
   - `src/app.composition.ts(x)` exists: **central** style. Everything is wired there.
   - `src/<module>/<module>.composition.ts(x)` files exist: **per-module** style. Each module wires itself and `main` mounts it.
   - Neither exists yet: follow what `AGENTS.md` says. Otherwise choose per-module for a single module, or ask if the choice matters to the user.

   Never mix the two styles in one project. Shared infrastructure that must exist once (a database connection, `IdGenerator`, `Clock`) is created by whoever owns the wiring (the central root, or `main` in per-module style) and is passed in. A module never creates it itself.
3. **Read the project's `AGENTS.md` / `CLAUDE.md`.** If they differ from this skill, the project wins. Then open the sibling files of whatever you are about to create and match them.
4. **Run `git status`.** Re-read any file with uncommitted changes before editing it, especially the wiring files.

## Workflow A: add a feature module

Read the recipe for the project type. Each one walks through the full steps with real code, a table of defaults for open questions, and the variations:
- Backend: `references/backend-module-recipe.md`, built from the real `payments` module.
- Frontend: `references/frontend-module-recipe.md`, built from a verified `products` module.

In outline:
1. **Settle the open questions** (statuses, updatable fields, numeric rules, timestamps, which screens). Ask only about the choices that change behaviour; otherwise apply the recipe's defaults and list them in your report.
2. **Build in dependency order**, because this is what keeps DIP honest: entity → repository interface → infrastructure implementation(s) → use cases (interfaces only) → presentation → wiring, in the project's style.
3. **Add a README** to every new folder.
4. **Write tests** that mirror `src/`: entity rules (with `test.each`), repositories (the frontend HTTP one against a fake `fetchFn`), and each use case's happy and error paths.
5. **Verify** (see below).

If the user asks for only part of this, do that part and say what would remain. When the same helper appears in a second module, move it into `src/shared/...` with a README, a test and an `AGENTS.md` entry.

## Workflow B: scaffold a new project

```bash
node .claude/skills/clean-architecture/scripts/scaffold.mjs <target-dir> [--type backend|frontend] [--no-composition] [--name <name>]
cd <target-dir> && npm install && npx tsc && npm test        # frontend: also npm run build
```

- **`--type`** picks `assets/backend-template` (Express API, the default) or `assets/frontend-template` (React + Vite).
- **`--no-composition`** drops the central `app.composition.*` and uses a `main` that mounts modules wired per module.
- **Generated docs:** `AGENTS.md` records the chosen wiring style.
- **Local skill copy:** the script installs this skill into `<target>/.claude/skills/clean-architecture/`, so every project has its own copy and nothing is installed globally.
- **Safety:** it refuses to overwrite existing files.
- **What's left:** running `git init` is up to the user. Continue with Workflow A for the first module.

## Workflow C: review a codebase

Run `node .claude/skills/clean-architecture/scripts/check-architecture.mjs .`, then work through `references/review-checklist.md`. It covers both project types. Report findings by severity with `file:line` and a fix. Change nothing unless asked.

## Workflow D: switch from a central root to per-module wiring

Use this when `app.composition.ts` has become hard to read ("too many imports", "this file keeps growing") or when the user asks for per-module wiring. Follow `references/backend-module-recipe.md` section 7c:
1. Give each module a `<module>.composition.ts` that takes only the deps it needs.
2. Move the shared connection and services plus the router mounts into `main`.
3. Delete the central root.
4. Update `AGENTS.md`.

Only the wiring changes, so tests must stay green without edits. Verify with a smoke run. The frontend works the same way, with `<module>.composition.tsx` providing the module context (see the frontend recipe's wiring section).

## When a request would break the rules

Typical cases are "let the entity look up the customer", "call Express from the use case" or "fetch inside the component". Stop and propose the DIP alternative instead: an interface in the inner layer, implemented in infrastructure, injected by the wiring. On the frontend, that means passing the use cases through the module context. Explain why in a sentence or two, because the reasoning is the point.

## Verify before reporting

Run each of these and report the real outcome:
- `npx tsc`: no errors. Backend trap: when middlewares come before the handler, Express types `request.params.id` as `string | string[]`, so wrap it in `String(...)`.
- `npm test`: green, with the counts.
- `node .claude/skills/clean-architecture/scripts/check-architecture.mjs .`: no violations.
- **Backend HTTP work:** start the server on a spare port in the background, curl every route (including at least one 400 and one 404), and stop the server by its PID.
- **Frontend:** `npm run build` must succeed. If a backend is available, run `npm run dev` against it and try the screens; otherwise say that the UI was verified by type-check and build only.

## Reporting back

Keep it short and concrete:
- What was built: endpoints and status codes for a backend, screens for a frontend.
- The files added, grouped by layer.
- The wiring style used.
- The verification results.
- A numbered list of the decisions you made for the user.

Call out separately anything fixed outside the requested scope. For a backend the user will test by hand, offer Postman examples: one request per route, a post-response script that saves the new id, and a table of error cases with their exact messages.

## Files in this skill

- `references/backend-module-recipe.md`: the full backend module (payments), its tests, both wiring styles (including passing a shared database connection), how to switch from central to per-module, and the variations.
- `references/frontend-module-recipe.md`: the full frontend module (products), its tests, both wiring styles, and how to map it to other frameworks.
- `references/review-checklist.md`: the review criteria for Workflow C.
- `scripts/scaffold.mjs`: creates a backend or frontend project and installs this skill into it.
- `scripts/check-architecture.mjs`: static check for dependency-rule and convention violations, for both project types.
- `assets/backend-template/`, `assets/frontend-template/`: the starting files for new projects.
- `assets/variants/*-no-composition/`: the replacement `main` files used for per-module wiring.
