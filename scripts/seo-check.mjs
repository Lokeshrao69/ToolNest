// Validates the prerendered site in dist/ and fails the build on SEO regressions:
// titles, descriptions, canonicals, robots, one <h1>, valid JSON-LD that matches visible content,
// broken internal links, orphan pages and sitemap consistency. No dependencies: plain regexes
// over our own predictable markup.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const errors = []
const warnings = []
const err = (page, msg) => errors.push(`${page}: ${msg}`)
const warn = (page, msg) => warnings.push(`${page}: ${msg}`)

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
const attr = (html, re) => {
  const m = html.match(re)
  return m ? decode(m[1]) : null
}
const textOf = (html) =>
  decode(
    html
      .replace(/<script[\s\S]*?<\/script>/g, ' ')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/\s+/g, ' ')

// ── Collect pages ──────────────────────────────────────────────────────────
function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return f === 'assets' || f === 'vendor' ? [] : walk(p)
    return p.endsWith('.html') ? [p] : []
  })
}
const pathOf = (file) => {
  const rel = relative(dist, file).split(sep).join('/').replace(/\.html$/, '')
  return rel === 'index' ? '/' : `/${rel}`
}
const pages = new Map()
for (const file of walk(dist)) {
  if (file.endsWith(`${sep}404.html`)) continue
  pages.set(pathOf(file), readFileSync(file, 'utf8'))
}
const exists = (path) => {
  const clean = path.split(/[?#]/)[0] || '/'
  if (pages.has(clean.replace(/\/+$/, '') || '/')) return true
  return existsSync(join(dist, clean)) && statSync(join(dist, clean)).isFile()
}

// ── Per-page checks ────────────────────────────────────────────────────────
const robotsTxt = readFileSync(join(dist, 'robots.txt'), 'utf8')
const isPreview = !/Sitemap:/.test(robotsTxt)
const siteUrl = (attr(pages.get('/') ?? '', /<link rel="canonical" href="([^"]+)"/) ?? '').replace(/\/$/, '')
if (!siteUrl.startsWith('https://')) err('/', `canonical origin must be https, got "${siteUrl}"`)

const titles = new Map()
const descriptions = new Map()
const indexable = new Set()
const links = new Map()

for (const [path, html] of pages) {
  const title = attr(html, /<title>([^<]*)<\/title>/)
  const desc = attr(html, /<meta name="description" content="([^"]*)"/)
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/)
  const robots = attr(html, /<meta name="robots" content="([^"]+)"/) ?? ''
  const noindex = robots.includes('noindex')
  if (!noindex) indexable.add(path)
  if (isPreview && !noindex) err(path, 'preview build page is missing noindex')

  if (!/<html lang="en"/.test(html)) err(path, 'missing <html lang="en">')
  if (!title) err(path, 'missing <title>')
  else if (!noindex) {
    if (titles.has(title)) err(path, `duplicate title (also ${titles.get(title)})`)
    titles.set(title, path)
    if (title.length > 70) warn(path, `title is ${title.length} characters; search results may truncate it`)
  }
  if (!desc) err(path, 'missing meta description')
  else if (!noindex) {
    if (descriptions.has(desc)) err(path, `duplicate description (also ${descriptions.get(desc)})`)
    descriptions.set(desc, path)
    if (desc.length < 70 || desc.length > 170) warn(path, `description is ${desc.length} characters (aim for 70–170)`)
  }
  if (canonical !== `${siteUrl}${path === '/' ? '/' : path}`) err(path, `canonical "${canonical}" is not self-referencing`)
  for (const p of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt']) {
    if (!html.includes(`property="${p}"`)) err(path, `missing ${p}`)
  }
  if (!html.includes('name="twitter:card"')) err(path, 'missing twitter:card')

  const h1s = html.match(/<h1[\s>]/g)?.length ?? 0
  if (h1s !== 1) err(path, `has ${h1s} <h1> elements (expected 1)`)

  // Structured data: valid JSON, and FAQ questions must be visible on the page.
  const text = textOf(html)
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    let data
    try {
      data = JSON.parse(m[1])
    } catch {
      err(path, 'invalid JSON-LD')
      continue
    }
    if (data['@context'] !== 'https://schema.org' || !data['@type']) err(path, 'JSON-LD without @context/@type')
    if (data['@type'] === 'FAQPage') {
      for (const q of data.mainEntity ?? []) {
        if (!text.includes(q.name)) err(path, `FAQ schema question not visible on page: "${q.name}"`)
        if (!text.includes(q.acceptedAnswer?.text)) err(path, `FAQ schema answer not visible on page: "${q.name}"`)
      }
    }
    if (data['@type'] === 'BreadcrumbList') {
      for (const item of data.itemListElement ?? []) {
        const p = String(item.item).replace(siteUrl, '') || '/'
        if (!pages.has(p)) err(path, `breadcrumb points to missing page ${item.item}`)
      }
    }
  }

  // Internal links: real anchors to existing pages.
  const out = new Set()
  for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const href = decode(m[1])
    if (/^(https?:|mailto:|tel:)/.test(href) || href.startsWith('#')) continue
    if (!href.startsWith('/')) {
      err(path, `relative link "${href}"`)
      continue
    }
    if (!exists(href)) err(path, `broken link to ${href}`)
    const target = href.split(/[?#]/)[0].replace(/\/+$/, '') || '/'
    if (target.endsWith('/') && target !== '/') err(path, `link with trailing slash ${href}`)
    out.add(target)
  }
  links.set(path, out)
}

// ── Orphans: every indexable page must be reachable from the homepage ─────
const seen = new Set(['/'])
const queue = ['/']
while (queue.length) {
  for (const next of links.get(queue.shift()) ?? []) {
    if (pages.has(next) && !seen.has(next)) {
      seen.add(next)
      queue.push(next)
    }
  }
}
for (const p of indexable) if (!seen.has(p)) err(p, 'orphan page: not reachable by links from the homepage')

// ── Sitemap ────────────────────────────────────────────────────────────────
const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8')
const entries = [...sitemap.matchAll(/<url><loc>([^<]+)<\/loc><lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod><\/url>/g)]
const inSitemap = new Set(entries.map((m) => m[1].replace(siteUrl, '') || '/'))
if (isPreview) {
  if (entries.length) err('sitemap.xml', 'preview build must not list URLs')
} else {
  for (const p of inSitemap) {
    if (!pages.has(p)) err('sitemap.xml', `lists missing page ${p}`)
    else if (!indexable.has(p)) err('sitemap.xml', `lists noindex page ${p}`)
  }
  for (const p of indexable) if (!inSitemap.has(p)) err('sitemap.xml', `is missing indexable page ${p}`)
  if (!robotsTxt.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) err('robots.txt', 'does not reference the sitemap')
}
const notFound = readFileSync(join(dist, '404.html'), 'utf8')
if (!/<meta name="robots" content="noindex/.test(notFound)) err('404.html', 'must be noindex')

for (const w of warnings) console.warn(`  warn  ${w}`)
if (errors.length) {
  for (const e of errors) console.error(`  error ${e}`)
  console.error(`SEO check failed: ${errors.length} error(s).`)
  process.exit(1)
}
console.log(`SEO check passed: ${pages.size} pages, ${indexable.size} indexable, ${entries.length} sitemap URLs, ${warnings.length} warning(s).`)
