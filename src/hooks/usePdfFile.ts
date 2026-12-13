import { useCallback, useEffect, useRef, useState } from 'react'
import type { PdfInfo } from '@/lib/pdf/ops'
import { PasswordRequiredError, readBytes, runPdf } from '@/lib/pdf/client'
import { openWithPdfJs, type PDFDocumentProxy } from '@/lib/pdf/pdfjs'
import { releaseThumbnails } from '@/components/pdf/PdfThumbnail'

export interface LoadedPdf {
  id: number
  file: File
  status: 'loading' | 'ready' | 'password' | 'error'
  wrongPassword?: boolean
  password?: string
  info?: PdfInfo
  /** pdf.js document for thumbnails and rendering. */
  doc?: PDFDocumentProxy
  error?: string
}

let nextId = 1

/**
 * Manages a list of PDFs: validates them in the PDF worker, opens them with pdf.js for previews,
 * handles passwords, and frees memory when files are removed or the tool is closed.
 */
export function usePdfFiles() {
  const [files, setFiles] = useState<LoadedPdf[]>([])
  const ref = useRef(files)
  ref.current = files
  // Latest load attempt per file. Submitting a password twice quickly starts two loads; only the
  // newest may update the file, and an older one that finishes later just frees its document.
  const attempts = useRef(new Map<number, number>())

  const update = (id: number, patch: Partial<LoadedPdf>) => setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))

  const load = useCallback(async (id: number, file: File, password?: string) => {
    const attempt = (attempts.current.get(id) ?? 0) + 1
    attempts.current.set(id, attempt)
    const isCurrent = () => attempts.current.get(id) === attempt
    update(id, { status: 'loading', wrongPassword: false })
    try {
      const bytes = await readBytes(file)
      const info = await runPdf({ op: 'info', input: { bytes, password } })
      let doc: PDFDocumentProxy | undefined
      try {
        doc = await openWithPdfJs(bytes, password)
      } catch {
        // Previews are optional: pdf-lib could read the file even if pdf.js can't render it.
      }
      if (!isCurrent() || !ref.current.some((f) => f.id === id)) {
        if (doc) void releaseThumbnails(doc)
        return
      }
      update(id, { status: 'ready', info, doc, password })
    } catch (err) {
      if (!isCurrent()) return
      if (err instanceof PasswordRequiredError) update(id, { status: 'password', wrongPassword: err.wrongPassword })
      else update(id, { status: 'error', error: err instanceof Error ? err.message : 'Could not read this PDF.' })
    }
  }, [])

  const add = useCallback(
    (list: File[]) => {
      const added = list.map<LoadedPdf>((file) => ({ id: nextId++, file, status: 'loading' }))
      setFiles((prev) => [...prev, ...added])
      for (const a of added) void load(a.id, a.file)
      return added
    },
    [load],
  )

  const unlock = useCallback((id: number, password: string) => {
    const f = ref.current.find((x) => x.id === id)
    if (f) void load(id, f.file, password)
  }, [load])

  const remove = useCallback((id: number) => {
    const f = ref.current.find((x) => x.id === id)
    if (f?.doc) void releaseThumbnails(f.doc)
    setFiles((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const clear = useCallback(() => {
    for (const f of ref.current) if (f.doc) void releaseThumbnails(f.doc)
    setFiles([])
  }, [])

  useEffect(
    () => () => {
      for (const f of ref.current) if (f.doc) void releaseThumbnails(f.doc)
    },
    [],
  )

  return { files, setFiles, add, unlock, remove, clear }
}
