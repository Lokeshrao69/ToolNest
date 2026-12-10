const UNITS = ['B', 'KB', 'MB', 'GB', 'TB']

/** Human-readable size using 1 KB = 1024 bytes, matching what operating systems display. */
export function formatBytes(bytes: number, digits = 1): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  let i = 0
  let v = bytes
  while (v >= 1024 && i < UNITS.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 100 ? 0 : digits)} ${UNITS[i]}`
}

/** Positive when output is smaller: 0.25 means 25% saved. */
export function savedRatio(original: number, output: number): number {
  if (original <= 0) return 0
  return (original - output) / original
}

export function formatPercent(ratio: number): string {
  const pct = Math.round(ratio * 1000) / 10
  return `${pct % 1 === 0 ? pct.toFixed(0) : pct.toFixed(1)}%`
}

export function pluralize(n: number, one: string, many = `${one}s`): string {
  return `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`
}

/** Lower-cases the first letter for use mid-sentence, keeping acronyms: “Image tools” → “image tools”, “PDF tools” stays. */
export function midSentence(name: string): string {
  return /^[A-Z]{2,}/.test(name) ? name : name.charAt(0).toLowerCase() + name.slice(1)
}
