import { activeCategories, getCategory, getToolByPath, tools, toolsInCategory, toolPath, type Category, type ToolMeta } from '@/registry'
import { getGuide, guidePath, guides, type Guide } from '@/content/guides'
import { PAGES_UPDATED } from '@/content/dates'
import { site } from '@/config/site'

export type ResolvedRoute =
  | { kind: 'home' }
  | { kind: 'tools' }
  | { kind: 'favorites' }
  | { kind: 'about' }
  | { kind: 'privacy' }
  | { kind: 'terms' }
  | { kind: 'faq' }
  | { kind: 'contact' }
  | { kind: 'guides' }
  | { kind: 'guide'; guide: Guide }
  | { kind: 'category'; category: Category }
  | { kind: 'tool'; tool: ToolMeta; category: Category }
  | { kind: 'not-found' }

type StaticKind = 'home' | 'tools' | 'favorites' | 'about' | 'privacy' | 'terms' | 'faq' | 'contact' | 'guides'

/** The contact page only exists when there is a real way to get in touch. */
export const hasContact = () => Boolean(site.contactEmail || site.feedbackUrl)

function staticRoutes(): Record<string, StaticKind> {
  return {
    '/': 'home',
    '/tools': 'tools',
    '/guides': 'guides',
    '/faq': 'faq',
    '/about': 'about',
    '/privacy': 'privacy',
    '/terms': 'terms',
    ...(hasContact() ? { '/contact': 'contact' as const } : {}),
    '/favorites': 'favorites',
  }
}

export function normalizePath(pathname: string): string {
  const p = pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
  return p === '' ? '/' : p
}

export function resolveRoute(pathname: string): ResolvedRoute {
  const path = normalizePath(pathname)
  const kind = staticRoutes()[path]
  if (kind) return { kind } as ResolvedRoute
  const parts = path.split('/').filter(Boolean)
  if (parts.length === 2 && parts[0] === 'guides') {
    const guide = getGuide(parts[1]!)
    return guide ? { kind: 'guide', guide } : { kind: 'not-found' }
  }
  if (parts.length === 1) {
    const category = getCategory(parts[0]!)
    if (category && activeCategories().includes(category)) return { kind: 'category', category }
  }
  if (parts.length === 2) {
    const tool = getToolByPath(parts[0]!, parts[1]!)
    const category = tool && getCategory(tool.category)
    if (tool && category) return { kind: 'tool', tool, category }
  }
  return { kind: 'not-found' }
}

/** Every URL that should be prerendered. */
export function allRoutes(): string[] {
  return [
    ...Object.keys(staticRoutes()),
    ...activeCategories().map((c) => `/${c.id}`),
    ...tools.map((t) => toolPath(t)),
    ...guides.map(guidePath),
  ]
}

/** Pages that must never be indexed (personal, or errors). */
export function isIndexable(route: ResolvedRoute): boolean {
  if (route.kind === 'favorites' || route.kind === 'not-found') return false
  if (route.kind === 'tool') return route.tool.indexable !== false
  return true
}

const max = (dates: string[]) => dates.reduce((a, b) => (b > a ? b : a), '')
const toolDate = (t: ToolMeta) => t.updated ?? t.added
const guideDate = (g: Guide) => g.updated ?? g.published

/**
 * Last meaningful content change of a page, from the registry and content dates — never the build
 * date, so search engines can trust `lastmod`.
 */
export function lastModified(path: string): string {
  const route = resolveRoute(path)
  const allTools = max(tools.map(toolDate))
  switch (route.kind) {
    case 'tool':
      return toolDate(route.tool)
    case 'category':
      return max([...toolsInCategory(route.category.id).map(toolDate), PAGES_UPDATED])
    case 'guide':
      return guideDate(route.guide)
    case 'guides':
      return max(guides.map(guideDate))
    case 'home':
    case 'tools':
      return max([allTools, ...guides.map(guideDate), PAGES_UPDATED])
    default:
      return PAGES_UPDATED
  }
}

/** Canonical, indexable pages for sitemap.xml, with accurate last-modified dates. */
export function sitemapEntries(): Array<{ path: string; lastmod: string }> {
  return allRoutes()
    .filter((p) => isIndexable(resolveRoute(p)))
    .map((path) => ({ path, lastmod: lastModified(path) }))
}
