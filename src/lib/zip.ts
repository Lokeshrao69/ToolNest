import type { AsyncZippable } from 'fflate'

export interface ZipEntry {
  path: string
  data: Blob
}

/**
 * Builds a ZIP archive with fflate (runs compression in background workers).
 * level 0 = store only, 6 = default, 9 = maximum.
 */
export async function createZip(entries: ZipEntry[], level: 0 | 1 | 6 | 9 = 6, onProgress?: (p: number) => void, signal?: AbortSignal): Promise<Blob> {
  const { zip } = await import('fflate')
  const files: AsyncZippable = {}
  let read = 0
  const total = entries.reduce((s, e) => s + e.data.size, 0) || 1
  for (const e of entries) {
    if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
    const bytes = new Uint8Array(await e.data.arrayBuffer())
    // Already-compressed formats gain nothing from deflate; store them to save time.
    const stored = level === 0 || /\.(jpe?g|png|gif|webp|avif|heic|mp4|mov|webm|mkv|mp3|m4a|aac|ogg|opus|flac|zip|gz|7z|rar|pdf|docx|xlsx|pptx)$/i.test(e.path)
    files[e.path] = [bytes, { level: stored ? 0 : level, mtime: new Date() }]
    read += e.data.size
    onProgress?.((read / total) * 0.5)
  }
  return new Promise<Blob>((resolve, reject) => {
    const terminate = zip(files, { level }, (err, data) => {
      signal?.removeEventListener('abort', onAbort)
      if (err) reject(new Error(err.message.includes('memory') ? 'Not enough memory to build this archive. Try fewer or smaller files.' : err.message))
      else {
        onProgress?.(1)
        resolve(new Blob([data as Uint8Array<ArrayBuffer>], { type: 'application/zip' }))
      }
    })
    const onAbort = () => {
      terminate()
      reject(new DOMException('Cancelled', 'AbortError'))
    }
    signal?.addEventListener('abort', onAbort)
  })
}

/** Normalises a path for use inside a ZIP: forward slashes, no leading slash, no "..". */
export function safeZipPath(path: string): string {
  const parts = path
    .replace(/\\/g, '/')
    .split('/')
    .filter((p) => p && p !== '.' && p !== '..')
  return parts.join('/') || 'file'
}
