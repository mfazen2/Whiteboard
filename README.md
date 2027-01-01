# Whiteboard

**Whiteboard** is a hosted visual website builder for blogs, personal sites, small businesses, and simple stores.

Repository: <https://github.com/mfazen2/Whiteboard>

**Current status: Phase 0 — local-first prototype.** The app includes public Home, About, and Profile pages, a local website collection, and the visual editor. Websites, profile details, and snap preferences live only in this browser's `localStorage`; accounts, backend persistence, hosted publishing, billing, blog, and commerce are not wired yet. The shared document model, CSS compiler, static HTML export, and Docker development services are in place.

## What works now

- **Public pages and website collection.** `/` is a marketing Home page, `/about` explains the product, and `/profile` shows an editable local profile plus the collection of websites in this browser. From Profile you can create a site from a template or blank, open a site in the studio, duplicate it with fresh IDs, or delete it (the last site is kept). The editor lives at `/studio?site=<siteId>`; the Whiteboard mark in the top-left always returns to `/`. Unknown paths show a useful not-found page.
- **Hybrid layout.** Sections, stacks, rows, and grids use normal flow layout. A **Free canvas** lets you place elements at exact coordinates; it scales cleanly with its container and stacks into a single column on smaller screens without horizontal overflow at desktop, tablet, or mobile widths.
- **Drag and drop.** Drag blocks from the Add panel into the page or onto a canvas. A blueprint line, ghost rectangle, or container highlight previews the exact target. Clicking a block adds it to the current selection; blocks added to an empty page root are wrapped in a section automatically.
- **Canvas manipulation and snapping.** Drag free elements to reposition them, resize them with eight handles, and use the Layers panel to reorder, indent, outdent, duplicate, or delete. Position changes inside a canvas preserve layer/reading order. A **Snap** popover above the canvas toggles canvas-edge/center alignment, alignment to other elements, and an optional 4/8/16px grid; alignment guides appear while dragging or resizing, and snapped moves settle with a quick (140ms) transition. Hold **Shift** while dragging, resizing, or dropping a block to move freely without snapping.
- **Layers.** The tree is keyboard accessible; toolbar buttons mirror the layer operations. Layer order controls reading order, including how a canvas stacks.
- **Multiple pages.** The site's Home page lives at `/`; add, rename, switch, duplicate, and delete pages from the Pages tab or switch quickly in the top bar. Each other page has its own editable path. Changing a page's path automatically updates internal buttons that link to it, and buttons can be pointed at a page from the Inspector.
- **Templates.** The Templates gallery offers a Neutral starter plus Blog, E-commerce, Art portfolio, Creative studio, Café, and Personal skeletons. Applying a template is undoable and packs multiple linked pages, sample copy, and layouts — all in the neutral Mono theme so no visual identity is forced on the user. New websites created from Profile start from the same templates.
- **Themes.** Twelve curated palettes — from the crisp, high-contrast Mono default to the dark Midnight palette and warm or cool examples like Sand, Berry, Citrus, Lavender, Graphite, Forest, Clay, Ocean, and Plum — plus font pairings, per-role color editing, and contrast warnings. Element styles can follow theme tokens or use custom literal colors; custom colors survive palette changes. Clicking Theme with an element selected opens site theme settings; clicking it again returns to the last selected element and its canvas selection.
- **Animations.** Entrance presets (fade, rise, slide from left/right, zoom) with load or scroll triggers, duration, delay, easing, and travel distance, plus hover lift/zoom. Motion respects `prefers-reduced-motion` and fails visible when JavaScript is unavailable.
- **Preview.** Edit and Preview modes, a replay control, desktop/tablet/mobile widths, and scaled canvas rendering. Preview uses a real fixed-height viewport inside the iframe so scroll-triggered motion behaves like a published page.
- **Undo/redo and shortcuts.** Buttons and keyboard shortcuts for undo, redo, duplicate, delete, deselect, and exit-preview. Shortcuts work whether focus is in the Whiteboard shell or the canvas iframe.
- **Static export.** “Export HTML” downloads a self-contained page (plain HTML, compiled CSS, a tiny motion script, no editor or framework runtime). `pnpm export:demo` produces the same output from the CLI.
- **Local persistence.** Websites and profile details autosave to `localStorage`; reloading restores the collection and the studio returns to the active site's Home page. “New blank site” resets the current site to a blank project. Previous single-site drafts and schema-1 documents are migrated into the collection and their old keys are removed on first load. Snap preferences are saved separately under `whiteboard:snap:v1`.

## Quick start

Prerequisites:

- Node 26 LTS (`node --version` should be `v26.x`; `.nvmrc` pins `26`)
- pnpm 9 (`corepack enable` or install pnpm)
- Docker with Compose v2 (for the local backend services)

```bash
pnpm install
pnpm dev
```

Open **http://127.0.0.1:5173**. Routes are `/` (Home), `/about`, `/profile`, and `/studio?site=<siteId>` (editor). The canvas sandbox is served separately at **http://127.0.0.1:5174** and is loaded inside the editor iframe. Use `127.0.0.1` consistently; the sandbox verifies its parent origin.

Useful commands:

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start Whiteboard (5173) and the sandbox (5174) together |
| `pnpm build` | Production-build both frontends |
| `pnpm typecheck` | Type-check the TypeScript packages and scripts |
| `pnpm test` | Run Vitest unit tests (document model, compiler, renderer, security) |
| `pnpm test:e2e` | Run Playwright editor tests (starts `pnpm dev` if it is not already running) |
| `pnpm export:demo` | Compile the neutral starter to `examples/export-demo/index.html` |

If Playwright cannot launch Chromium, install its browser once with `pnpm exec playwright install chromium`. On a minimal Ubuntu/WSL image, the Chromium binary also needs `libnspr4`, `libnss3`, and `libasound2t64` (or run `pnpm exec playwright install-deps chromium`). The active shell must resolve Node 26; non-login tooling shells may still point at an older system Node, so check `node --version` before running scripts.

## Local services (Docker)

```bash
cp .env.example .env   # optional: contains the same local-development defaults
docker compose up -d
docker compose ps
```

| Service | Host address | Credentials / notes |
| --- | --- | --- |
| Postgres 16 | `localhost:5433` | user / password / database: `whiteboard` |
| Redis 7 | `localhost:6380` | local development only |
| RustFS (S3-compatible blob storage) | `localhost:9000` (S3 API), `localhost:9001/rustfs/console/` (console) | access key `whiteboard`, secret `whiteboard_dev_secret`, bucket to create: `whiteboard` |

Ports 5433/6380/9000/9001 avoid conflicts with other local projects. The Compose project is named `whiteboard` and uses its own named volumes. These services are provisioned for the upcoming backend phases; the Phase 0 editor does not call them yet. RustFS replaces MinIO in Compose because the MinIO images are no longer publicly pullable.

## Repository layout

```text
apps/
  studio/        JavaScript + React SPA (Vite): editor shell, page manager, template gallery, inspector, history
  sandbox/       JavaScript + React preview runtime loaded in a separate-origin iframe
packages/
  document/      TypeScript: node schema, defaults, theme tokens, commands, project/pages, templates, sanitizers
  compiler/      TypeScript: theme/design-token resolution, deterministic CSS generation
  renderer/      TypeScript + React: shared UI renderer and pure static HTML serializer
e2e/             Playwright tests for the editor
scripts/         CLI export proof
compose.yaml     Postgres, Redis, RustFS
```

The app code in `apps/` is modern JavaScript/JSX. The backend-facing and shared packages are TypeScript. Vite aliases the workspace packages to their source entries for development so the same renderer and compiler are used everywhere without a separate build step.

## Architecture notes

### Document model

A site is stored as a versioned project with an ordered list of pages:

```ts
SiteProject {
  schemaVersion: 2
  id, name
  theme: { name, colors, fonts }
  pages: SitePage[]         // at least one; the page at path "/" is home
}

SitePage {
  id, name, path            // for example "Home" at "/" or "Blog" at "/blog"
  root: PageRootNode { id: 'root', type: 'page', children: Node[] }
}

Node {
  id, type,
  props,          // component-specific fields (text, level, href, label, alt, aspect, canvas dimensions)
  style,          // typed style fields; colors are theme token refs or literal hex
  children?,      // containers only
  placement?,     // { x, y, w, h? } for direct children of a canvas, in design pixels
  motion?         // entrance and hover specs
}
```

Page management lives in `packages/document/src/project.ts`: adding, renaming, path validation, duplication with fresh node IDs, deletion, internal-link remapping, and legacy migration. Path changes rewrite exact internal button links across every page (so a link to `/blog` follows the page to `/journal`), while external URLs, hashes, and mailto links stay untouched. Deleting a page turns incoming links into `#`.

All node edits still go through pure commands in `packages/document/src/commands.ts` (`insert`, `move`, `remove`, `setProps`, `setStyle`, `setMotion`, `setPlacement`, `setTheme`, `rename`). Those commands operate on the single-page `SiteDocument` view produced by `toPageDocument(project, pageId)`, which is also exactly what the sandbox, renderer, and compiler consume. The Whiteboard history hook stores the whole project, so undo/redo spans element edits, page operations, and applying templates; rapid input edits and entire resize gestures collapse into single undo steps.

Templates are pure builders in `packages/document/src/templates/` (`blog`, `shop`, `portfolio`, plus the neutral starter). Every template uses the neutral Mono palette and system fonts, with sample copy and the built-in neutral placeholder artwork. No template introduces literal custom colors.

The browser-local collection uses the key `whiteboard:sites:v1:cell`:

```ts
Collection {
  version: 1
  profile: { name, handle, bio, location }
  sites: SiteRecord[]        // at least one; each owns its project id
}

SiteRecord {
  id, name, createdAt, updatedAt
  project: SiteProject       // project.id matches the record id
}
```

On first load, a previous single-site project at `whiteboard:site:v2:cell` is wrapped into a collection; if that key is absent, a schema-1 single-page document at `whiteboard:draft:v1:cell` is migrated into a one-page project and wrapped instead. The old keys are removed. Profile and collection data remain local-only until accounts and backend persistence exist.

### Rendering and styling

One renderer and one style compiler serve the editor iframe, previews, and export.

- Numeric lengths compile to `calc(<designValue> * var(--u))`. Outside a canvas, `--u` is `1px`. On a canvas, `--u` is `calc(100cqw / designWidth)`, so the whole composition scales proportionally with the canvas width.
- A canvas is a CSS container (`container-type: inline-size`) with an aspect ratio. Its direct children are absolutely positioned using canvas-relative values.
- At the configured stack breakpoint, a media query resets the canvas to a flex column, sets `--u: 1px`, and returns children to normal flow. Saved positions are untouched, so the composition returns at larger widths.
- A canvas always takes the available width; inline-size containment otherwise leaves an auto-width flex child with zero intrinsic width.
- Multi-column grids collapse to one `minmax(0, 1fr)` column at mobile widths by default. Direct children of grids and rows keep intrinsic widths, so buttons and text do not stretch to fill a cell unless they are wrapped in a layout container.
- Overflow is clipped at the page root/body and stacked canvases, and canvas children are capped to their container, so long labels, wide images, and free positions do not create horizontal page scroll at desktop, tablet, or mobile widths.
- Canvas snapping exists only in the editor sandbox: pointer drags and resizes compute alignment guides against the canvas and sibling elements, optionally fall back to a 4/8/16px grid, and are bypassed while Shift is held. Guide geometry is passed to the overlay as viewport pixels; the sandbox owns the quick 140ms placement transition.
- Styles are validated and clamped before compilation. Colors accept only theme tokens or hex literals; invalid numbers are omitted; no user-authored CSS is accepted.
- Animations only animate opacity and individual `translate`/`scale` properties, never layout. Keyframes are emitted only for presets that are actually used.

### Editor ↔ sandbox security boundary

The canvas is rendered in an iframe on a different origin from the Whiteboard editor, with `sandbox="allow-scripts allow-same-origin"` (no top navigation, forms, popups, or modals). In development that means `127.0.0.1:5173` (Whiteboard) and `127.0.0.1:5174` (sandbox).

- Whiteboard and the sandbox communicate only with `postMessage`.
- Whiteboard accepts messages only from its iframe's `contentWindow` and the configured sandbox origin, and checks a per-session random nonce on every message after the handshake.
- The sandbox accepts messages only from an allowed Whiteboard origin and its parent window. It has no Whiteboard cookies, storage, or privileged APIs.
- The sandbox sends `sandbox:ready`, receives `init` with the document, mode, and selection, and then receives full document snapshots and selection/mode updates. Whiteboard does not reach into the iframe DOM; the sandbox owns hit-testing, selection rectangles, drag/resize gestures, and drop indicators.
- Link clicks are neutralized inside the sandbox in every mode. In edit mode, content selection is disabled so pointer gestures own selection; preview restores normal text selection.
- The sandbox renders previews only. It never publishes or writes data.

The preview iframe is reloaded only by Vite HMR; in production the nonce and origin checks remain mandatory. For deployment, serve Whiteboard and the sandbox from distinct origins and set `VITE_SANDBOX_URL` (Whiteboard) and `VITE_STUDIO_ORIGIN` (sandbox) at build time.

### Static export

`packages/renderer/src/static-html.ts` mirrors the React renderer's markup as a pure string serializer. Using the pure serializer avoids importing a server renderer into the browser bundle and gives deterministic, plain HTML.

“Export HTML” compiles the active page through the same single-page view. For the Home page the file is `<site>.html`; other pages are downloaded as `<site>-<page>.html`. Multi-page site bundles are not built yet, so links to other pages are not resolved inside a standalone single-page export.

`compileStandaloneHtml` combines:

- the rendered `<main class="site-root" data-mode="publish">` markup,
- the compiled CSS,
- a tiny inline script that adds `motion-ready` and uses `IntersectionObserver` to reveal scroll-triggered elements (falling back to visible when reduced motion is requested, when IntersectionObserver is unavailable, or when the observer fails).

Parity between the React renderer and the static serializer is covered by tests across publish, preview, and edit modes.

### Sanitization summary

- Links: `http(s)`, `mailto:`, `tel:`, root-relative paths, and `#` fragments only. Everything else becomes `#`.
- Images: `http(s)`, root-relative paths, and base64 raster data images only. SVG data URLs and arbitrary `data:` URLs are rejected; the built-in neutral placeholder is applied by the renderer as a fallback.
- Text and attributes: escaped in both the React and static renderers.
- CSS: colors are hex or theme variables; numeric values are finite and clamped; user CSS is not accepted.
- `compileStandaloneHtml` escapes the document title and never embeds untrusted markup as script.

## Phase 0 boundaries and known gaps

Not built yet (tracked for later phases):

- TypeScript backend, Postgres-backed sites/workspaces, Redis caching, authentication, and server-side draft snapshots. The Profile page, websites, and drafts currently live in one browser's `localStorage`; there is no sign-in, multi-device sync, or published profile URL yet.
- Hosted publishing/runtime, custom domains, CDN purging, signed preview links, and export ZIPs. Export is still single-page: the button downloads the active page only, so cross-page links are not bundled yet.
- Page management is intentionally basic: the first page at `/` is always Home (there is no “set as home” or page-reorder control yet), no per-page SEO metadata, and internal-link remapping matches exact paths only (not links containing query strings or fragments).
- Per-site Hosting/Monetization passes, Stripe Billing, entitlements, and grace/suspension flows.
- Blog publishing, forms, working commerce, media uploads, and asset management. The Blog and E-commerce templates are static layout skeletons: sample articles are ordinary pages, and “Add to cart” buttons are placeholders until commerce is wired.
- Responsive style authoring: Whiteboard currently authors one set of style values. Tablet/mobile previews exercise fluid CSS and automatic canvas stacking, but per-breakpoint style overrides and manual canvas positions are not editable yet.
- Canvas details: z-order is layer order; there is no independent z control, auto-scroll while dragging, or keyboard resizing. Moving a node inside the same canvas preserves layer order; dropping a node from another parent appends it to the canvas layer list.
- Fonts use system stacks only (no uploaded or curated webfonts yet).
- Tutorial mode and first-use guidance, richer starter layouts, and neutral default improvements are Phase 2 work. Templates remain structural skeletons in the neutral Mono theme, with placeholder artwork.
- No multiplayer, comments, version history UI, custom code, or plugin SDK.

Production hardening still to do: CSP headers and nonce/hash policy for served pages, server-side authorization and tenancy tests, upload re-encoding pipeline, webhook idempotency tests, rate limiting, observability, backups, and load/performance testing.

## Next phases

1. **Authoring core:** responsive style overrides, stronger pointer/keyboard ergonomics, shared header/footer, page reordering/home selection, per-page SEO, media library, server-backed autosave and revisions.
2. **TypeScript backend and persistence:** Fastify API, Drizzle/Postgres schema, object storage adapters, Redis caching, auth and workspace scoping.
3. **Compile, publish, and export runtime:** worker pipeline, immutable artifacts, multi-page export bundles, hosted runtime, domains, cache invalidation, and rollback.
4. **Billing and entitlements:** per-site Hosting and Monetization passes with server-side enforcement.
5. **Blog, forms, and commerce:** post models, collection bindings, submissions, Stripe Connect Checkout, and order records.

See the conversation plan for the full product and commercial model.
