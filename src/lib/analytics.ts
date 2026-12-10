/**
 * Removes the query string and fragment from a URL before it is sent to analytics, so search
 * terms such as /tools?q=… never leave the browser. Only the path is reported.
 */
export function redactUrl(url: string): string {
  try {
    const u = new URL(url)
    return `${u.origin}${u.pathname}`
  } catch {
    return url.split(/[?#]/)[0] ?? ''
  }
}
