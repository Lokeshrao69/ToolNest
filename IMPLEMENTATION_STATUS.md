# Implementation status

Last updated: 2026-12-10. A tool counts as complete only after its processing is tested end to end.

## Phase 1 — Foundation: done (checked visually in the browser)
Vite + React 19 + TS strict + Tailwind 4. Tool registry (`src/registry`), fuzzy/synonym search (`src/lib/search.ts`, unit tested),
Ctrl/⌘+K palette, categories, favorites/recents (localStorage), light/dark/system theme, prerendering of all routes
(`scripts/prerender.mjs`), sitemap, robots, `_headers` with a hash-based CSP, custom 404, local Cloudflare-like server (`scripts/serve.mjs`).

## Phase 2 — Flagship tools: written, unit tested, NOT yet E2E tested
| Tool(s) | Logic | Unit tests | E2E |
|---|---|---|---|
| Merge / Split / Compress PDF | `src/lib/pdf/ops.ts` (pdf-lib in a Web Worker) | yes (incl. encrypted PDFs, corrupt input) | todo |
| PDF→JPG/PNG, strong compression | pdf.js rendering (`src/lib/pdf/pdfjs.ts`) | n/a (browser only) | todo |
| JPG/PNG→PDF | `imagesToPdf`, EXIF orientation (`src/lib/image/exif.ts`) | yes | todo |
| Image compress/resize/convert (+ variants) | `src/lib/image/core.ts`, worker pool | n/a (canvas) | todo |
| QR / Wi-Fi QR | `src/lib/qr.ts` | yes | todo |
| JSON formatter/validator/minifier | `src/lib/json.ts` | yes | todo |
| ZIP creator | `src/lib/zip.ts` (fflate) | path sanitising | todo |
| Word / character counter | `src/lib/text/stats.ts` | yes | todo |

Other pieces already working: tool chaining (`src/lib/handoff.ts`, "Continue with…"), file-type sniffing and suggestions on the homepage, and device-aware concurrency.

## Next steps (in order)
1. Write E2E specs in `tests/e2e/` (fixture helpers are already in `tests/e2e/helpers.ts`), then run `npm run build && npx playwright test`.
2. Generate `public/og/*.png` and `public/icons/*` (the manifest and the head tags reference them; they don't exist yet).
3. Lighthouse check. The main bundle is about 119 KB gzipped (React DOM + React Router); consider a lighter router.
4. Docs still to write: README, ARCHITECTURE, ROADMAP, CONTRIBUTING, PRIVACY, TESTING, THIRD_PARTY_LICENSES, plus CI.
5. Phase 3+ (video, audio, OCR, background removal, PWA service worker) has not started. These tools are not in the registry, so they're hidden.

## Gotchas
- Bash heredocs in this environment sometimes collapse `\`. Write files that contain backslashes with an editor or tool, not a heredoc.
- The prerender step fails on purpose if any page contains an inline `<script>` (the CSP would block it).
