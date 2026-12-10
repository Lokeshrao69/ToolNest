// Prerenders every route to static HTML so search engines and first paint get real content,
// then writes sitemap.xml, robots.txt and the Cloudflare Pages _headers file.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL, fileURLToPath } from 'node:url'
import { loadEnv } from 'vite'
import { applyPlatformEnv } from './platform.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const dist = join(root, 'dist')
applyPlatformEnv()
const env = loadEnv('production', root, 'VITE_')
// Site URL and indexability come from the app's own config (src/config/site.ts), the single source of truth.
const { render, allRoutes, sitemapEntries, site } = await import(pathToFileURL(join(root, 'dist-ssr/entry-server.js')).href)
const siteUrl = site.url
const template = readFileSync(join(dist, 'index.html'), 'utf8')

const fileFor = (route) => (route === '/' ? 'index.html' : `${route.slice(1)}.html`)
const ogDir = join(root, 'public/og')

let count = 0
async function write(route, outFile) {
  let { html, head } = await render(route)
  // Anything that suspended would make React emit inline streaming scripts, which our CSP blocks.
  if (/<script/i.test(html)) throw new Error(`Prerendered HTML for ${route} contains an inline script; preload its lazy components.`)
  // Fall back to the default share image when a tool-specific one hasn't been generated.
  head = head.replace(/\/og\/([a-z0-9-]+)\.png/g, (m, id) => (existsSync(join(ogDir, `${id}.png`)) ? m : '/og/default.png'))
  const page = template.replace('<!--app-head-->', head).replace('<!--app-html-->', html)
  const target = join(dist, outFile)
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, page)
  count++
}

const routes = allRoutes()
for (const route of routes) await write(route, fileFor(route))
await write('/__not-found__', '404.html')

// sitemap.xml: only canonical, indexable pages, with lastmod taken from the content dates in the
// registry and guides (never the build date). Preview deployments get an empty sitemap.
const indexable = site.indexable ? sitemapEntries() : []
const sitemap =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  indexable.map((e) => `  <url><loc>${siteUrl}${e.path === '/' ? '/' : e.path}</loc><lastmod>${e.lastmod}</lastmod></url>`).join('\n') +
  (indexable.length ? '\n' : '') +
  '</urlset>\n'
writeFileSync(join(dist, 'sitemap.xml'), sitemap)
// Previews stay crawlable (so crawlers can see their noindex) but advertise no sitemap.
writeFileSync(
  join(dist, 'robots.txt'),
  site.indexable ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n` : 'User-agent: *\nAllow: /\n',
)

// Content Security Policy: the only inline script is the theme bootstrap, allowed by hash.
const inline = [...template.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
const hashes = inline.map((s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`)
// Cloudflare Web Analytics (VITE_ANALYTICS=cloudflare): Pages injects its beacon script, which loads from
// static.cloudflareinsights.com and reports page views to cloudflareinsights.com.
const cfAnalytics = env.VITE_ANALYTICS === 'cloudflare'
const makeCsp = (cfAnalytics) => [
  "default-src 'self'",
  `script-src 'self' 'wasm-unsafe-eval' ${hashes.join(' ')}${cfAnalytics ? ' https://static.cloudflareinsights.com' : ''}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${cfAnalytics ? ' https://cloudflareinsights.com' : ''}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  'upgrade-insecure-requests',
].join('; ')
const csp = makeCsp(cfAnalytics)
// vercel.json only ever applies on Vercel, so it always gets the Vercel policy. Otherwise a Cloudflare
// build with VITE_ANALYTICS=cloudflare would see a "stale" vercel.json and fail (Pages builds set CI).
const vercelCsp = makeCsp(false)

// One list of header rules, written both as Cloudflare Pages `_headers` and as Vercel `vercel.json`.
const headerRules = [
  ['/*', {
    'Content-Security-Policy': csp,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'X-Frame-Options': 'DENY',
    'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  }],
  ['/assets/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }],
  ['/vendor/*', { 'Cache-Control': 'public, max-age=604800' }],
  ['/fonts/*', { 'Cache-Control': 'public, max-age=31536000, immutable' }],
  ['/og/*', { 'Cache-Control': 'public, max-age=86400' }],
  ['/sw.js', { 'Cache-Control': 'no-cache' }],
]
const NL = '\n'
const headers = headerRules
  .map(([path, h]) => [path, ...Object.entries(h).map(([k, v]) => `  ${k}: ${v}`)].join(NL) + NL)
  .join(NL)
// Preview / branch deployments on Cloudflare: also tell crawlers by header (covers non-HTML files).
// Not part of headerRules, so the committed vercel.json stays identical (Vercel adds this to previews itself).
const previewHeader = site.indexable ? '' : `/*${NL}  X-Robots-Tag: noindex${NL}${NL}`
writeFileSync(join(dist, '_headers'), previewHeader + headers)

// Generated file: do not edit vercel.json by hand. Vercel reads vercel.json from the repository before building, so it is committed. The build keeps
// it in sync and refuses to deploy a stale copy (e.g. after the inline theme script changed).
const vercelJson =
  JSON.stringify(
    {
      $schema: 'https://openapi.vercel.sh/vercel.json',
      buildCommand: 'npm run build',
      outputDirectory: 'dist',
      cleanUrls: true,
      trailingSlash: false,
      headers: headerRules.map(([path, h]) => ({
        source: path === '/*' ? '/(.*)' : path.replace('/*', '/(.*)'),
        headers: Object.entries(h).map(([key, value]) => ({ key, value: key === 'Content-Security-Policy' ? vercelCsp : value })),
      })),
    },
    null,
    2,
  ) + NL
const vercelPath = join(root, 'vercel.json')
const current = existsSync(vercelPath) ? readFileSync(vercelPath, 'utf8').replace(/\r\n/g, NL) : ''
if (current !== vercelJson) {
  if (process.env.VERCEL === '1' || process.env.CI) {
    throw new Error('vercel.json is out of date. Run `npm run build` locally and commit vercel.json.')
  }
  writeFileSync(vercelPath, vercelJson)
  console.log('Updated vercel.json — commit it.')
}
writeFileSync(join(dist, '.csp'), csp) // used by the local preview server
// Service worker: precache pages and everything except the large PDF engine, which is cached on first use.
const assets = readdirSync(join(dist, 'assets'))
  .filter((f) => !/^pdf/.test(f))
  .map((f) => `/assets/${f}`)
const precache = [...routes.filter((r) => r !== '/'), '/', '/404.html', ...assets, '/favicon.svg', '/manifest.webmanifest', '/icons/icon-192.png']
const precacheBytes = assets.reduce((s, a) => s + statSync(join(dist, a)).size, 0)
const version = createHash('sha256').update(precache.join('|')).digest('hex').slice(0, 12)
const sw = readFileSync(join(root, 'scripts/sw-template.js'), 'utf8').replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(precache))
writeFileSync(join(dist, 'sw.js'), sw)
console.log(`Service worker precaches ${precache.length} URLs (${(precacheBytes / 1024).toFixed(0)} KB of assets).`)

rmSync(join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered ${count} pages, wrote sitemap.xml (${indexable.length} URLs), robots.txt and _headers.`)
