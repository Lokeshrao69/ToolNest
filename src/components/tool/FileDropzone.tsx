import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { FolderOpen, Upload, X } from 'lucide-react'
import { filesFromDataTransfer, looksLikePdf, matchesAccept, relativePaths, sizeError } from '@/lib/files'
import { detectFileType } from '@/lib/filetype'
import { cn } from '@/lib/cn'

export type Signature = 'pdf' | 'image' | 'none'

export interface DropzoneProps {
  accept: string[]
  multiple?: boolean
  maxSize?: number
  signature?: Signature
  onFiles: (files: File[]) => void
  title: string
  hint?: ReactNode
  compact?: boolean
  allowFolders?: boolean
  /** Accept images pasted from the clipboard (Ctrl/⌘+V) anywhere on the page. */
  allowPaste?: boolean
  disabled?: boolean
}

const DEFAULT_MAX = 2 * 1024 ** 3

async function validate(file: File, accept: string[], signature: Signature, maxSize: number): Promise<string | null> {
  const size = sizeError(file, maxSize)
  if (size) return size
  if (signature === 'pdf') {
    if (!(await looksLikePdf(file))) return `“${file.name}” is not a PDF file${file.name.toLowerCase().endsWith('.pdf') ? ' (its contents don’t start like a PDF — it may be damaged or renamed)' : ''}.`
    return null
  }
  if (signature === 'image') {
    const detected = await detectFileType(file)
    if (detected?.mime.startsWith('image/')) return null
    // Formats we don't sniff ourselves but some browsers can decode: let the browser try.
    if (!detected && /\.(ico|cur|tiff?|jxl)$/i.test(file.name)) return null
    return `“${file.name}” doesn’t look like an image this tool can open.`
  }
  if (!matchesAccept(file, accept)) return `“${file.name}” isn’t a supported file type.`
  return null
}

export function FileDropzone({
  accept,
  multiple = false,
  maxSize = DEFAULT_MAX,
  signature = 'none',
  onFiles,
  title,
  hint,
  compact = false,
  allowFolders = false,
  allowPaste = false,
  disabled = false,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const folderRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  // The page is prerendered: until React hydrates, file pickers would have no handler and a
  // chosen file would be silently lost, so the buttons stay disabled until then.
  const [hydrated, setHydrated] = useState(false)
  useEffect(() => setHydrated(true), [])
  const hintId = useId()
  const onFilesRef = useRef(onFiles)
  onFilesRef.current = onFiles

  async function accept_(list: File[]) {
    if (disabled || list.length === 0) return
    setBusy(true)
    const picked = multiple ? list : list.slice(0, 1)
    const good: File[] = []
    const bad: string[] = []
    for (const f of picked) {
      const err = await validate(f, accept, signature, maxSize)
      if (err) bad.push(err)
      else good.push(f)
    }
    if (!multiple && list.length > 1) bad.push('This tool works on one file at a time — only the first file was added.')
    setErrors(bad)
    setBusy(false)
    if (good.length) onFilesRef.current(good)
  }
  const acceptRef = useRef(accept_)
  acceptRef.current = accept_

  useEffect(() => {
    if (!allowPaste) return
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA'].includes(target.tagName)) return
      const files = [...(e.clipboardData?.files ?? [])]
      if (files.length) {
        e.preventDefault()
        // Pasted screenshots are often all called "image.png"; give them a unique name.
        const named = files.map((f, i) =>
          f.name === 'image.png' ? new File([f], `pasted-${Date.now()}${i ? `-${i}` : ''}.png`, { type: f.type }) : f,
        )
        void acceptRef.current(named)
      }
    }
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  }, [allowPaste])

  const acceptAttr = accept.includes('*') ? undefined : accept.join(',')

  return (
    <div>
      <div
        onDragEnter={(e) => {
          e.preventDefault()
          if (!disabled) setDragging(true)
        }}
        onDragOver={(e) => {
          e.preventDefault()
          e.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false)
        }}
        onDrop={async (e) => {
          e.preventDefault()
          setDragging(false)
          const files = allowFolders ? await filesFromDataTransfer(e.dataTransfer) : [...e.dataTransfer.files]
          void accept_(files)
        }}
        data-dropzone={hydrated ? 'ready' : 'loading'}
        className={cn(
          'relative flex flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors',
          compact ? 'gap-2 px-4 py-4 sm:flex-row sm:gap-4' : 'gap-3 px-6 py-12 sm:py-16',
          dragging ? 'border-accent bg-accent-soft' : 'border-border-strong bg-bg hover:border-subtle',
          disabled && 'pointer-events-none opacity-50',
        )}
      >
        {!compact && (
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-2 text-muted">
            <Upload className="h-5 w-5" aria-hidden />
          </span>
        )}
        <div className={cn(compact && 'sm:text-left')}>
          <p className={cn('font-medium', compact ? 'text-sm' : 'text-base')}>{dragging ? 'Drop to add' : title}</p>
          {hint && (
            <p id={hintId} className="mt-1 text-sm text-muted">
              {hint}
            </p>
          )}
        </div>
        <div className={cn('flex flex-wrap items-center justify-center gap-2', compact && 'sm:ml-auto')}>
          <button
            type="button"
            disabled={disabled || busy || !hydrated}
            onClick={() => inputRef.current?.click()}
            aria-describedby={hint ? hintId : undefined}
            className={cn(
              'inline-flex items-center gap-2 rounded-lg font-medium shadow-soft transition-opacity hover:opacity-90',
              compact ? 'h-9 bg-surface px-3 text-sm border border-border-strong' : 'h-11 bg-ink px-5 text-ink-fg',
            )}
          >
            {compact ? 'Add more' : multiple ? 'Choose files' : 'Choose file'}
          </button>
          {allowFolders && (
            <button
              type="button"
              disabled={disabled || busy || !hydrated}
              onClick={() => folderRef.current?.click()}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border border-border-strong bg-surface font-medium shadow-soft hover:bg-surface-2',
                compact ? 'h-9 px-3 text-sm' : 'h-11 px-4',
              )}
            >
              <FolderOpen className="h-4 w-4" aria-hidden /> {compact ? 'Folder' : 'Choose folder'}
            </button>
          )}
        </div>
        {!compact && <p className="text-xs text-subtle">or drag and drop{allowPaste ? ', or paste' : ''}</p>}
        <input
          ref={inputRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          accept={acceptAttr}
          multiple={multiple}
          onChange={(e) => {
            void accept_([...(e.target.files ?? [])])
            e.target.value = ''
          }}
        />
        {allowFolders && (
          <input
            ref={folderRef}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            multiple
            webkitdirectory=""
            onChange={(e) => {
              const files = [...(e.target.files ?? [])]
              for (const f of files) if (f.webkitRelativePath) relativePaths.set(f, f.webkitRelativePath)
              void accept_(files)
              e.target.value = ''
            }}
          />
        )}
      </div>
      {errors.length > 0 && (
        <div role="alert" className="mt-3 rounded-lg border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm">
          <div className="flex items-start justify-between gap-3">
            <ul className="space-y-1">
              {errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
            <button type="button" onClick={() => setErrors([])} aria-label="Dismiss errors" className="text-muted hover:text-fg">
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
