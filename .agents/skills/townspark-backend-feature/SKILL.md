---
name: townspark-backend-feature
description: >-
    Step-by-step guide for adding or modifying a Townspark backend feature end-to-end:
    Drizzle table (@orm/core), TypeBox schemas & Elysia models, BaseService subclass,
    Elysia routes, contract codegen, and bun:test integration tests. Use whenever
    creating or updating backend endpoints, database tables, or domain services.
---

# Townspark Backend Feature Guide

Follow this 7-step recipe (modeled on `backend/src/features/issues/`) when adding or modifying a backend domain.

## 1. Define the Drizzle Table

Create or edit `backend/database/tables/<domain>.ts`:

- Import table/column/index helpers from `@orm/core` and `geometry` from `@orm/geometry-types` — **never** from `drizzle-orm/pg-core` or `drizzle-orm/sqlite-core`.
- Spread `...getBaseColumns()` as a fresh function call per table.
- Export `*DbInsert`, `*DbSelect`, and `*DbUpdate`.

```ts
import { getBaseColumns, index, pgTable, text, uuid, varchar } from "@orm/core";
import { geometry } from "@orm/geometry-types";

export const widgets = pgTable(
	"widgets",
	{
		...getBaseColumns(),
		name: varchar("name", { length: 200 }).notNull(),
		description: text("description").notNull(),
		location: geometry("location").notNull(), // [latitude, longitude]
	},
	(t) => [index("idx_widgets_created").on(t.createdAt)],
);

export type WidgetDbInsert = typeof widgets.$inferInsert;
export type WidgetDbSelect = typeof widgets.$inferSelect;
export type WidgetDbUpdate = Partial<WidgetDbInsert>;
```

Then:

- Add Drizzle relations in `backend/database/tables/relations.ts`.
- Export the new table file from `backend/database/tables/index.ts`.

## 2. Define TypeBox Schemas & Elysia Models

Create `backend/typebox_schemas/<domain>_models.ts` (reference: `backend/typebox_schemas/issue_models.ts`):

- Use `elysia`'s `t`, `$id`, `description`, and reusable builders from `./utility_types` (`Ref`, `optional`, `uuid`, `baseInsertSchemaProperties`, `baseSelectSchemaProperties`, `buildUpdateSchema`, `withPagination`, `listOfObject`, `multipleImageInsert`, `multipleImageSelect`, `latLongSchema`, `Infer`) and `./search_filters`.
- Export TypeScript types in **PascalCase** and runtime schemas in **camelCase** (`build-types.ts` uses PascalCase to emit global frontend types and fails on any `any` alias).
- Bundle into an Elysia `.model({ ... })` plugin and register it in `backend/typebox_schemas/elysia_models.ts`.

Ensure the file exports the full set of schemas and PascalCase types required by `BaseService`'s 7 generics:

| `BaseService` Generic                    | Schema                                             | Type                                               | Elysia Model Key                                             |
| :--------------------------------------- | :------------------------------------------------- | :------------------------------------------------- | :----------------------------------------------------------- |
| `TInsert`                                | `widgetInsertSchema`                               | `WidgetInsertBody`                                 | `WidgetInsertBody`                                           |
| `TUpdate`                                | `widgetUpdateSchema` (`buildUpdateSchema(...)`)    | `WidgetUpdateBody`                                 | `WidgetUpdateBody`                                           |
| `TSelect`                                | `widgetSchema`                                     | `Widget`                                           | `Widget` (plus `WidgetList` if nested)                       |
| `TDetails`                               | `widgetDetailsSchema` (distinct `$id`)             | `WidgetDetails`                                    | `WidgetDetails`                                              |
| `TSearchResult`                          | `widgetSearchResultSchema` (`withPagination(...)`) | `WidgetSearchResult`                               | `WidgetSearchResult`                                         |
| `TSearchFilterTSchema` / `TSearchFilter` | `widgetSearchFilterSchema`                         | `WidgetSearchFilterTSchema` / `WidgetSearchFilter` | `WidgetSearchFilter`, `WidgetSearchField`, `WidgetSortField` |

- Always define `<domain>UpdateSchema` via `buildUpdateSchema(...)` even if the service rejects updates in `updateImpl`.
- Give `<domain>DetailsSchema` its own `t.Object(..., { $id: "<Domain>Details" })` rather than aliasing `<domain>Schema`.
- When adding domain-specific filter fields, assign `const _<domain>SearchFilterSchema = buildSearchFilterSchema(...)` and spread `..._<domain>SearchFilterSchema.properties` into `t.Object(..., { $id: "<Domain>SearchFilter" })`.

```ts
export const widgetElysiaModels = new Elysia({ name: "widget-models" }).model({
	WidgetInsertBody: widgetInsertSchema,
	WidgetUpdateBody: widgetUpdateSchema,
	Widget: widgetSchema,
	WidgetDetails: widgetDetailsSchema,
	WidgetSearchResult: widgetSearchResultSchema,
	WidgetSearchFilter: widgetSearchFilterSchema,
	WidgetSearchField: widgetSearchFieldSchema,
	WidgetSortField: widgetOrderByFieldSchema,
});
```

## 3. Implement the Service (`backend/src/features/<domain>/service.ts`)

Reference: `backend/src/features/issues/service.ts` and `backend/src/features/base_service.ts`.

- Declare `class _WidgetService extends BaseService<...>` and export singleton `export const WidgetService = new _WidgetService();`.
- Override:
    - `get table(): BaseTable`
    - `get bodyParseMethod(): ContentType` (return `"multipart/form-data"` if accepting files; default is `"application/json"`)
    - `getSearchMap(query: string)` using `ilike` from `@orm/core`
    - `get orderFieldMap()`
    - `insertImpl`, `updateImpl`, `deleteImpl`, `selectByIdImpl`, `search`
- In `insertImpl`: wrap in `db.transaction(...)`, validate foreign keys via `checkIdExists(table, id)` (throwing `BadRequestError`), upload files via `this.saveAllFiles(...)`.
- In `updateImpl` / `deleteImpl`: call `this.deleteAllFiles(oldImages, user)` **only after** the DB update/delete succeeds.
- In `search`: build `dbFilters = this.buildDbFilters(filters, conditions)`, run `findMany` and `db.$count(table, dbFilters.where)` in `Promise.all`, and return `{ data, meta: this.getMeta(filters, count) }`.
- Throw errors via `@error` factories (`BadRequestError`, `NotFoundError`, `ForbiddenError`, etc.) with `CallerErrorContext`.

### Non-`BaseService` Domains (e.g. `profile/`, `admin/`)

For dashboard, aggregation, or cross-domain endpoints that do not map to a CRUD `BaseService`:

- Create a standalone singleton (`class _AdminService` → `export const AdminService = new _AdminService()`) and enforce authorization at **both** the route level (`adminOnlyProtection` / `authPlugin`) and the service level (`user.ensureAdmin(...)` / `user.ensureLoggedIn(...)`).
- Put standalone TypeBox schemas in `backend/typebox_schemas/<domain>_models.ts` (using `withPagination(...)` for paginated lists) and register the `.model(...)` plugin in `elysia_models.ts`.
- **Reuse existing routes** rather than duplicating endpoints (e.g., reuse `PATCH /issues/progress/approve/:progressId` for admin progress approval/rejection).
- **SQLite nested-relation `extras` gotcha**: Drizzle's `.mapWith(Boolean)` / `.mapWith(Number)` is not applied inside nested `with: { relation: { extras: ... } }` JSON aggregates in SQLite (`exists(...)` returns `0`/`1`). Explicitly coerce `Boolean(...)` / `Number(...)` on mapped nested relation fields so responses match TypeBox schemas in both SQLite and PostgreSQL.

## 4. Implement Routes & Mount in `src/index.ts`

Create `backend/src/features/<domain>/routes.ts` (reference: `backend/src/features/issues/routes.ts`):

- Chain `.use(optionalAuthPlugin | authPlugin | adminOnlyProtection | onlyNotLoggedProtection).use(elysiaModels).use(globalErrorHandler)`.
- Create `const openApiDetails = getDetails("<domain>");` from `../open_api_helper`.
- Use string model names in `query`, `body`, and `response`; set `parse: WidgetService.bodyParseMethod` on `POST`/`PATCH`; return `status(200, data)` or `status(201, data)`.
- Mount `.use(widgetRoutes)` in `backend/src/index.ts`.

## 5. Regenerate Contracts

From the repository root, run:

```bash
bun run generate
```

This updates `backend/dist-types/`, `frontend/backend.global.d.mts`, Drizzle migrations, `swagger_clean.json`, and `frontend/lib/api/generated/zod.gen.ts`. See `townspark-codegen-sync` if any warning or error occurs.

## 6. Write or Update Integration Tests

Create or update `backend/tests/features/<domain>_test.ts`:

- Use `bun:test` (`describe`, `test`, `expect`, `beforeAll`, `afterAll`).
- Call routes in-process via `app.handle(new Request("http://localhost/..."))` (or `TestActor` helpers).
- Import from `@orm/client`, `@tables/*`, and `@schemas/*` — never from legacy `@database/db` or `@database/typebox_types/*`.
- Clean up all created records and test users in `afterAll`.

## 7. Verify

```bash
cd backend && bun test
bun run typecheck
bun run fmt
```

All tests, type-aware `oxlint` checks, and `oxfmt` formatting must pass cleanly.
