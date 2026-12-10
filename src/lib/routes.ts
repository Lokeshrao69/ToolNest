import { activeCategories, getCategory, getToolByPath, tools, toolPath, type Category, type ToolMeta } from '@/registry'

export type ResolvedRoute =
  | { kind: 'home' }
  | { kind: 'tools' }
  | { kind: 'favorites' }
  | { kind: 'about' }
  | { kind: 'privacy' }
  | { kind: 'terms' }
  | { kind: 'category'; category: Category }
  | { kind: 'tool'; tool: ToolMeta; category: Category }
  | { kind: 'not-found' }

const STATIC: Record<string, ResolvedRoute['kind']> = {
  '/': 'home',
  '/tools': 'tools',
  '/favorites': 'favorites',
  '/about': 'about',
  '/privacy': 'privacy',
  '/terms': 'terms',
}

export function normalizePath(pathname: string): string {
  const p = pathname.replace(/\/{2,}/g, '/').replace(/\/+$/, '')
  return p === '' ? '/' : p
}

export function resolveRoute(pathname: string): ResolvedRoute {
  const path = normalizePath(pathname)
  const kind = STATIC[path]
  if (kind) return { kind } as ResolvedRoute
  const parts = path.split('/').filter(Boolean)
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

/** Every URL that should be prerendered and listed in the sitemap. */
export function allRoutes(): string[] {
  return [
    ...Object.keys(STATIC),
    ...activeCategories().map((c) => `/${c.id}`),
    ...tools.map((t) => toolPath(t)),
  ]
}
