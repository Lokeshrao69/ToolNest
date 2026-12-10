# Privacy (engineering notes)

The user-facing policy lives at `/privacy` (`src/pages/StaticPages.tsx`). This file explains the technical facts behind it, so that any change in behaviour comes with a matching change to the policy.

| Data | Where it goes |
|---|---|
| Files added to tools | Read into the tab's memory, processed by JavaScript, WebAssembly or Web Workers, and freed afterwards (object URLs revoked, workers terminated). Never sent with `fetch` or XHR, never written to IndexedDB, Cache Storage or localStorage. |
| Text typed into tools (JSON, Wi-Fi passwords, …) | Stays in component state only. Not persisted, not logged. |
| localStorage | `et:favorites`, `et:recent`, `et:theme`. Can be cleared from /favorites. |
| Cache Storage | The service worker caches the site's own HTML, JS, CSS, icons and pdf.js engine files. Never user data. |
| Network requests | Only same-origin requests: static files, plus (on Vercel) the analytics script and page-view beacons under `/_vercel/insights`. With `VITE_ANALYTICS=cloudflare`, the CSP also allows Cloudflare's beacon script from `static.cloudflareinsights.com` and its page-view reports to `cloudflareinsights.com`; nothing else. No other third-party CDNs or fonts; the CSP `default-src 'self'` enforces this. |
| Analytics | Vercel Web Analytics, only in Vercel builds (`src/components/SiteAnalytics.tsx`). Cookie-free; per page view, Vercel records the path, referrer, browser, OS, device type and country. `beforeSend` removes query strings and fragments (`src/lib/analytics.ts`, unit tested), so search terms are never sent. No custom events. File contents and typed input are never sent. `/privacy` shows matching text automatically when analytics is on. On Cloudflare Pages, setting `VITE_ANALYTICS=cloudflare` (and enabling Web Analytics under the project's Metrics) switches to Cloudflare Web Analytics instead: cookie-free, no localStorage; it records the page URL (Cloudflare injects its own script, so our `beforeSend` query-string stripping does not apply: search terms on `/tools?q=` may be included), referrer, browser, OS, device type, country and page-load timings. |
| Errors | `ErrorBoundary` logs the error message to the local console only. |
| Hosting | Vercel or Cloudflare Pages processes standard request metadata (IP address, user agent) under its own policy. `/privacy` names the host the build ran on. |

To check: open DevTools → Network, use any tool, and confirm that no request carries your data.
