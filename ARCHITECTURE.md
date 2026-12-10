# Architecture

## Goals that shaped it
1. **Privacy by construction:** files are processed in the browser, so there is no server that could leak them.
2. **Fast first paint and good SEO:** every page is prerendered to static HTML, and tool engines load only when needed.
3. **Honesty:** what the UI says about a tool (privacy, offline, formats) comes from one registry entry, so it can't drift from reality.

## Overview

```
src/
  registry/      Single source of truth: tools.ts (metadata, SEO, FAQ), categories.ts, helpers
  lib/           Framework-free logic (unit tested): search, pdf/, image/, json, qr, text/, zip, filetype, seo, routes, store
  workers/       Web Workers: image.worker.ts (OffscreenCanvas), pdf.worker.ts (pdf-lib)
  tools/         One folder per category; each tool UI is a lazily loaded default export
  components/    Shared UI: ui/ primitives, tool/ (dropzone, results, run bar, compare slider), pdf/
  hooks/         useTask (cancellable jobs with progress), usePdfFiles, useToolSearch, useObjectUrl
  pages/ layouts/ App.tsx main.tsx entry-server.tsx
scripts/         prerender.mjs, serve.mjs, copy-vendor.mjs, generate-assets.mts
tests/           unit/ (Vitest, Node) · e2e/ (Playwright, real browser)
```

## Rendering and routing
- **React 19, React Router (declarative routes), Tailwind 4.** URLs look like `/<category>/<tool>`, and `src/lib/routes.ts` resolves them from the registry.
- **Prerendering** (`npm run build`): Vite builds the client, then an SSR bundle of `entry-server.tsx`. `scripts/prerender.mjs` renders each route with `react-dom/static` and injects per-page `<head>` tags from `lib/seo.ts`. That covers the title, description, canonical URL, Open Graph image, and BreadcrumbList/WebApplication JSON-LD. It writes `dist/<route>.html`.
- **No inline scripts in prerendered HTML.** Before rendering a tool page, its lazy component is preloaded (`tools/components.ts → preloadTool`), so React never suspends. `progressiveChunkSize: Infinity` stops React from outlining large boundaries. The prerender step **fails the build** if a page contains an inline `<script>`, because the CSP would block it.
- **Hydration:** `main.tsx` preloads the current tool's chunk before `hydrateRoot`, so hydration matches the server HTML without a fallback flash. Values read from localStorage (favorites, recents, theme) go through `useSyncExternalStore` with an empty server snapshot, which keeps the server and client HTML identical.
- Dropzones keep their buttons disabled until hydration, so a file picked before React is ready isn't silently lost.

## Processing engines
| Engine | Where it runs | Loaded |
|---|---|---|
| Image encode/resize (`lib/image/core.ts`) | Worker pool using OffscreenCanvas; falls back to the main thread on browsers without it | with the image tool chunk |
| pdf-lib (`@cantoo/pdf-lib`, a maintained fork with decryption) | `pdf.worker.ts`; one worker per job, terminated afterwards (frees memory, makes cancel instant) | on first PDF operation |
| pdf.js (legacy build) | Its own worker for parsing, main-thread canvas for rendering thumbnails and pages | on first PDF tool use; fonts, cmaps and wasm are served from `/vendor/pdfjs/` (same origin) |
| fflate | its own async workers | when zipping |
| qrcode | main thread | QR tool chunk |

**Device awareness** (`lib/device.ts`): image concurrency is `cores − 1`, capped at 4, cut to 2 at ≤ 4 GB and 1 at ≤ 2 GB (as reported by `navigator.deviceMemory`). Low-memory devices get a warning.

**Cancellation:** `useTask` hands each job an `AbortSignal`. PDF workers are terminated, rendering loops check the signal between pages, and image workers are terminated on "Clear all" or when leaving the page.

**Memory hygiene:** object URLs are revoked on removal and unmount, canvases are shrunk to 0×0 after encoding, and pdf.js documents are destroyed when removed.

## Tool chaining and suggestions
`lib/handoff.ts` holds `File` objects in memory for the next tool ("Continue with…", and homepage suggestions after `lib/filetype.ts` sniffs the magic bytes). Compatible tools come from each registry entry's `accepts`. Nothing is persisted.

## Search
`lib/search.ts` combines tokenising, synonym groups ("smaller" → compress, "photo" → image, "documents" → pdf), prefix and bounded edit-distance matching, field weights, and a bonus for conversion direction ("png to jpg" ranks PNG→JPG first). It is a few KB, needs no network, and is unit tested.

## Hosting and analytics
`scripts/platform.mjs` detects the build host (Vercel or Cloudflare Pages) and sets defaults for `VITE_HOSTING`, `VITE_ANALYTICS` and `VITE_SITE_URL`. The prerender step writes the same header rules to `dist/_headers` (Cloudflare) and `vercel.json` (Vercel). On Vercel, `<SiteAnalytics />` loads Vercel Web Analytics with a `beforeSend` that strips query strings; elsewhere it renders nothing.

## Security
- CSP: `default-src 'self'`; scripts come from self plus one SHA-256 hash for the theme bootstrap, plus `'wasm-unsafe-eval'` for pdf.js decoders. Workers are limited to `'self' blob:`; there is no `unsafe-eval` and `frame-ancestors 'none'`.
- User-supplied content is never injected as HTML. The QR SVG is displayed through an `<img>` data URL, JSON is parsed with `JSON.parse` and never evaluated, and ESLint forbids `eval` and `new Function`.
- Inputs are validated by signature (PDF magic within the first 1 KB, image sniffing), with empty-file and size limits. Damaged PDFs that parse to zero pages are rejected.
- ZIP paths are normalised (no `..`, no absolute paths).
- Error boundaries per tool; errors are logged only to the local console, never including file contents.

## Adding a tool
1. Add the logic in `src/lib/…` with unit tests.
2. Add the UI in `src/tools/<category>/<Tool>.tsx` (default export, `ToolProps`) and a loader in `tools/components.ts`.
3. Add a registry entry in `src/registry/tools.ts`: unique SEO copy, accurate FAQ, `accepts`, `processing`, `offlineReady`.
4. Add an E2E test that checks real output, then run `npm run assets` and update IMPLEMENTATION_STATUS.md.
