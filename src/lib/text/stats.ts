export interface TextStats {
  words: number
  /** User-perceived characters (grapheme clusters), so 👍🏽 counts once. */
  characters: number
  charactersNoSpaces: number
  /** UTF-16 code units: what JavaScript's `length` and many platforms count. */
  utf16Length: number
  bytes: number
  sentences: number
  paragraphs: number
  lines: number
  readingMinutes: number
  speakingMinutes: number
}

export const READING_WPM = 238
export const SPEAKING_WPM = 150

const hasSegmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl

function countGraphemes(text: string): number {
  if (!hasSegmenter) return [...text].length
  let n = 0
  for (const _ of new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)) n++
  return n
}

export function countWords(text: string): number {
  if (!text.trim()) return 0
  if (hasSegmenter) {
    let n = 0
    for (const s of new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)) if (s.isWordLike) n++
    return n
  }
  return text.trim().split(/\s+/).length
}

function countSentences(text: string): number {
  if (!text.trim()) return 0
  if (hasSegmenter) {
    let n = 0
    for (const s of new Intl.Segmenter(undefined, { granularity: 'sentence' }).segment(text)) if (/[\p{L}\p{N}]/u.test(s.segment)) n++
    return n
  }
  return text.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim()).length
}

export function computeStats(text: string): TextStats {
  const words = countWords(text)
  return {
    words,
    characters: countGraphemes(text),
    charactersNoSpaces: countGraphemes(text.replace(/\s+/g, '')),
    utf16Length: text.length,
    bytes: new TextEncoder().encode(text).length,
    sentences: countSentences(text),
    paragraphs: text.trim() ? text.split(/\n\s*\n/).filter((p) => p.trim()).length : 0,
    lines: text ? text.split(/\r\n|\r|\n/).length : 0,
    readingMinutes: words / READING_WPM,
    speakingMinutes: words / SPEAKING_WPM,
  }
}

const STOP = new Set(
  'a an and are as at be but by for from has have he her his i if in into is it its me my not of on or our she so that the their them they this to was we were what when which who will with you your'.split(' '),
)

export function topKeywords(text: string, limit = 8): Array<{ word: string; count: number; share: number }> {
  const counts = new Map<string, number>()
  let total = 0
  const segments = hasSegmenter
    ? [...new Intl.Segmenter(undefined, { granularity: 'word' }).segment(text)].filter((s) => s.isWordLike).map((s) => s.segment)
    : text.split(/\s+/)
  for (const raw of segments) {
    const w = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    if (!w) continue
    total++
    if (STOP.has(w) || /^\d+$/.test(w) || w.length < 3) continue
    counts.set(w, (counts.get(w) ?? 0) + 1)
  }
  return [...counts.entries()]
    .filter(([, c]) => c > 1)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word, count]) => ({ word, count, share: total ? count / total : 0 }))
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0 sec'
  const secs = Math.round(minutes * 60)
  if (secs < 60) return `${secs} sec`
  const m = Math.floor(secs / 60)
  const s = secs % 60
  if (m < 60) return s ? `${m} min ${s} sec` : `${m} min`
  return `${Math.floor(m / 60)} h ${m % 60} min`
}
