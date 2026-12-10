/**
 * "Work done" signal used to show a one-time thank-you / support prompt after a user has
 * downloaded a result. Only an event name crosses this boundary, never file names or contents.
 */
const EVENT = 'et:work-done'
const SHOWN_KEY = 'et:support-prompt-shown'

export function notifyWorkDone(): void {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new Event(EVENT))
}

export function onWorkDone(handler: () => void): () => void {
  window.addEventListener(EVENT, handler)
  return () => window.removeEventListener(EVENT, handler)
}

/** True the first time it is called in a browser session; false afterwards (so we never nag). */
export function claimSupportPrompt(): boolean {
  try {
    if (sessionStorage.getItem(SHOWN_KEY)) return false
    sessionStorage.setItem(SHOWN_KEY, '1')
    return true
  } catch {
    return false // storage disabled: stay quiet rather than risk showing it on every download
  }
}
