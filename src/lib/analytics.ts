import { resolveRoute } from './routes'

/**
 * Removes the query string and fragment from a URL before it is sent to analytics, so search
 * terms such as /tools?q=… never leave the browser with page views. Only the path is reported.
 */
export function redactUrl(url: string): string {
  try {
    const u = new URL(url)
    return `${u.origin}${u.pathname}`
  } catch {
    return url.split(/[?#]/)[0] ?? ''
  }
}

/**
 * Product events. They carry tool ids and (cleaned) search words only: never file names, file
 * contents, text typed into tools, error messages or anything else a user created.
 */
export type AnalyticsEvent =
  | { name: 'tool_success'; tool: string }
  | { name: 'tool_error'; tool: string }
  | { name: 'search'; query: string; results: number; picked?: string }

const EVENT = 'et:analytics'

/**
 * Cleans a search query for analytics: lower-cased, trimmed, at most 40 characters. Queries that
 * look like they could contain personal data (an @, or a run of 4+ digits such as a phone or
 * account number) are dropped entirely.
 */
export function cleanQuery(q: string): string | null {
  const s = q.toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 40)
  if (!s || s.includes('@') || /\d{4,}/.test(s)) return null
  return s
}

/** The id of the tool on the current page, if any. */
export function currentToolId(): string | null {
  if (typeof window === 'undefined') return null
  const r = resolveRoute(window.location.pathname)
  return r.kind === 'tool' ? r.tool.id : null
}

export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window === 'undefined') return
  if (event.name === 'search') {
    const query = cleanQuery(event.query)
    if (!query) return
    event = { ...event, query }
  }
  window.dispatchEvent(new CustomEvent<AnalyticsEvent>(EVENT, { detail: event }))
}

export function onAnalyticsEvent(handler: (e: AnalyticsEvent) => void): () => void {
  const listener = (e: Event) => handler((e as CustomEvent<AnalyticsEvent>).detail)
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}
