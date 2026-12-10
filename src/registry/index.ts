import { categories, getCategory } from './categories'
import { tools } from './tools'
import type { Category, CategoryId, ToolMeta } from './types'

export { categories, getCategory, tools }
export type { Category, CategoryId, ToolMeta }

const byId = new Map(tools.map((t) => [t.id, t]))
const byPath = new Map(tools.map((t) => [toolPath(t), t]))

export function toolPath(tool: Pick<ToolMeta, 'category' | 'slug'>): string {
  return `/${tool.category}/${tool.slug}`
}

export function getTool(id: string): ToolMeta | undefined {
  return byId.get(id)
}

export function getToolByPath(category: string, slug: string): ToolMeta | undefined {
  return byPath.get(`/${category}/${slug}`)
}

/** Main tools of a category; preset size pages are listed separately (see `sizePages`). */
export function toolsInCategory(id: CategoryId): ToolMeta[] {
  return tools.filter((t) => t.category === id && !t.variantOf)
}

/** Preset pages of a tool, or of every tool in a category. */
export function sizePages(filter: { of?: string; category?: CategoryId } = {}): ToolMeta[] {
  return tools.filter((t) => t.variantOf && (!filter.of || t.variantOf === filter.of) && (!filter.category || t.category === filter.category))
}

/** Categories that currently contain at least one available tool. */
export function activeCategories(): Category[] {
  return categories.filter((c) => tools.some((t) => t.category === c.id))
}

export function relatedTools(tool: ToolMeta, limit = 4): ToolMeta[] {
  const out: ToolMeta[] = []
  for (const id of tool.related) {
    const t = byId.get(id)
    if (t && t.id !== tool.id) out.push(t)
  }
  for (const t of tools) {
    if (out.length >= limit) break
    if (t.category === tool.category && t.id !== tool.id && !t.variantOf && !out.includes(t)) out.push(t)
  }
  return out.slice(0, limit)
}

export function popularTools(): ToolMeta[] {
  return tools.filter((t) => t.popular)
}

/** Tools that can take the given file as input (used for suggestions and chaining). */
export function toolsAccepting(file: { type: string; name: string }, excludeId?: string): ToolMeta[] {
  const ext = '.' + (file.name.split('.').pop() ?? '').toLowerCase()
  const mime = file.type.toLowerCase()
  return tools.filter((t) => {
    if (t.id === excludeId || !t.accepts) return false
    return t.accepts.some((a) => {
      if (a === '*') return false // generic tools are not useful suggestions
      if (a.startsWith('.')) return a === ext
      if (a.endsWith('/*')) return mime.startsWith(a.slice(0, -1))
      return a === mime
    })
  })
}
