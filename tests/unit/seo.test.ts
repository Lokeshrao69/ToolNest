import { describe, expect, it } from 'vitest'
import { cleanQuery } from '@/lib/analytics'
import { allRoutes, lastModified, resolveRoute, sitemapEntries } from '@/lib/routes'
import { getPageMeta, renderHead } from '@/lib/seo'
import { guides } from '@/content/guides'
import { getTool, tools } from '@/registry'

describe('cleanQuery (internal search analytics)', () => {
  it('normalises ordinary queries', () => {
    expect(cleanQuery('  Compress   PDF ')).toBe('compress pdf')
    expect(cleanQuery('x'.repeat(80))).toHaveLength(40)
  })
  it('drops queries that may contain personal data', () => {
    expect(cleanQuery('me@example.com')).toBeNull()
    expect(cleanQuery('invoice 12345678')).toBeNull()
    expect(cleanQuery('   ')).toBeNull()
  })
})

describe('sitemap', () => {
  it('lists every indexable route once and never personal or error pages', () => {
    const paths = sitemapEntries().map((e) => e.path)
    expect(new Set(paths).size).toBe(paths.length)
    expect(paths).not.toContain('/favorites')
    for (const t of tools) expect(paths).toContain(`/${t.category}/${t.slug}`)
    for (const g of guides) expect(paths).toContain(`/guides/${g.slug}`)
  })
  it('uses content dates, not the build date', () => {
    for (const e of sitemapEntries()) expect(e.lastmod).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    const t = tools[0]!
    expect(lastModified(`/${t.category}/${t.slug}`)).toBe(t.updated ?? t.added)
  })
  it('resolves every prerendered route', () => {
    for (const r of allRoutes()) expect(resolveRoute(r).kind).not.toBe('not-found')
  })
})

describe('content integrity', () => {
  it('guides only reference tools that exist', () => {
    for (const g of guides) {
      for (const id of g.tools) expect(getTool(id), `${g.slug} → ${id}`).toBeDefined()
      for (const s of g.sections) if (s.tool) expect(getTool(s.tool), `${g.slug} → ${s.tool}`).toBeDefined()
    }
  })
  it('every tool has related tools that exist, use cases and FAQs', () => {
    for (const t of tools) {
      for (const id of t.related) expect(getTool(id), `${t.id} → ${id}`).toBeDefined()
      expect(t.useCases.length, t.id).toBeGreaterThan(0)
      expect(t.faq.length, t.id).toBeGreaterThan(0)
      expect(t.added).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    }
  })
})

describe('page metadata', () => {
  it('tool pages carry breadcrumb, application and FAQ structured data', () => {
    const meta = getPageMeta('/pdf/merge')
    expect(meta.jsonLd.map((j) => (j as { '@type': string })['@type'])).toEqual(['BreadcrumbList', 'WebApplication', 'FAQPage'])
    expect(meta.noindex).toBe(false)
  })
  it('personal and missing pages are noindex', () => {
    expect(getPageMeta('/favorites').noindex).toBe(true)
    expect(getPageMeta('/nope/nothing').noindex).toBe(true)
  })
  it('escapes structured data so it cannot break out of its script tag', () => {
    const head = renderHead({ ...getPageMeta('/'), jsonLd: [{ '@context': 'https://schema.org', '@type': 'Thing', name: '</script><b>' }] })
    expect(head).not.toContain('</script><b>')
  })
})
