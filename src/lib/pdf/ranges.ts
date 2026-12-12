/**
 * Parses page selections such as "1-3, 5, 8-" into groups of zero-based page indexes.
 * Each comma-separated part becomes one group. Open ranges ("8-", "-3") are allowed.
 */
export interface RangeParse {
  groups: number[][]
  error?: string
}

export function parsePageRanges(input: string, pageCount: number): RangeParse {
  const parts = input
    .split(/[,;\n]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 0) return { groups: [], error: 'Enter at least one page or range, for example 1-3, 5.' }
  const groups: number[][] = []
  for (const part of parts) {
    const m = /^(\d*)\s*(?:[-–—]|to)\s*(\d*)$/i.exec(part) ?? /^(\d+)$/.exec(part)
    if (!m) return { groups: [], error: `“${part}” isn’t a valid page or range.` }
    const single = m.length === 2 || m[2] === undefined
    const start = m[1] ? Number(m[1]) : 1
    let end = single ? start : m[2] ? Number(m[2]) : pageCount
    if (single) end = start
    if (start < 1 || end < 1) return { groups: [], error: 'Page numbers start at 1.' }
    if (start > pageCount || end > pageCount)
      return { groups: [], error: `“${part}” goes beyond the last page (${pageCount}).` }
    const step = start <= end ? 1 : -1
    const group: number[] = []
    for (let p = start; step > 0 ? p <= end : p >= end; p += step) group.push(p - 1)
    groups.push(group)
  }
  return { groups }
}

/** Splits [0..pageCount) into consecutive chunks of `size` pages. */
export function chunkPages(pageCount: number, size: number): number[][] {
  const n = Math.max(1, Math.floor(size))
  const out: number[][] = []
  for (let i = 0; i < pageCount; i += n) out.push(Array.from({ length: Math.min(n, pageCount - i) }, (_, k) => i + k))
  return out
}

/** Human description of a group of zero-based indexes, e.g. "pages 1–3". */
export function describeGroup(group: number[]): string {
  if (group.length === 1) return `page ${group[0]! + 1}`
  const contiguous = group.every((p, i) => i === 0 || p === group[i - 1]! + 1)
  return contiguous ? `pages ${group[0]! + 1}–${group[group.length - 1]! + 1}` : `${group.length} pages`
}
