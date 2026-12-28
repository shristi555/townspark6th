# Townspark Frontend — Agent Rules

Follow the root [AGENTS.md](../AGENTS.md) plus these frontend-specific rules.

## Directory Layout & Path Aliases

- `app/` — Next.js 16 App Router pages, layouts (`(logged)/`, `(guest)/`), and `globals.css` (Stitch Tailwind v4 tokens).
- `components/` — Reusable UI: `inputs/` (RHF inputs), `ui/` (shadcn primitives), `image/` (`<AppImage>`), `filters/`, `issues/`, `auth/`, `map/`, `action-buttons/`.
- `lib/` — `api/eden/`, `api/generated/zod.gen.ts`, `api/hooks/` (`use-eden-form.ts`, `use-eden-action.tsx`), `auth/`, `services/`, `image/`, `utils/`.
- `hooks/`, `providers/` (`auth-provider.tsx`), `icons/`, `backend.global.d.mts`.

**Active path aliases** (`frontend/tsconfig.json`):
`@api/client` (`./lib/api/eden/index.ts`), `@api/*` (`./lib/api/*`), `@auth/*` (`./lib/auth/*`), `@utils/*` (`./lib/utils/*`), `@consts` (`./lib/const.ts`), `@/components/*`, `@/lib/*`, `@icons/*`, `@providers/*`, `@/*` (`./app/*`).

> **Pitfall**: Ignore stale `./src/*` aliases in `frontend/tsconfig.json` (`@models/*`, `@services/*`, `@seo/*`) — use `@models` and `@/lib/services/*`.

---

## Global Backend Types & Generated Zod Schemas

- Backend PascalCase types (`Issue`, `IssueDetails`, `IssueInsertBody`, `IssueCategory`, `BackendErrorFormat`, `AppUser`, `LatLong`, etc.) are declared **globally** in `frontend/backend.global.d.mts`. Use them directly — never redefine backend DTO interfaces.
- Import runtime Zod schemas from `@models` (e.g., `zIssueInsertBody`, `zIssueSearchFilter`, `zBackendErrorFormat`) rather than hand-writing duplicate validation schemas.
- Never edit `backend.global.d.mts` or `lib/api/generated/zod.gen.ts`; run `bun run generate` from the repo root when backend contracts change.

---

## API, Services & Data Fetching (`lib/services/` & `lib/api/`)

Reference: `lib/services/issue-service.ts`.

- All backend HTTP calls must go through `const eden = await getEden()` (`@api/client`) inside `lib/services/<domain>-service.ts`. `getEden()` automatically uses `getServerEden()` (with forwarded cookies/headers) on the server and `edenClient` (`credentials: "include"`) in the browser.
- **Never** call backend endpoints with raw `fetch(...)` (sole exception: `AuthService.getGoogleLoginUrl()` for full-page OAuth 302 redirects).
- **Partial & sub-resource services** (e.g., `lib/services/issue-progress-service.ts`, `lib/services/profile-service.ts`): Expose only methods backed by real Eden routes (omit unsupported CRUD/search methods), type inputs with global backend types from `backend.global.d.mts`, and add thin convenience wrappers where helpful (e.g., `approveProgress` / `rejectProgress` delegating to `approve`).
- Wrap every supported Server Component read helper in React `cache(...)` (`fetchIssueById`, `fetchIssueProgressById`, `searchIssues`, `searchCategories`), calling `notFound()` on detail misses and returning `emptySearchData` (`@consts`) on search errors.
- Normalize URL query params with `normalizeSearchFilters(...)` (`@utils/url-helper`) + the generated `z*SearchFilter` schema.
- **Client forms**: Always use `useEdenForm` (`@api/hooks/use-eden-form`) for double-submit protection, `zBackendErrorFormat` parsing, per-field `form.setError`, `root.serverError`, and `sonner` error toasts.
- **Non-form client mutations** (likes, deletes, toggles): Always use `useEdenAction` (`@api/hooks/use-eden-action`) with `useTransition` and automatic error toasts.

---

## Next.js App Router, Auth & URL State

Reference: `app/page.tsx`, `app/(logged)/layout.tsx`.

- **0-JS & Minimal-Client-Island Policy**: Default to **React Server Components** and native HTML/CSS (`<Link>`, `<details>`) for all pages, layouts, and navigation buttons. Never mark a whole page or parent container `"use client"` — isolate `"use client"` strictly to small interactive leaf islands (forms, action buttons).
- **Small Single-Responsibility Components (No Monoliths)**: Never build a page or feature as a huge monolithic file. Decompose pages and new UI into small, focused, reusable components with a single responsibility (e.g., separate SSR list shells, row/card items, and individual `"use client"` action/dialog islands). Apply this to all new components without unnecessarily refactoring unrelated existing files.
- Wrap async or search-param-dependent sections in `<Suspense key={...} fallback={<Skeleton />}>`.
- **Auth route groups**:
    - Authenticated pages live in `app/(logged)/` (`layout.tsx` enforces `const user: AppUser = await getServerUser(); user.requireLoggedIn();`).
    - Guest-only pages live in `app/(guest)/` (`requireLoggedOut()`).
    - Always give `user` an explicit `: AppUser` annotation when calling `requireLoggedIn()` / `requireLoggedOut()` (TS2775).
    - Client components read auth state via `useAuth()` from `@providers/auth-provider`.
- Manage URL-backed search, filter, sort, and pagination state with `useUrlFilters` (`@/components/filters/use-url-filters`) and existing `components/filters/*` components.

---

## Forms, Inputs, Images, Links & Styling

Reference: `components/issues/report-issue-form.tsx`, `components/image/app-image.tsx`, `app/globals.css`.

- **Forms**: Exclusively use `FormProvider` + `useForm` + `zodResolver(z...)` + `useEdenForm` + `@/components/inputs/*` (`TextInput`, `PasswordInput`, `NumberInput`, `TextAreaInput`, `SelectInput`, `CheckboxInput`, `RadioInput`, `SwitchInput`, `ImagePicker`, `LocationInput`). Raw HTML inputs (`<input>`, `<textarea>`, `<select>`) and raw form `onSubmit` handlers are forbidden. For optional `multiple` `ImagePicker` fields whose generated Zod schema uses `.min(1).nullish()`, accept empty arrays in the form schema (`.or(z.array(z.file()).max(0))`) and pass `undefined` when empty in `onSubmit`.
- **Images**: Render all images with `<AppImage>` (`@/components/image/app-image`), setting `sizePreset` (`hero` | `card` | `content` | `thumbnail`) for backend S3 storage keys or `isAsset` for `/public` files. **Never** use raw `<img>` (`nextjs/no-img-element`).
- **Links**: Always use `next/link` (`<Link>`) for internal navigation (`nextjs/no-html-link-for-pages`).
- **Tailwind Semantic Tokens & Central Layout** (`app/globals.css`): Use the standard Tailwind semantic tokens mapped in `globals.css` (`bg-background`, `bg-card`, `bg-muted`, `bg-secondary`, `bg-primary`, `text-primary-foreground`, `text-foreground`, `text-muted-foreground`, `text-metadata`, `border-border`, `ring-ring`, `shadow-(--shadow-card)`, status tokens like `bg-status-pending text-status-pending-foreground`, and standard Tailwind typography/radius utilities like `text-2xl font-bold`, `text-base font-semibold`, `text-sm`, `text-xs`, `font-sans`, `font-mono`, `rounded-lg`/`rounded-xl`) — never use legacy `bg-light-*` / `dark:bg-dark-*` or `font-headline` classes. `AppLayout` and `Navbar` own the main page width (`--layout-max-width`) and horizontal padding via `page-container`; child pages and components must not add nested `max-w-7xl` or outer page padding unless the UI specifically requires a narrow container. Combine classes with `cn()` (`@/lib/utils`) and use `lucide-react` icons.
- **UI Primitives**: Treat `components/ui/*` (shadcn `base-vega` / `@base-ui/react`) as low-level primitives — compose them rather than modifying them unless explicitly requested.
- **UI Craft & Visual Guardrails**:
    - **No decorative badges above sections**: Do not place pill badges, eyebrow chips, or status/micro badges above section headings; let clear typography and spacing carry hierarchy.
    - **Real imagery on every key page**: Include at least one real visual (product photo, UI screenshot, or real community/editorial photo) on every meaningful page, and whitelist any remote image host in `frontend/next.config.ts` (`images.remotePatterns`).
    - **No redundant step numbering**: Do not prefix `01`, `02`, `03` above steps already in reading order — let strong verbs and content carry the sequence.
    - **Vary layout rhythm**: Do not repeat identical uniform cards (same size, fill, icon chip, bold label, grey paragraph) across consecutive sections; vary layouts from one section to the next (editorial splits, typographic bands, visual showcases, asymmetric grids).
- **Typecheck Pitfall**: `next.config.ts` sets `typescript.ignoreBuildErrors: true`, so `bun run build:frontend` does **not** catch TypeScript errors. Always run `bun run typecheck` (`oxlint` type-aware) and `bun run fmt`.

---

## Quick Do / Don't Reference

| Do                                                                                        | Don't                                                                           |
| :---------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------ |
| Call backend via `getEden()` inside `lib/services/*-service.ts`                           | Never use raw `fetch` for backend endpoints                                     |
| Use global types from `backend.global.d.mts` & `z*` from `@models`                        | Never duplicate backend DTOs or hand-write duplicate Zod schemas                |
| Use `useEdenForm` + `@/components/inputs/*` for forms; `useEdenAction` for actions        | Never wire raw `<input>` elements or hand-parse `BackendErrorFormat`            |
| Use `<AppImage>` and Next `<Link>`                                                        | Never use raw `<img>` or `<a href="/...">` for internal routes                  |
| Compose `components/ui/*` with standard Tailwind semantic tokens from `globals.css`       | Never edit `components/ui/*` primitives or use legacy `light-*`/`dark-*` tokens |
| Decompose pages into small, single-responsibility SSR components + minimal client islands | Never build monolithic pages/components or mark whole containers `"use client"` |
| Run `bun run typecheck` and `bun run fmt`                                                 | Never rely on `next build` alone for typechecking                               |

**Step-by-step How-To Guides**:

- [Frontend Feature Guide](../.agents/skills/townspark-frontend-feature/SKILL.md)
- [Codegen & Dialect Sync Guide](../.agents/skills/townspark-codegen-sync/SKILL.md)

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
