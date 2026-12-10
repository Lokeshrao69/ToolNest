/* EverythingTool service worker — generated at build time by scripts/prerender.mjs.
 * Precaches the pages and the code of every tool that works fully offline. Heavy engines
 * (pdf.js and its fonts) are cached the first time they are used. No user data is ever cached:
 * files are processed in memory and never pass through fetch(). */
const VERSION = '__VERSION__'
const PRECACHE = __PRECACHE__
const CACHE = `et-${VERSION}`

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('et-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== self.location.origin) return
  // Pages: network first so updates arrive promptly, cached copy when offline.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone()
            caches.open(CACHE).then((c) => c.put(req, copy))
          }
          return res
        })
        .catch(async () => (await caches.match(req, { ignoreSearch: true })) || (await caches.match(url.pathname + '.html')) || caches.match('/404.html')),
    )
    return
  }
  // Hashed assets and engine files never change at the same URL: cache first.
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/vendor/') || url.pathname.startsWith('/icons/')) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone()
              caches.open(CACHE).then((c) => c.put(req, copy))
            }
            return res
          }),
      ),
    )
  }
})
