import { absoluteUrl, site } from '@/config/site'
import { toolPath } from '@/registry'
import { resolveRoute, normalizePath } from './routes'

export interface PageMeta {
  title: string
  description: string
  /** Canonical path. */
  path: string
  image: string
  noindex?: boolean
  jsonLd: object[]
}

const HOME_TITLE = 'EverythingTool — Free online tools for PDFs, images and more'
const HOME_DESC =
  'Free online tools for PDFs, images, files, text and developers. No signup, no watermarks — most tools run entirely in your browser, so files never leave your device.'

function withBrand(title: string) {
  return `${title} | EverythingTool`
}

function breadcrumbs(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function getPageMeta(pathname: string): PageMeta {
  const path = normalizePath(pathname)
  const route = resolveRoute(path)
  const defaultImage = absoluteUrl('/og/default.png')
  switch (route.kind) {
    case 'home':
      return {
        title: HOME_TITLE,
        description: HOME_DESC,
        path: '/',
        image: defaultImage,
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: site.name,
            url: absoluteUrl('/'),
            potentialAction: {
              '@type': 'SearchAction',
              target: `${absoluteUrl('/tools')}?q={search_term_string}`,
              'query-input': 'required name=search_term_string',
            },
          },
        ],
      }
    case 'tools':
      return {
        title: withBrand('All free online tools'),
        description: 'Browse every EverythingTool utility: PDF, image, file, text and developer tools. Free, no signup, privacy-first.',
        path,
        image: defaultImage,
        jsonLd: [],
      }
    case 'favorites':
      return {
        title: withBrand('Your favorite tools'),
        description: 'Tools you starred on this device.',
        path,
        image: defaultImage,
        noindex: true,
        jsonLd: [],
      }
    case 'about':
      return {
        title: withBrand('About'),
        description: 'Why EverythingTool exists, how it works, and what makes it different: free, private, browser-based tools.',
        path,
        image: defaultImage,
        jsonLd: [],
      }
    case 'privacy':
      return {
        title: withBrand('Privacy policy'),
        description: 'What EverythingTool does — and does not do — with your files and data.',
        path,
        image: defaultImage,
        jsonLd: [],
      }
    case 'terms':
      return {
        title: withBrand('Terms of use'),
        description: 'The terms for using EverythingTool.',
        path,
        image: defaultImage,
        jsonLd: [],
      }
    case 'category':
      return {
        title: withBrand(route.category.seo.title),
        description: route.category.seo.description,
        path,
        image: defaultImage,
        jsonLd: [breadcrumbs([{ name: 'Home', path: '/' }, { name: route.category.name, path }])],
      }
    case 'tool': {
      const { tool, category } = route
      const p = toolPath(tool)
      return {
        title: withBrand(tool.seo.title),
        description: tool.seo.description,
        path: p,
        image: absoluteUrl(`/og/${tool.id}.png`),
        jsonLd: [
          breadcrumbs([
            { name: 'Home', path: '/' },
            { name: category.name, path: `/${category.id}` },
            { name: tool.name, path: p },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: tool.name,
            url: absoluteUrl(p),
            description: tool.seo.description,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any (runs in a modern web browser)',
            isAccessibleForFree: true,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          },
        ],
      }
    }
    case 'not-found':
      return {
        title: withBrand('Page not found'),
        description: 'This page does not exist.',
        path,
        image: defaultImage,
        noindex: true,
        jsonLd: [],
      }
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Serialises JSON for a <script> data block without allowing "</script>" breakouts. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
}

/** Head tags for prerendered HTML. */
export function renderHead(meta: PageMeta): string {
  const url = absoluteUrl(meta.path)
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    meta.noindex ? '<meta name="robots" content="noindex">' : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${site.name}">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(meta.image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(meta.title)}">`,
    `<meta name="twitter:description" content="${esc(meta.description)}">`,
    `<meta name="twitter:image" content="${esc(meta.image)}">`,
    ...meta.jsonLd.map((j) => `<script type="application/ld+json">${safeJson(j)}</script>`),
  ]
  return tags.filter(Boolean).join('\n    ')
}

/** Keeps the document head in sync during client-side navigation. */
export function applyMeta(meta: PageMeta): void {
  document.title = meta.title
  const set = (selector: string, attr: string, value: string) => {
    const el = document.head.querySelector(selector)
    if (el) el.setAttribute(attr, value)
  }
  const url = absoluteUrl(meta.path)
  set('meta[name="description"]', 'content', meta.description)
  set('link[rel="canonical"]', 'href', url)
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[property="og:url"]', 'content', url)
  set('meta[property="og:image"]', 'content', meta.image)
  set('meta[name="twitter:title"]', 'content', meta.title)
  set('meta[name="twitter:description"]', 'content', meta.description)
  set('meta[name="twitter:image"]', 'content', meta.image)
}
