import type { ToolMeta } from '@/registry/types'
import { getCategory } from '@/registry/categories'

/**
 * Lightweight tool search: tokenisation, synonym expansion, prefix and typo-tolerant matching.
 * No network, no AI API — a few kilobytes of code that runs on every keystroke in < 1 ms.
 */

const STOPWORDS = new Set([
  'a', 'an', 'the', 'my', 'to', 'into', 'for', 'of', 'and', 'or', 'from', 'in', 'on', 'with', 'how',
  'i', 'me', 'please', 'online', 'free', 'tool', 'file', 'files', 'make', 'do', 'can', 'want', 'it', 'is', 'some',
])

/**
 * Each group maps everyday phrasing onto the vocabulary used in the registry.
 * The first word of a group is the canonical term; every member expands to all others.
 */
const SYNONYM_GROUPS: string[][] = [
  ['compress', 'smaller', 'shrink', 'reduce', 'minimize', 'minimise', 'optimize', 'optimise', 'lighter', 'decrease', 'squeeze'],
  ['merge', 'combine', 'join', 'append', 'concatenate', 'unite', 'together'],
  ['split', 'separate', 'divide', 'cut', 'extract', 'break'],
  ['image', 'photo', 'photos', 'picture', 'pictures', 'pic', 'pics', 'img', 'images', 'graphic'],
  ['pdf', 'document', 'documents', 'doc', 'docs'],
  ['convert', 'change', 'turn', 'transform', 'save', 'export'],
  ['resize', 'scale', 'dimensions', 'enlarge'],
  ['jpg', 'jpeg'],
  ['metadata', 'exif', 'details', 'gps', 'location', 'info'],
  ['qr', 'qrcode'],
  ['wifi', 'wireless', 'wlan', 'network'],
  ['zip', 'archive', 'bundle'],
  ['count', 'counter', 'length', 'many'],
  ['words', 'word'],
  ['characters', 'character', 'chars', 'letters'],
  ['format', 'formatter', 'beautify', 'prettify', 'pretty', 'indent'],
  ['minify', 'minifier', 'compact', 'uglify'],
  ['validate', 'validator', 'check', 'lint', 'verify'],
  ['video', 'movie', 'clip', 'film'],
  ['audio', 'sound', 'music', 'song'],
]

const SYNONYMS = new Map<string, string[]>()
const CANONICAL = new Map<string, string>()
for (const group of SYNONYM_GROUPS) {
  for (const word of group) if (!CANONICAL.has(word)) CANONICAL.set(word, group[0]!)
  for (const word of group) {
    const existing = SYNONYMS.get(word) ?? []
    SYNONYMS.set(word, [...new Set([...existing, ...group])])
  }
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/wi-fi/g, 'wifi')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function tokenize(text: string): string[] {
  return normalize(text).split(' ').filter(Boolean)
}

/** Bounded Levenshtein distance: returns max+1 as soon as the distance exceeds max. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      const v = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost)
      cur.push(v)
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev = cur
  }
  return prev[b.length]!
}

interface Field {
  tokens: string[]
  weight: number
}

interface IndexedTool {
  tool: ToolMeta
  fields: Field[]
  name: string
}

function matchToken(q: string, tokens: string[]): number {
  let best = 0
  for (const t of tokens) {
    if (t === q) return 1
    if (t.startsWith(q)) best = Math.max(best, q.length >= 2 ? 0.85 : 0.5)
    else if (q.length >= 4 && t.includes(q)) best = Math.max(best, 0.6)
    else if (q.length >= 4 && t.length >= 4) {
      const allowed = q.length >= 7 ? 2 : 1
      if (editDistance(q, t, allowed) <= allowed) best = Math.max(best, 0.55)
    }
  }
  return best
}

export function buildIndex(tools: ToolMeta[]): IndexedTool[] {
  return tools.map((tool) => {
    const category = getCategory(tool.category)
    return {
      tool,
      name: normalize(tool.name),
      fields: [
        { tokens: tokenize(tool.name), weight: 3 },
        { tokens: tool.keywords.flatMap(tokenize), weight: 2 },
        { tokens: tokenize(`${category?.name ?? ''} ${category?.short ?? ''} ${(tool.formats?.input ?? []).join(' ')} ${(tool.formats?.output ?? []).join(' ')}`), weight: 1.2 },
        { tokens: tokenize(tool.description), weight: 0.6 },
      ],
    }
  })
}

export interface SearchResult {
  tool: ToolMeta
  score: number
}

export function search(index: IndexedTool[], query: string, limit = 8): SearchResult[] {
  const raw = tokenize(query)
  if (raw.length === 0) return []
  const meaningful = raw.filter((t) => !STOPWORDS.has(t))
  const terms = meaningful.length > 0 ? meaningful : raw
  const normQuery = normalize(query)

  const results: SearchResult[] = []
  for (const entry of index) {
    let score = 0
    let matched = 0
    for (const term of terms) {
      const variants = SYNONYMS.get(term) ?? [term]
      let best = 0
      for (const variant of variants) {
        const isOriginal = variant === term
        for (const field of entry.fields) {
          const m = matchToken(variant, field.tokens)
          if (m === 0) continue
          // Synonym hits count slightly less than literal hits.
          const s = m * field.weight * (isOriginal ? 1 : 0.8)
          if (s > best) best = s
        }
      }
      if (best > 0) matched++
      score += best
    }
    if (matched === 0) continue
    // Require most of the meaningful terms to match so "png to jpg" doesn't return every PNG tool equally.
    const coverage = matched / terms.length
    if (terms.length > 1 && coverage < 0.5) continue
    score *= coverage
    if (entry.name === normQuery) score += 10
    else if (entry.name.startsWith(normQuery)) score += 3
    // Order matters for conversions: "png to jpg" should prefer PNG→JPG over JPG→PNG.
    if (terms.length >= 2) {
      const canon = (w: string) => CANONICAL.get(w) ?? w
      const nameTokens = tokenize(entry.tool.name).map(canon)
      const firstIdx = nameTokens.indexOf(canon(terms[0]!))
      const lastIdx = nameTokens.indexOf(canon(terms[terms.length - 1]!))
      if (firstIdx !== -1 && lastIdx !== -1 && firstIdx < lastIdx) score += 2
    }
    if (entry.tool.popular) score += 0.3
    results.push({ tool: entry.tool, score })
  }
  results.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name))
  return results.slice(0, limit)
}
