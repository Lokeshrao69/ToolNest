import { formatBytes } from './format'

/** Relative paths for files that came from a folder (drag-and-drop or folder picker). */
export const relativePaths = new WeakMap<File, string>()

export function pathOf(file: File): string {
  return relativePaths.get(file) || file.webkitRelativePath || file.name
}

export function matchesAccept(file: File, accept: string[]): boolean {
  if (accept.length === 0 || accept.includes('*')) return true
  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()
  return accept.some((a) => {
    const rule = a.toLowerCase()
    if (rule.startsWith('.')) return name.endsWith(rule)
    if (rule.endsWith('/*')) return type.startsWith(rule.slice(0, -1))
    return type === rule
  })
}

/** Checks a PDF signature within the first 1 KB, as allowed by the PDF specification. */
export async function looksLikePdf(file: Blob): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 1024).arrayBuffer())
  for (let i = 0; i + 4 < head.length; i++) {
    if (head[i] === 0x25 && head[i + 1] === 0x50 && head[i + 2] === 0x44 && head[i + 3] === 0x46 && head[i + 4] === 0x2d) return true
  }
  return false
}

export function sizeError(file: File, maxSize: number): string | null {
  if (file.size === 0) return `“${file.name}” is empty (0 bytes).`
  if (file.size > maxSize) return `“${file.name}” is ${formatBytes(file.size)}, larger than the ${formatBytes(maxSize)} this tool can handle reliably in a browser.`
  return null
}

/** Recursively reads dropped folders (webkitGetAsEntry), recording each file's relative path. */
export async function filesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  const entries = [...dt.items]
    .filter((i) => i.kind === 'file')
    .map((i) => (typeof i.webkitGetAsEntry === 'function' ? i.webkitGetAsEntry() : null))
  if (entries.length === 0 || entries.some((e) => e === null)) return [...dt.files]
  const out: File[] = []
  async function walk(entry: FileSystemEntry, prefix: string): Promise<void> {
    if (entry.isFile) {
      const file = await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject))
      relativePaths.set(file, prefix + file.name)
      out.push(file)
    } else if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader()
      // readEntries returns results in batches; keep reading until empty.
      for (;;) {
        const batch = await new Promise<FileSystemEntry[]>((resolve, reject) => reader.readEntries(resolve, reject))
        if (batch.length === 0) break
        for (const child of batch) await walk(child, `${prefix}${entry.name}/`)
      }
    }
  }
  for (const entry of entries) await walk(entry!, '')
  return out
}
