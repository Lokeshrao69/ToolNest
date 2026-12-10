# Privacy (engineering notes)

The user-facing policy lives at `/privacy` (`src/pages/StaticPages.tsx`). This file explains the technical facts behind it, so that any change in behaviour comes with a matching change to the policy.

| Data | Where it goes |
|---|---|
| Files added to tools | Read into the tab's memory, processed by JavaScript, WebAssembly or Web Workers, and freed afterwards (object URLs revoked, workers terminated). Never sent with `fetch` or XHR, never written to IndexedDB, Cache Storage or localStorage. |
| Text typed into tools (JSON, Wi-Fi passwords, …) | Stays in component state only. Not persisted, not logged. |
| localStorage | `et:favorites`, `et:recent`, `et:theme`. Can be cleared from /favorites. |
| Cache Storage | The service worker caches the site's own HTML, JS, CSS, icons and pdf.js engine files. Never user data. |
| Network requests | Only same-origin static files. No CDNs, fonts or analytics from third parties; the CSP `default-src 'self'` enforces this. |
| Analytics | None. Anything added later must be cookie-free and must never receive file contents or typed input; update this file and `/privacy` first. |
| Errors | `ErrorBoundary` logs the error message to the local console only. |
| Hosting | Cloudflare Pages processes standard request metadata (IP address, user agent) under Cloudflare's own policy. |

To check: open DevTools → Network, use any tool, and confirm that no request carries your data.
