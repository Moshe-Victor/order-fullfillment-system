# Order fulfilment system

A learning project for a made-up clothing business. The owner is a beginner: explain things in plain language, build in small stages, and wait for their OK after each one.

## Stack

- Next.js 16 (App Router), React 19, TypeScript 6 in strict mode, pnpm
- Tailwind CSS 4 and shadcn/ui (Base UI version), next-themes for light and dark mode
- AG Grid Community and React Flow
- Supabase (`@supabase/supabase-js`, `@supabase/ssr`) and the Supabase CLI
- Zod and React Hook Form
- Vitest, Testing Library and Playwright
- ESLint, Prettier and dependency-cruiser

TypeScript stays on version 6 until `typescript-eslint` supports 7.

Next.js changes quickly. Check the guides in `node_modules/next/dist/docs/` before writing Next.js code.

## Commands

`pnpm dev`, `pnpm build`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm check:architecture`. `pnpm format` fixes formatting.

Run all the checks before saying work is finished.

## Folder rules

Read `.claude/skills/clean-architecture/SKILL.md` before adding a feature. Its examples use Express and Vite. **Where it differs from this file, this file wins.**

| Folder                              | Holds                                            | May import                                                                                            |
| ----------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `src/modules/<feature>/domain`      | Business rules in plain TypeScript               | Its own domain, `src/shared/domain`                                                                   |
| `src/modules/<feature>/application` | Use cases, ports and DTOs                        | Its own domain and application, `src/shared/domain`                                                   |
| `src/modules/<feature>/adapters`    | Supabase repositories and mappers                | Its own domain and application, `src/infrastructure`, `src/shared` except `ui`, `layout`, `hooks`     |
| `src/modules/<feature>/ui`          | Feature components                               | Its own domain and application, `src/shared`, the Supabase browser client                             |
| `src/app`                           | Pages, layouts, route handlers, server actions   | `src/composition`, module `ui`, `application` and `domain`, `src/shared`, the Supabase browser client |
| `src/composition`                   | Connects use cases to adapters, server-side only | Everything except `src/app`                                                                           |
| `src/infrastructure`                | Supabase clients, settings, logging              | `src/shared`                                                                                          |
| `src/shared`                        | Shared code, shadcn/ui components                | Itself                                                                                                |

- `domain` and `application` import no libraries at all, including Next.js, React, Supabase and Zod.
- Modules never import each other. Describe what you need as a port and connect it in `src/composition`.
- Keep `src/app` thin: check the input, call a use case, return the result.
- Every page in the menu starts with `await requireAccess("<area>")` from `src/app/access.ts`. `src/modules/users/domain/roles.ts` says which role can open which area, and `user.can("<action>")` covers actions only some roles have, such as changing prices. `user.canFulfilAt(locationId)` covers picking to delivered, because staff only do that where they work, and `user.canTransferAt(locationId)` does the same for transfers. Protect the data as well, with row level security rules in the migration.
- `src/proxy.ts` only renews the sign-in cookie. Don't put access rules there.
- Every file in `src/composition` starts with `import "server-only"`.
- `.dependency-cruiser.cjs` enforces the import rules. Fix the import, not the rule.

## How this project differs from the skill

| Skill                                       | This project                                                 |
| ------------------------------------------- | ------------------------------------------------------------ |
| `src/<module>`                              | `src/modules/<feature>`                                      |
| `infrastructure/` and `presentation/`       | `adapters/` and `ui/`                                        |
| Repository interfaces in `domain`           | Ports in `application`                                       |
| Express controllers and routers             | Server actions and route handlers in `src/app`               |
| `app.composition.ts`                        | `src/composition`                                            |
| Relative imports ending in `.ts`            | `@/` imports with no ending, as Next.js and shadcn/ui expect |
| `check-architecture.mjs` and `scaffold.mjs` | `pnpm check:architecture`. Don't run the skill's scripts     |
| `AGENTS.md`                                 | This file                                                    |

Everything else in the skill applies, such as one class per use case, a single dependencies object, frozen entities with `create()`, shared domain errors, `IdGenerator` and `Clock`, kebab-case file names with a type ending, and tests under `tests/` that mirror `src/`.

## Rules

- Never commit secrets. Only `.env.example`, with empty values, is committed.
- `NEXT_PUBLIC_` settings reach the browser, so they must never hold a secret key.
- Ask the owner before adding a library, using a paid service, creating anything in Supabase or deleting anything.
- Only use AG Grid Community, never an Enterprise package.
- Never put the sample users' password in a file that is committed. See "Sample users" in `README.md`.
- Use made-up sample data only. Prices are in pounds and include VAT.
- Test order totals, stock changes and status changes.

## Matt Pocock's skills

27 skills from [mattpocock/skills](https://github.com/mattpocock/skills), version 1.3.2, sit next to `clean-architecture` in `.claude/skills`. `skills-lock.json` records where each came from. Don't edit them by hand, because an update overwrites the changes.

**Where they differ from this file or `clean-architecture`, this file wins, then `clean-architecture`.** In particular:

- `codebase-design` and `improve-codebase-architecture` advise against an interface with only one implementation. Keep the ports and folder layers here even when a port has one adapter.
- `tdd` agrees with the owner what to test first. Order totals, stock changes and status changes are already agreed.
- `implement`, `implement-spec` and `wayfinder` can work through several pieces in one go. Build one stage, show it, and wait for the owner's OK.
- Explain any special terms the skills use, such as "seam" or "tracer bullet", in plain language.
