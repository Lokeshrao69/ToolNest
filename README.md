# EverythingTool

**Every tool you need. One website. Completely free.**
Your files stay yours. No signup. No unnecessary uploads. No nonsense.

EverythingTool is a collection of everyday utilities — PDF, image, file, text and developer tools — that run **inside your browser**. Every tool currently published processes files locally; nothing is uploaded.

| | |
|---|---|
| Tools available | 21 pages built on 10 tool engines (see [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)) |
| Lighthouse (mobile) | Performance 97–100, Accessibility 100, Best practices 100, SEO 100 |
| Backend | None — a static site on Cloudflare Pages |
| Tracking | None |

## Quick start

```bash
npm install          # Node 22.22+ (see package.json "engines")
npm run dev          # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run build` | Client build → SSR build → prerender every route into `dist/` (+ sitemap, robots, `_headers`) |
| `npm run preview` | Serves `dist/` on :4173 with Cloudflare Pages-style routing and the real CSP |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright) against the production build — run `npm run build` first |
| `npm run typecheck` / `npm run lint` | TypeScript strict / ESLint |
| `npm run check` | Everything above, in order |
| `npm run assets` | Regenerates Open Graph images and app icons (`public/og`, `public/icons`) |

First time running E2E tests: `npx playwright install chromium`.

## Configuration

Copy `.env.example` to `.env` (all optional):

| Variable | Purpose | Default |
|---|---|---|
| `VITE_SITE_URL` | Absolute origin for canonical URLs, sitemap and Open Graph | `https://everythingtool.pages.dev` |
| `VITE_REPO_URL` | Shows GitHub, Feedback and Report-a-bug links | hidden |
| `VITE_FEEDBACK_URL` | Overrides the feedback link | `${VITE_REPO_URL}/issues/new` |

These are build-time values (no secrets). **Set `VITE_SITE_URL` to your real domain before deploying.**

## Deploying to Cloudflare Pages

1. Push the repository to GitHub and create a Pages project connected to it.
2. Build command: `npm run build` · Build output directory: `dist` · Environment variable `NODE_VERSION=22`.
3. Add `VITE_SITE_URL` (and optionally `VITE_REPO_URL`) under *Settings → Environment variables*.
4. Deploy. Routing needs no extra config: every route is prerendered to `dist/<path>.html`, which Pages serves at `/<path>`; unknown URLs get `404.html` with a real 404 status.
5. Security and cache headers come from the generated `dist/_headers` (CSP with a hash for the single inline theme script, `nosniff`, `frame-ancestors 'none'`, immutable caching for hashed assets).

**Custom domain:** in the Pages project open *Custom domains → Set up a domain*, follow the DNS instructions, then update `VITE_SITE_URL` and redeploy so canonical URLs and the sitemap use it. Nothing in this project purchases domains or services.

**CI:** `.github/workflows/ci.yml` runs type checking, lint, unit tests, the build and the E2E suite on every push and pull request.

## Documentation

- [ARCHITECTURE.md](ARCHITECTURE.md) — how it is built and why
- [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) — per-tool status, formats, limitations, tests
- [ROADMAP.md](ROADMAP.md) — what comes next
- [TESTING.md](TESTING.md) · [CONTRIBUTING.md](CONTRIBUTING.md) · [PRIVACY.md](PRIVACY.md) · [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md)

## License

MIT for the application code. Bundled third-party code keeps its own licence — see [THIRD_PARTY_LICENSES.md](THIRD_PARTY_LICENSES.md).
