# Testing

A tool is not done because its interface renders. Each test checks **real output**: page counts of generated PDFs, decoded image headers, the contents of ZIP files.

## Layers
| Layer | Command | Covers |
|---|---|---|
| Types | `npm run typecheck` | TypeScript strict, `noUncheckedIndexedAccess` |
| Lint | `npm run lint` | ESLint, including bans on `eval` and `new Function` |
| Unit (Node) | `npm test` | search ranking, page-range parsing, pdf-lib operations (merge/split/optimise, encrypted and corrupted files), image layout, EXIF orientation, JSON error locations, QR payload escaping, file sniffing, ZIP path sanitising, formatting |
| End to end (Chromium) | `npm run build && npm run test:e2e` | every flagship tool with generated files: correct output format/size/dimensions/pages, batch ZIP, target size, password flow, invalid and empty files, range validation, **cancellation**, **tool chaining**, **offline operation**, search, ⌘K palette, favorites, dark mode, 404 status, SEO tags; mobile project for layout and menu |
| Performance / a11y | Lighthouse (mobile) | measured 2026-12-10: Performance 97–100, Accessibility 100, Best practices 100, SEO 100 |

## Fixtures
All fixtures are generated in code (`tests/unit/fixtures.ts`, `tests/e2e/helpers.ts`): PNGs with deterministic noise, PDFs (including encrypted ones) made with pdf-lib, and a tiny JPEG. No third-party files are needed.

## Notes
- E2E tests run against `dist/` through `scripts/serve.mjs`, which mimics Cloudflare Pages routing and applies the real CSP, so CSP violations show up as test failures.
- To detect flakiness, run `npx playwright test --repeat-each=3`. Three real race conditions were found this way and fixed: picking a file before hydration, typing before hydration, and default page ranges overwriting typed input. `tests/e2e/fixtures.ts` waits for `html[data-hydrated]` after every navigation.
- Not yet automated: Firefox and WebKit projects, very large files (hundreds of MB), low-memory devices.
