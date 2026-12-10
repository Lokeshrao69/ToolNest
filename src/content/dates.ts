/**
 * Last content update of the static pages (about, privacy, terms, FAQ, contact) and of the
 * homepage layout. Update it when you change those pages: it feeds sitemap.xml's lastmod and the
 * "Last updated" line of the policies.
 */
export const PAGES_UPDATED = '2026-12-10'

export function formatDate(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
}
