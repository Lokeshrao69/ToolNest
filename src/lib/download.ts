import { notifyWorkDone } from './support'

/** Triggers a browser download for a Blob. The object URL is revoked shortly after. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser time to start the download before releasing the memory.
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
  notifyWorkDone()
}

export function baseName(filename: string): string {
  const i = filename.lastIndexOf('.')
  return i > 0 ? filename.slice(0, i) : filename
}

export function extension(filename: string): string {
  const i = filename.lastIndexOf('.')
  return i > 0 ? filename.slice(i + 1).toLowerCase() : ''
}

export function replaceExtension(filename: string, ext: string): string {
  return `${baseName(filename)}.${ext}`
}

/** Strips characters that are invalid in file names on common operating systems. */
export function safeFilename(name: string, fallback = 'file'): string {
  const cleaned = name
    // eslint-disable-next-line no-control-regex -- control characters are exactly what we strip
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 180)
  return cleaned || fallback
}

/** Returns a name that does not collide with `taken`, e.g. "photo (2).jpg". Adds it to `taken`. */
export function uniqueName(name: string, taken: Set<string>): string {
  if (!taken.has(name.toLowerCase())) {
    taken.add(name.toLowerCase())
    return name
  }
  const ext = extension(name)
  const base = baseName(name)
  for (let i = 2; ; i++) {
    const candidate = ext ? `${base} (${i}).${ext}` : `${base} (${i})`
    if (!taken.has(candidate.toLowerCase())) {
      taken.add(candidate.toLowerCase())
      return candidate
    }
  }
}
