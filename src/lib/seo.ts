import { absoluteUrl, site } from '@/config/site'
import { toolPath, toolsInCategory } from '@/registry'
import { guidePath, guides } from '@/content/guides'
import { generalFaq } from '@/content/faq'
import { isIndexable, lastModified, normalizePath, resolveRoute } from './routes'

export interface PageMeta {
  title: string
  description: string
  /** Canonical path. */
  path: string
  image: string
  imageAlt: string
  type: 'website' | 'article'
  noindex: boolean
  /** Only for articles. */
  published?: string
  modified?: string
  jsonLd: object[]
}

const HOME_TITLE = `${site.name} – Free Online Tools for Everyday Tasks`
const HOME_DESC =
  'Free online tools for PDFs, images, text, JSON, QR codes and ZIP files. No signup, no watermarks, and your files are processed in your browser, never uploaded.'

const withBrand = (title: string) => `${title} | ${site.name}`

const ORG_ID = `${absoluteUrl('/')}#organization`
const SITE_ID = `${absoluteUrl('/')}#website`

function organization() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': ORG_ID,
    name: site.name,
    url: absoluteUrl('/'),
    logo: absoluteUrl('/icons/icon-512.png'),
    ...(site.repoUrl ? { sameAs: [site.repoUrl] } : {}),
  }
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

function webPage(type: string, name: string, description: string, path: string) {
  return {
    '@context': 'https://schema.org',
    '@type': type,
    name,
    description,
    url: absoluteUrl(path),
    inLanguage: 'en',
    isPartOf: { '@id': SITE_ID },
    dateModified: lastModified(path),
  }
}

function faqPage(items: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }
}

function itemList(items: Array<{ name: string; path: string }>) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: absoluteUrl(it.path) })),
  }
}

export function getPageMeta(pathname: string): PageMeta {
  const path = normalizePath(pathname)
  const route = resolveRoute(path)
  const base = {
    path,
    image: absoluteUrl('/og/default.png'),
    imageAlt: `${site.name}: free online tools that run in your browser`,
    type: 'website' as const,
    noindex: !site.indexable || !isIndexable(route),
  }
  const home = { name: 'Home', path: '/' }

  switch (route.kind) {
    case 'home':
      return {
        ...base,
        title: HOME_TITLE,
        description: HOME_DESC,
        path: '/',
        jsonLd: [
          {
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            '@id': SITE_ID,
            name: site.name,
            url: absoluteUrl('/'),
            description: HOME_DESC,
            inLanguage: 'en',
            publisher: { '@id': ORG_ID },
            potentialAction: {
              '@type': 'SearchAction',
              target: { '@type': 'EntryPoint', urlTemplate: `${absoluteUrl('/tools')}?q={search_term_string}` },
              'query-input': 'required name=search_term_string',
            },
          },
          organization(),
        ],
      }
    case 'tools': {
      const description = `Every free ${site.name} tool in one list: PDF, image, file, text, developer and QR code tools. No signup, and files are processed in your browser.`
      return {
        ...base,
        title: withBrand('All free online tools'),
        description,
        jsonLd: [breadcrumbs([home, { name: 'All tools', path }])],
      }
    }
    case 'guides': {
      const description = `Practical guides to everyday file tasks: compressing PDFs, choosing image formats, meeting upload size limits, making QR codes and fixing JSON.`
      return {
        ...base,
        title: withBrand('Guides'),
        description,
        jsonLd: [
          breadcrumbs([home, { name: 'Guides', path }]),
          { ...webPage('CollectionPage', 'Guides', description, path), mainEntity: itemList(guides.map((g) => ({ name: g.title, path: guidePath(g) }))) },
        ],
      }
    }
    case 'guide': {
      const g = route.guide
      return {
        ...base,
        title: withBrand(g.title),
        description: g.description,
        type: 'article',
        published: g.published,
        modified: g.updated ?? g.published,
        jsonLd: [
          breadcrumbs([home, { name: 'Guides', path: '/guides' }, { name: g.title, path }]),
          {
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: g.title,
            description: g.description,
            url: absoluteUrl(path),
            mainEntityOfPage: absoluteUrl(path),
            image: base.image,
            inLanguage: 'en',
            datePublished: g.published,
            dateModified: g.updated ?? g.published,
            author: { '@id': ORG_ID },
            publisher: { '@id': ORG_ID },
          },
          organization(),
        ],
      }
    }
    case 'faq': {
      const description = `Answers about ${site.name}: whether files are uploaded, what it costs, browser support, file size limits and offline use.`
      return {
        ...base,
        title: withBrand('Frequently asked questions'),
        description,
        jsonLd: [breadcrumbs([home, { name: 'FAQ', path }]), faqPage(generalFaq)],
      }
    }
    case 'favorites':
      return { ...base, title: withBrand('Your favorite tools'), description: 'Tools you starred on this device.', jsonLd: [] }
    case 'about': {
      const description = `Why ${site.name} exists and how it works: free tools that process your files inside your browser instead of uploading them.`
      return { ...base, title: withBrand('About'), description, jsonLd: [breadcrumbs([home, { name: 'About', path }]), webPage('AboutPage', 'About', description, path)] }
    }
    case 'contact': {
      const description = `How to contact ${site.name}: send feedback, report a bug or suggest a tool.`
      return { ...base, title: withBrand('Contact and feedback'), description, jsonLd: [breadcrumbs([home, { name: 'Contact', path }]), webPage('ContactPage', 'Contact and feedback', description, path)] }
    }
    case 'privacy': {
      const description = `What ${site.name} does, and does not do, with your files and data: local processing, no cookies, and what analytics may count.`
      return { ...base, title: withBrand('Privacy policy'), description, jsonLd: [breadcrumbs([home, { name: 'Privacy policy', path }])] }
    }
    case 'terms': {
      const description = `The terms for using ${site.name}: free for personal and commercial use, your content stays yours, and no warranty.`
      return { ...base, title: withBrand('Terms of use'), description, jsonLd: [breadcrumbs([home, { name: 'Terms of use', path }])] }
    }
    case 'category': {
      const c = route.category
      const list = toolsInCategory(c.id)
      return {
        ...base,
        title: withBrand(c.seo.title),
        description: c.seo.description,
        jsonLd: [
          breadcrumbs([home, { name: c.name, path }]),
          { ...webPage('CollectionPage', c.name, c.seo.description, path), mainEntity: itemList(list.map((t) => ({ name: t.name, path: toolPath(t) }))) },
        ],
      }
    }
    case 'tool': {
      const { tool, category } = route
      const p = toolPath(tool)
      return {
        ...base,
        title: withBrand(tool.seo.title),
        description: tool.seo.description,
        path: p,
        image: absoluteUrl(`/og/${tool.id}.png`),
        imageAlt: `${tool.name} on ${site.name}`,
        jsonLd: [
          breadcrumbs([home, { name: category.name, path: `/${category.id}` }, { name: tool.name, path: p }]),
          {
            '@context': 'https://schema.org',
            '@type': 'WebApplication',
            name: tool.name,
            url: absoluteUrl(p),
            description: tool.seo.description,
            applicationCategory: 'UtilitiesApplication',
            operatingSystem: 'Any',
            browserRequirements: 'Requires JavaScript and a current web browser',
            isAccessibleForFree: true,
            inLanguage: 'en',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            publisher: { '@id': ORG_ID },
          },
          faqPage(tool.faq),
        ],
      }
    }
    case 'not-found':
      return { ...base, title: withBrand('Page not found'), description: 'This page does not exist.', noindex: true, jsonLd: [] }
  }
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Serialises JSON for a <script> data block without allowing "</script>" breakouts. */
export function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
}

const ROBOTS_INDEX = 'index, follow, max-image-preview:large, max-snippet:-1'

/** Head tags for prerendered HTML. */
export function renderHead(meta: PageMeta): string {
  const url = absoluteUrl(meta.path)
  const isHome = meta.path === '/'
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta name="robots" content="${meta.noindex ? 'noindex, follow' : ROBOTS_INDEX}">`,
    isHome && site.googleSiteVerification ? `<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">` : '',
    isHome && site.bingSiteVerification ? `<meta name="msvalidate.01" content="${esc(site.bingSiteVerification)}">` : '',
    `<meta property="og:type" content="${meta.type}">`,
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:locale" content="en_GB">`,
    `<meta property="og:title" content="${esc(meta.title)}">`,
    `<meta property="og:description" content="${esc(meta.description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(meta.image)}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${esc(meta.imageAlt)}">`,
    meta.published ? `<meta property="article:published_time" content="${meta.published}">` : '',
    meta.modified ? `<meta property="article:modified_time" content="${meta.modified}">` : '',
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(meta.title)}">`,
    `<meta name="twitter:description" content="${esc(meta.description)}">`,
    `<meta name="twitter:image" content="${esc(meta.image)}">`,
    `<meta name="twitter:image:alt" content="${esc(meta.imageAlt)}">`,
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
  set('meta[name="robots"]', 'content', meta.noindex ? 'noindex, follow' : ROBOTS_INDEX)
  set('meta[property="og:type"]', 'content', meta.type)
  set('meta[property="og:title"]', 'content', meta.title)
  set('meta[property="og:description"]', 'content', meta.description)
  set('meta[property="og:url"]', 'content', url)
  set('meta[property="og:image"]', 'content', meta.image)
  set('meta[property="og:image:alt"]', 'content', meta.imageAlt)
  set('meta[name="twitter:title"]', 'content', meta.title)
  set('meta[name="twitter:description"]', 'content', meta.description)
  set('meta[name="twitter:image"]', 'content', meta.image)
  set('meta[name="twitter:image:alt"]', 'content', meta.imageAlt)
}
