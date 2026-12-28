---
name: townspark-frontend-feature
description: >-
    Step-by-step guide for building or updating Townspark frontend pages, Eden services,
    React Hook Form forms, URL-backed filters, and Stitch-styled UI components. Use whenever
    creating or modifying Next.js App Router pages, services, forms, or interactive UI.
---

# Townspark Frontend Feature Guide

Follow this 6-step recipe (modeled on `frontend/lib/services/issue-service.ts`, `frontend/app/page.tsx`, `frontend/app/(logged)/report-issue/page.tsx`, and `frontend/components/issues/report-issue-form.tsx`).

## 1. Verify Synced Backend Contracts

Before writing frontend code, ensure the backend types and Zod schemas are up to date:

- Global types live in `frontend/backend.global.d.mts` (available globally without imports, e.g. `Issue`, `IssueInsertBody`, `LatLong`, `BackendErrorFormat`).
- Runtime Zod schemas live in `frontend/lib/api/generated/zod.gen.ts` (import via `@models`).
- If backend schemas or routes changed, run `bun run generate` from the repo root first.

## 2. Create or Update the Service (`frontend/lib/services/<domain>-service.ts`)

Reference: `frontend/lib/services/issue-service.ts` (full CRUD) and `frontend/lib/services/issue-progress-service.ts` / `frontend/lib/services/profile-service.ts` (partial/sub-resource).

- Call the backend exclusively through `const eden = await getEden();` from `@api/client`.
- Export a `<Domain>Service` object exposing only operations backed by real Eden routes (omit unsupported CRUD/search methods on partial/sub-resource services), typed with global backend types from `backend.global.d.mts`, and returning the Eden response directly. Add thin convenience wrappers where helpful (e.g., `approveProgress` / `rejectProgress` delegating to `approve`).
- When the domain supports search, export `normalize<Domain>SearchFilters` using `normalizeSearchFilters(searchParamsInput, z<Domain>SearchFilter)` from `@utils/url-helper`.
- Export React `cache(...)`-wrapped Server Component read helpers for every supported read operation:
    - Detail fetchers call `notFound()` from `next/navigation` on error or missing data.
    - Search fetchers log the error and return `emptySearchData` from `@consts`.

## 3. Build the Server Component Page

Choose the right route group under `frontend/app/`:

- `app/(logged)/` — Authenticated users only (`layout.tsx` enforces `user.requireLoggedIn()`).
- `app/(guest)/` — Unauthenticated users only (`layout.tsx` enforces `user.requireLoggedOut()`).
- `app/` — Public pages (check `user.isLoggedIn()` via `getServerUser()` from `@auth/server_side_service` if needed).

Page guidelines:

- Keep pages 100% **Server Components** with native HTML/CSS (`<Link>` for navigation buttons, `<details>` for disclosures) and export `metadata: Metadata`. Never mark a whole page `"use client"` — mount only minimal `"use client"` leaf islands (e.g., `<IssueProgressForm />`).
- Decompose pages into small, single-responsibility components (e.g., separate list shell, row/item component, and standalone `"use client"` form/dialog islands) rather than putting an entire feature into one monolithic file.
- Parallelize independent async calls with `Promise.all([...])`.
- Wrap async/search-param sections in `<Suspense key={suspenseKey} fallback={<SectionSkeleton />}>`.

## 4. Build Client Forms (`frontend/components/<domain>/*-form.tsx`)

Reference: `frontend/components/issues/report-issue-form.tsx`.

- Mark `"use client"`.
- Infer form values from the generated Zod schema: `type FormValues = z.infer<typeof zWidgetInsertBody>;`.
- Configure `useForm<FormValues>({ resolver: zodResolver(zWidgetInsertBody), defaultValues: ... })`.
- Connect submission with `useEdenForm({ form, onSubmit, onSuccess })` from `@api/hooks/use-eden-form`:
    - `useEdenForm` automatically prevents duplicate submits, maps backend `validationErrors` to `form.setError`, sets `root.serverError`, and shows `sonner` error toasts.
    - In `onSuccess`, call `toast.success(...)`, `router.push(...)`, and `router.refresh()`.
- Wrap `<form onSubmit={execute} noValidate>` in `<FormProvider {...form}>`. Raw HTML inputs (`<input>`, `<textarea>`, `<select>`) and raw form `onSubmit` handlers are forbidden — always use `@/components/inputs/*` + `useEdenForm`.
- For optional `multiple` `ImagePicker` fields whose generated Zod schema uses `.min(1).nullish()`, extend the form schema with `.or(z.array(z.file()).max(0))` and pass `undefined` when empty in `onSubmit`.
- Render `serverError ?? form.formState.errors.root?.message` in a `role="alert"` banner.
- Reuse RHF inputs from `@/components/inputs/*`: `TextInput`, `PasswordInput`, `NumberInput`, `TextAreaInput`, `SelectInput`, `CheckboxInput`, `RadioInput`, `SwitchInput`, `ImagePicker`, `LocationInput`.

## 5. Build Client Actions, URL Filters & Media

- **One-shot / toggle mutations**: Use `useEdenAction` from `@api/hooks/use-eden-action` (reference: `frontend/components/action-buttons/issue-like-button.tsx`).
- **URL filters, search, sort & pagination**: Use `useUrlFilters` from `@/components/filters/use-url-filters` and existing components under `frontend/components/filters/*`.
- **Images**: Always use `<AppImage>` from `@/components/image/app-image` with `sizePreset` (`"hero"` | `"card"` | `"content"` | `"thumbnail"`) for backend storage keys or `isAsset` for `/public` assets. Never use raw `<img>`.
- **Internal navigation**: Always use `next/link` (`<Link>`).

## 6. Style with Stitch Tokens & Verify

- Use the standard Tailwind semantic tokens mapped in `frontend/app/globals.css`:
    - Surfaces & borders: `bg-background`, `bg-card`, `bg-muted`, `bg-secondary`, `bg-primary`, `border-border`, `ring-ring`, `shadow-(--shadow-card)`
    - Text & status: `text-foreground`, `text-muted-foreground`, `text-metadata`, `text-primary-foreground`, `bg-status-pending text-status-pending-foreground`
    - Typography & radius: standard Tailwind utilities (`text-2xl font-bold`, `text-base font-semibold`, `text-sm`, `text-xs`, `font-sans`, `font-mono`, `rounded-lg`/`rounded-xl`) — never legacy `bg-light-*` / `dark:bg-dark-*` or `font-headline` classes.
- Compose `components/ui/*` primitives without modifying them unless explicitly asked.
- Verify from repo root (remember `next.config.ts` sets `typescript.ignoreBuildErrors: true`, so `bun run typecheck` is the real type gate):
    ```bash
    bun run typecheck
    bun run fmt
    ```
