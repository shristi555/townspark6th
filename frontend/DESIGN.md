# Design System: Townspark

**Project Name:** Townspark — Local Civic Issue Reporting & Resolution Platform  
**Primary Brand Surface:** Alice Blue (`#F0F8FF`)  
**Supported Modes:** Light Mode (Civic Daylight) & Dark Mode (Civic Nightwatch)  
**Target Platforms:** Responsive Web Application (Desktop-first & Mobile-adaptive viewports)

---

## 1. Visual Theme & Atmosphere

Townspark embodies **"Transparent Civic Clarity"** — an airy, trustworthy, community-first aesthetic designed so any citizen, regardless of technical familiarity, can report or browse neighborhood issues within seconds.

- **Citizen Experience Atmosphere:** Welcoming, calm, and open. Built upon an **Alice Blue (`#F0F8FF`)** ambient canvas paired with crisp white cards, generous breathing room, unmistakable category iconography, and a clear Floating Action Button (FAB) for one-tap reporting. Visual density is balanced (5/10): structured enough to scan dozens of local reports quickly without feeling bureaucratic or cluttered.
- **Admin & Social Worker Experience Atmosphere:** Focused, authoritative, and operational (density 7.5/10). Shifts from a feed-first consumer layout to a structured left-sidebar municipal workspace with tabular telemetry, side-by-side proof verification drawers, and direct status override controls — visually distinct from the citizen app while sharing the same core brand DNA.
- **Spatial & Motion Character:** Clean spatial separation with zero overlapping text or cluttered floating badges. Micro-interactions are tactile and reassuring — subtle card lift on hover, smooth drawer slide-ins, pulsing `500m` map radius rings during duplicate checks, and skeletal shimmer placeholders while loading locality data.

---

## 2. Color Palette & Roles

Townspark enforces a disciplined cool-toned civic palette anchored by **Alice Blue (`#F0F8FF`)** and a single high-contrast primary interactive accent. Neon glows, purple gradients, and pure `#000000` black are strictly excluded.

### Light Mode — "Civic Daylight" (Default)

- **Alice Blue Canvas** (`#F0F8FF`) — Primary application background across citizen feeds, search headers, and form backdrops; establishes the signature airy Townspark identity.
- **Crisp Porcelain White** (`#FFFFFF`) — Elevated card surfaces, modal dialogs, search inputs, map floating panels, and admin data tables for instant figure-ground contrast against Alice Blue.
- **Soft Glacial Blue** (`#E1EFFA`) — Recessed secondary fills, active filter chip backgrounds, hover highlights, and the translucent `500m` map radius tint.
- **Frost Hairline Border** (`#CFE2F3`) — Subtle `1px` structural borders around cards, form inputs, and table dividers.
- **Deep Civic Navy** (`#0F1D2E`) — Primary text color for headlines, issue titles, navigation active labels, and KPI metrics (replaces pure black).
- **Slate Harbour Gray** (`#4A607A`) — Secondary body text for issue descriptions, locality names, and comment content.
- **Muted Mist Slate** (`#7B91A8`) — Tertiary metadata, timestamps, distances (`240m away`), input placeholders, and inactive icons.
- **Civic Cobalt Blue** (`#1D63DC`) — Singular primary interactive accent used for the Floating Action Button (FAB), primary CTA buttons, active tab indicators, selected map pins, and input focus rings.
- **Deep Cobalt Hover** (`#164EB0`) — Pressed and hover state for primary Civic Cobalt actions.

### Dark Mode — "Civic Nightwatch"

- **Midnight Harbour Canvas** (`#0B131E`) — Primary dark page background tinted toward cool navy-slate so it harmonizes naturally with the Alice Blue palette.
- **Deep Slate Surface** (`#121F2F`) — Primary elevated surface for issue cards, admin tables, and persistent navigation bars.
- **Elevated Night Panel** (`#1A2B40`) — Modals, dropdown menus, active filter pills, and hover row states.
- **Night Hairline Border** (`#243852`) — Clean `1px` structural borders and section dividers in dark mode.
- **Alice Frost Ink** (`#F0F8FF`) — Primary heading and high-emphasis text in Dark Mode, carrying the signature Alice Blue hex directly into dark-theme typography for crisp, low-glare legibility.
- **Cool Silver Slate** (`#9FB3C8`) — Secondary body copy, descriptions, and table cell values.
- **Muted Dusk Gray** (`#688099`) — Tertiary timestamps, helper labels, and disabled states.
- **Luminous Sky Cobalt** (`#4D8DFF`) — Primary action accent, FAB fill, and focus ring calibrated for WCAG AA/AAA contrast on dark slate surfaces.

### Semantic Issue Status & Verification Palette

- **Pending / Open Report:** Warm Amber Ochre (`#B45309` text/icon on `#FEF3C7` pill fill in Light; `#FBBF24` on `#3B280C` in Dark) — Newly reported active issues awaiting municipal action.
- **In Progress:** Civic Cobalt (`#1D63DC` text/icon on `#E1EFFA` pill fill in Light; `#60A5FA` on `#172E4D` in Dark) — Issues acknowledged or actively being worked on.
- **Pending Admin Verification:** Deep Teal Cyan (`#0E7490` text/icon on `#CFFAFE` pill fill in Light; `#22D3EE` on `#11323D` in Dark) — Community-submitted progress update requests awaiting municipal officer or social worker verification.
- **Resolved:** Civic Forest Emerald (`#15803D` text/icon on `#DCFCE7` pill fill in Light; `#4ADE80` on `#113020` in Dark) — Verified fixed and closed issues.
- **Duplicate Alert / Rejected Request:** Terracotta Crimson (`#B91C1C` text/icon on `#FEE2E2` pill fill in Light; `#F87171` on `#3B1619` in Dark) — Used for `500m` duplicate warning banners, rejected update requests, and form validation errors.

---

## 3. Typography Rules

- **Display & Headings Font:** `Plus Jakarta Sans` (SemiBold `600` and Bold `700`). Tight, confident letter-spacing (`-0.02em`) on page titles and modal headers, communicating civic authority without feeling stiff or corporate.
- **Body & UI Controls Font:** `Plus Jakarta Sans` (Regular `400` and Medium `500`). Relaxed line height (`1.55`) and maximum `65ch` reading width on issue descriptions and comments so long citizen reports remain effortless to read.
- **Monospace Metadata Font:** `JetBrains Mono` (Medium `500`). Dedicated to issue reference IDs (`#TS-2048`), proximity distances (`320m away`, `500m radius`), engagement counters in admin tables, and timestamps.
- **Type Scale Hierarchy:**
    - Page Header / Hero Title: `28px–36px` (`1.75rem–2.25rem`), Bold `700`
    - Section & Modal Title: `20px–22px` (`1.25rem–1.375rem`), SemiBold `600`
    - Issue Card Title: `17px` (`1.0625rem`), SemiBold `600`
    - Body Copy & Form Inputs: `15px–16px` (`0.9375rem–1rem`), Regular `400`
    - Status Pills, Category Tags & Metadata: `12px–13px` (`0.75rem–0.8125rem`), Medium `500`
- **Banned Fonts:** Never use `Inter`, generic browser defaults (`Arial`, `Times New Roman`), or decorative serifs anywhere in citizen or admin interfaces.

---

## 4. Category Iconography System

Every issue post, map marker, and category filter chip displays a consistent `2px`-stroke vector icon housed inside a softly rounded `36px × 36px` (`10px` radius) tinted badge container:

1. **Roads & Potholes:** Road-cone / Broken-road vector icon — Soft Slate-Blue badge tint (`#E1EFFA` fill, `#1D63DC` stroke).
2. **Waste & Sanitation:** Waste-bin / Recycling vector icon — Soft Sage-Teal badge tint (`#E0F2FE` fill, `#0284C7` stroke).
3. **Water Supply & Leakage:** Water-droplet / Pipe vector icon — Soft Cyan badge tint (`#CFFAFE` fill, `#0E7490` stroke).
4. **Streetlights & Electricity:** Streetlamp / Lightning-bolt vector icon — Soft Warm-Amber badge tint (`#FEF3C7` fill, `#B45309` stroke).
5. **Drainage & Waterlogging:** Wave / Storm-drain vector icon — Soft Indigo-Slate badge tint (`#E0E7FF` fill, `#3730A3` stroke).
6. **Public Safety & Hazards:** Warning-shield vector icon — Soft Coral-Red badge tint (`#FEE2E2` fill, `#B91C1C` stroke).
7. **Parks & Civic Spaces:** Tree / Park-bench vector icon — Soft Mint-Emerald badge tint (`#DCFCE7` fill, `#15803D` stroke).

---

## 5. Component Stylings

- **Floating Action Button (FAB — Citizen Only):**
    - Pill-extended (`56px` height, `9999px` pill radius on desktop/tablet with `+ Report Issue` icon + label; `56px × 56px` circular icon button on compact mobile scroll) anchored at `24px` from bottom-right viewport edge (`above` bottom mobile navigation bar on small screens).
    - Filled in **Civic Cobalt Blue** (`#1D63DC` Light / `#4D8DFF` Dark) with crisp white icon/label and a cool-tinted floating shadow (`0 10px 24px rgba(29, 99, 220, 0.28)`). Never shown in the Admin interface.
- **Buttons:**
    - **Primary Buttons:** Gently rounded corners (`10px` radius), solid Civic Cobalt Blue fill, crisp white Medium `500` label, subtle `-1px` tactile press feedback, zero neon outer glow.
    - **Secondary / Outline Buttons:** `10px` radius, Crisp Porcelain White surface (`#FFFFFF` Light / `#1A2B40` Dark) with `1px` Frost Hairline Border (`#CFE2F3`) and Deep Civic Navy label.
    - **Ghost / Engagement Buttons (Like, Comment, Share):** Pill-shaped (`9999px` radius), transparent default shifting to Soft Glacial Blue (`#E1EFFA`) on hover, displaying icon + live numeric counter.
- **Issue Cards (Citizen Feed):**
    - Generously rounded corners (`16px` radius), Crisp Porcelain White fill (`#FFFFFF` Light / `#121F2F` Dark), `1px` Frost Hairline Border (`#CFE2F3` Light / `#243852` Dark), and a whisper-soft cool shadow (`0 4px 14px rgba(15, 29, 46, 0.04)`).
    - Structured cleanly into 4 non-overlapping zones: (1) Top metadata row with Category Icon Badge, Locality Pill, Distance, and Status Pill; (2) `16:10` rounded (`12px`) evidence photo thumbnail; (3) Issue title + 2-line truncated description; (4) Footer divider with Reporter Avatar/Name, "+N co-reporters" badge, Like toggle, and Comment count.
- **Admin Containers & Data Tables:**
    - Tighter, utilitarian corner radius (`10px`), flat Crisp Porcelain White fill with `1px` structural borders, sticky table headers tinted in Alice Blue (`#F0F8FF` Light / `#1A2B40` Dark), monospace numeric columns for **Likes**, **Comments**, **Reporters Count**, and **Update Requests Count**, and inline **Status Override Dropdowns**.
- **Inputs, Search & Filter Bars:**
    - `10px` rounded corners (Search Bar uses `9999px` pill shape in the top citizen header), `44px` minimum height for effortless touch accessibility, Crisp Porcelain White background, `1px` `#CFE2F3` border, and `2px` Civic Cobalt focus ring. Labels always sit cleanly above inputs with helper or validation text below (no floating labels).
- **Map Pins & 500m Duplicate Radius Overlay:**
    - Custom teardrop/circular map pins housing each issue's **Category Vector Icon** and framed by a `3px` status-colored ring (Amber = Pending, Cobalt = In Progress, Emerald = Resolved).
    - Duplicate check maps render a translucent Soft Glacial Blue (`rgba(29, 99, 220, 0.12)`) circle with a dashed `2px` Civic Cobalt perimeter denoting the exact `500m` verification radius around the citizen's selected pin.
- **Modals, Drawers & Verification Banners:**
    - Modals use `18px` rounded corners with a frosted navy backdrop (`rgba(15, 29, 46, 0.45)` with `6px` blur).
    - Side-by-side comparison cards inside the **500m Duplicate Verification Modal** and **Admin Update Request Inspector** use clear visual labels ("Your Selected Location" vs. "Existing Active Report — 140m Away" or "Original Report" vs. "Citizen Update Proof").
- **Loaders & Empty States:**
    - Skeletal shimmer blocks tinted in Soft Glacial Blue (`#E1EFFA`) matching card and table row geometry (no generic spinning circles).
    - Empty states use minimal line-art civic illustrations (e.g., a calm neighborhood street outline) with plain-language guidance ("No active potholes reported in Ward 4 — tap + Report Issue if you spot one").

---

## 6. Layout & Role Separation Principles

1. **Strict Role Interface Separation (Citizen vs. Admin):**
    - **Citizen Workspace:** Sticky `68px` top navigation bar (Townspark logo, Current Region/Locality Selector Pill keeping feed scoped to the user's country/municipality, Global Search input, Light/Dark Mode toggle, Login / User Profile button). Content uses a centered `1280px` max-width container on Alice Blue (`#F0F8FF`) canvas: either a 2-column asymmetric layout (`300px` sticky Filter & Locality Sidebar + `1fr` Issue Feed) or a full-bleed Split Map Explorer (`420px` scrollable issue list + `1fr` interactive map), accompanied by the bottom-right **Floating Action Button (FAB)**.
    - **Admin / Municipal Officer & Social Worker Workspace:** Persistent `260px` left vertical navigation rail (stamped with an unmistakable **"Municipal Officer / Admin Portal"** pill badge) paired with a fluid workspace canvas (`1440px` max content width). Features 4-card operational KPI summary strip, dense multi-filter issue tables, engagement stat columns, and a slide-over `520px` Verification & Status Override Inspector. No citizen FAB appears here.
2. **Guest-Friendly Progressive Disclosure:**
    - Browsing active local issues, searching by locality/category/status/reporter, viewing maps, and reading progress timelines work immediately **without login barriers**. Clicking Like, Comment, Update Request, or the `+ Report Issue` FAB prompts authentication cleanly if the visitor is signed out.
3. **Responsive & Mobile-First Rules:**
    - **Desktop (`>= 1024px`):** Persistent filter rail + feed grid or split list/map view; left sidebar for Admin.
    - **Tablet (`768px–1023px`):** Collapsible filter drawer; 2-column card grid or toggleable map/list.
    - **Mobile (`< 768px`):** Strict single-column vertical feed with zero horizontal overflow; horizontal scrollable Category Icon Chip strip below the sticky locality/search header; bottom navigation bar (`Explore`, `Map`, `My Reports`, `Profile`) with the prominent `+ Report` FAB docked cleanly above; map explorer converts its side list into a draggable bottom sheet; minimum `44px × 44px` tap targets on every control.

---

## 7. Anti-Patterns (Strictly Banned)

- **No Generic AI Purple/Neon Aesthetics:** No purple gradients, no glowing neon buttons, no cyberpunk dark-mode shadows.
- **No Pure Black (`#000000`):** Always use Deep Civic Navy (`#0F1D2E`) for dark text and Midnight Harbour (`#0B131E`) for dark-mode canvas.
- **No Raw Emojis as UI Icons:** All category badges, navigation items, and status tags must use crisp, uniform `2px`-stroke vector icons.
- **No `Inter` or Serif Fonts:** Use `Plus Jakarta Sans` + `JetBrains Mono` across all screens.
- **No Overlapping Text over Issue Photos:** Never place white headline text directly on top of uploaded citizen street photos (citizen photos vary wildly in brightness). Keep photos in dedicated framed containers with text on solid surfaces.
- **No Cross-Region Clutter:** Never mix unrelated countries/cities in sample UI copy (e.g., keep a screen consistently scoped to one realistic locality such as Kathmandu / Lalitpur wards so location-scoped filtering feels authentic).
- **No Fake Round Marketing Claims:** Avoid meaningless SaaS filler ("99.99% Uptime", "Next-Gen AI Civic Synergy", "John Doe", "Acme City"). Use realistic municipal wards, realistic neighborhood names, and concrete civic reports.
