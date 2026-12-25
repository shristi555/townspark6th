# Townspark — Agent Rules & Engineering Guide

Monorepo (`townspark`) using Bun workspaces:

- `backend/` (`@townspark/backend`) — Elysia 1.4, Drizzle ORM via `drizzle-bridge`, Better Auth, TypeBox, Bun.
- `frontend/` (`@townspark/frontend`) — Next.js 16 App Router, React 19, Tailwind v4, Eden Treaty, React Hook Form, Zod.
- `swagger_clean.json` — Generated normalized OpenAPI 3.0.3 spec consumed by frontend codegen.

---

## Tooling & Commands (Bun Only)

Always use `bun`, `bun run`, and `bunx`. Never run `npm`, `npx`, `pnpm`, `pnpx`, or `node` (`zscripts/` is only an emergency fallback wrapper).

| Command                                 | Purpose                                                                             |
| :-------------------------------------- | :---------------------------------------------------------------------------------- |
| `bun run backend`                       | Start backend dev server (default port `6969`, overridable via `PORT`)              |
| `bun run frontend`                      | Start Next.js Turbopack dev server (port `5913`)                                    |
| `bun run typecheck`                     | Type-aware `oxlint` (`oxlint-tsgolint`, `typeCheck: true`) across workspaces        |
| `bun run lint` / `bun run lint:fix`     | Lint across workspaces                                                              |
| `bun run fmt`                           | Format entire repository with `oxfmt`                                               |
| `bun run generate`                      | Full contract pipeline: backend types → Drizzle migrations → OpenAPI → frontend Zod |
| `bun run use:sqlite` / `bun run use:pg` | Switch backend `drizzle-bridge` database dialect                                    |
| `cd backend && bun test`                | Run backend `bun:test` suite (do **not** use root `bun run test`)                   |

---

## Formatting & TypeScript Invariants

Enforced by `.oxfmtrc.json`, `.oxlintrc.json`, and `tsconfig`:

- **Formatting (`oxfmt`)**: Tabs (`tabWidth: 4`, `useTabs: true`), `bracketSameLine: true`, `sortImports: true`. Always run `bun run fmt`.
- **Strict TypeScript / `oxlint` (all errors)**:
    - Zero explicit `any` (`typescript/no-explicit-any`).
    - Use `import type` for type-only imports (`verbatimModuleSyntax` + `typescript/consistent-type-imports`).
    - No `@ts-ignore`, `@ts-expect-error`, or `@ts-nocheck` (`typescript/ban-ts-comment`).
    - No floating promises, non-thenable awaits, or misused promises; use `async/await` instead of `.then()` (`promise/prefer-await-to-then`).
    - No unsafe member access, assignment, or return; no circular imports (`import/no-cycle`).
    - `noImplicitOverride` and `noUncheckedIndexedAccess` are enabled — mark overrides with `override` and narrow indexed accesses.

---

## Universal Cross-Stack Rules

| Do                                                                                | Don't                                                                                                                                                                                 |
| :-------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Use **`[latitude, longitude]`** (`LatLong` / `LatLng`) everywhere (DB, API, UI)   | Never use `[longitude, latitude]` — `LongLat` was intentionally removed                                                                                                               |
| Regenerate contracts via `bun run generate` after backend schema/route/DB changes | Never hand-edit generated files: `frontend/backend.global.d.mts`, `swagger_clean.json`, `frontend/lib/api/generated/zod.gen.ts`, `backend/dist-types/`, `backend/.drizzle_townspark/` |
| Ask the user before adding any new package                                        | Never run `bun add` without explicit user approval                                                                                                                                    |
| Write new backend features manually following `backend/src/features/issues/`      | Never use `backend/src/__generators/` (unused legacy scaffolding)                                                                                                                     |

---

## Definition of Done

Before considering any task complete:

1. **Contracts synced**: If backend DB tables, TypeBox schemas, or routes changed, run `bun run generate`.
2. **Backend tests**: If backend code changed, add or update `bun:test` tests under `backend/tests/` and run `cd backend && bun test`.
3. **Typecheck & format**: Run `bun run typecheck` and `bun run fmt` and resolve all errors.

---

## Scoped Rules & On-Demand How-To Guides

Read the scoped `AGENTS.md` for the workspace you are editing, and open the matching How-To skill before executing multi-step workflows:

| File                                                                                                       | When to Read                                                                                |
| :--------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------ |
| [backend/AGENTS.md](./backend/AGENTS.md)                                                                   | Working anywhere in `backend/`                                                              |
| [frontend/AGENTS.md](./frontend/AGENTS.md)                                                                 | Working anywhere in `frontend/`                                                             |
| [.agents/skills/townspark-backend-feature/SKILL.md](./.agents/skills/townspark-backend-feature/SKILL.md)   | Adding or modifying a backend feature (table, TypeBox schema, `BaseService`, route, test)   |
| [.agents/skills/townspark-frontend-feature/SKILL.md](./.agents/skills/townspark-frontend-feature/SKILL.md) | Building or updating frontend pages, Eden services, forms, filters, or Stitch UI            |
| [.agents/skills/townspark-codegen-sync/SKILL.md](./.agents/skills/townspark-codegen-sync/SKILL.md)         | Running `bun run generate`, switching SQLite/Postgres dialects, or debugging codegen errors |
