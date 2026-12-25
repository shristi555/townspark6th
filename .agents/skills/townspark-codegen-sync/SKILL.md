---
name: townspark-codegen-sync
description: >-
    Runbook for Townspark's cross-stack contract generation pipeline and drizzle-bridge
    database dialect switching. Use whenever backend DB tables, TypeBox schemas, or routes
    change, when switching between SQLite and PostgreSQL, or when debugging codegen errors.
---

# Townspark Codegen & Dialect Sync Runbook

## Pipeline Overview

Running `bun run generate` from the repository root executes the full contract pipeline across both workspaces:

1. **`backend`: `build:types`** (`backend/src/build-types.ts` + `tsc --build`)
    - Bundles declarations from `typebox_schemas/**/*.ts`, `src/auth/typebox-types.ts`, `src/auth/user_class.ts`, `src/error_handler/typebox_types.ts`, and `src/index.ts` (`App`).
    - Writes `backend/dist-types/index.d.mts` and `frontend/backend.global.d.mts` (global PascalCase types + `type Date$1 = Date`).
2. **`backend`: `drizzle:generate`** (`bun x drizzle-bridge generate`)
    - Generates Drizzle migrations under `backend/.drizzle_townspark/` for the active dialect.
3. **`backend`: `open_api_normalizer.ts`** (`backend/src/open_api_normalizer.ts`)
    - Loads `app` in-process with `SKIP_S3_CHECK=true`, fetches `/openapi/json`, normalizes `File`/`Files`, `$ref`, `anyOf`, and empty objects, and writes root `swagger_clean.json`.
4. **`frontend`: `generate`** (`openapi-ts` via `frontend/openapi-ts.config.ts`)
    - Reads `../swagger_clean.json` and emits Zod v4 schemas to `frontend/lib/api/generated/zod.gen.ts`.

Never hand-edit any of these generated outputs.

---

## Commands

### Full Sync (Recommended)

```bash
bun run generate
```

### Targeted Steps (for debugging)

```bash
# Backend types + frontend/backend.global.d.mts only
bun run --filter @townspark/backend build:types

# Drizzle migrations only
bun run --filter @townspark/backend drizzle:generate

# OpenAPI spec (swagger_clean.json) only
bun run --filter @townspark/backend src/open_api_normalizer.ts

# Frontend Zod schemas (zod.gen.ts) only
bun run --filter @townspark/frontend generate
```

### Switch Database Dialect (`drizzle-bridge`)

```bash
bun run use:sqlite
bun run use:pg
```

After switching dialects, re-run `bun run typecheck` to confirm all queries remain dialect-safe (everything imported from `@orm/core`, `@orm/client`, and `@orm/geometry-types`).

---

## Troubleshooting

| Symptom / Warning                                                     | Root Cause                                                                                                             | Fix                                                                                                                               |
| :-------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| `Generated declarations contain a direct 'any' type alias`            | A type exported from `typebox_schemas/` or `src/` resolved to `any`.                                                   | Replace the implicit/explicit `any` with a concrete TypeBox schema or TS type, then re-run `bun run generate`.                    |
| `⚠ Add to frontend devDependencies so .d.mts resolves cleanly: <pkg>` | A backend type leaked an external package import not listed in `frontend/package.json`.                                | Keep backend types self-contained or ask the user before adding `<pkg>` to `frontend` `devDependencies`.                          |
| `Warning: unresolved $ref(s)` from `open_api_normalizer.ts`           | A schema used `Ref(...)` without a matching `$id` or was not registered in `backend/typebox_schemas/elysia_models.ts`. | Add `$id` to the schema and register its `.model({ ... })` plugin in `elysia_models.ts`.                                          |
| `Warning: N unhandled anyOf schema(s) remain`                         | A custom TypeBox union wasn't simplified by `open_api_normalizer.ts`.                                                  | Check if `optional(...)` or a helper from `typebox_schemas/utility_types` should be used instead of a raw union.                  |
| `Date$1` type errors in frontend                                      | Stale `frontend/backend.global.d.mts`.                                                                                 | Re-run `bun run generate`; `build-types.ts` automatically emits `type Date$1 = Date;`.                                            |
| S3 connection failure during offline scripts                          | `src/index.ts` validates S3 unless `SKIP_S3_CHECK=true`.                                                               | `open_api_normalizer.ts` sets `SKIP_S3_CHECK=true` automatically; set it explicitly if invoking `src/index.ts` in custom scripts. |
