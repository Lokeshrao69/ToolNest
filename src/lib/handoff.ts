/**
 * Tool chaining: passes output files from one tool to the next without downloading and
 * re-uploading. Files are held in this tab's memory only. Nothing is written to disk or sent
 * anywhere, and reloading the page clears it.
 */
let pending: { toolId: string; files: File[]; at: number } | null = null
let clearTimer: ReturnType<typeof setTimeout> | undefined

export function handOff(toolId: string, files: File[]): void {
  pending = { toolId, files, at: Date.now() }
}

/**
 * Returns files handed to `toolId`. Repeated calls in quick succession (e.g. React StrictMode
 * double-invoking effects) receive the same files; the hand-off is released shortly after.
 */
export function takeHandoff(toolId: string): File[] | null {
  if (!pending || pending.toolId !== toolId || Date.now() - pending.at > 60_000) return null
  const files = pending.files
  clearTimeout(clearTimer)
  clearTimer = setTimeout(() => {
    pending = null
  }, 500)
  return files
}
