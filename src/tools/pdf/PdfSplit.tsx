import { useEffect, useMemo, useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { usePdfFiles } from '@/hooks/usePdfFile'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pdfBlob, readBytes, runPdf } from '@/lib/pdf/client'
import { chunkPages, describeGroup, parsePageRanges } from '@/lib/pdf/ranges'
import { baseName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { PageScroller } from '@/components/pdf/PageScroller'
import { PasswordForm } from '@/components/pdf/PasswordForm'
import { PdfNotices } from '@/components/pdf/PdfNotices'
import { Segmented, TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

type Mode = 'ranges' | 'every' | 'single' | 'select'

export default function PdfSplit({ tool }: ToolProps) {
  const { files, add, unlock, clear } = usePdfFiles()
  const task = useTask()
  const [mode, setMode] = useState<Mode>('ranges')
  const [ranges, setRanges] = useState('')
  const [every, setEvery] = useState('2')
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const pdf = files[0]
  const count = pdf?.info?.pageCount ?? 0

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed?.[0]) add([handed[0]])
  }, [tool.id, add])

  // Suggest a default once the page count is known, without overwriting anything the user typed.
  useEffect(() => {
    if (!count) return
    const half = Math.ceil(count / 2)
    setRanges((prev) => prev || (count === 1 ? '1' : `1-${half}, ${half + 1}-${count}`))
  }, [count])

  const plan = useMemo((): { groups: number[][]; error?: string } => {
    if (!count) return { groups: [] }
    if (mode === 'ranges') return parsePageRanges(ranges, count)
    if (mode === 'every') {
      const n = Number(every)
      if (!Number.isInteger(n) || n < 1) return { groups: [], error: 'Enter a whole number of pages, 1 or more.' }
      return { groups: chunkPages(count, n) }
    }
    if (mode === 'single') return { groups: chunkPages(count, 1) }
    const pages = [...selected].sort((a, b) => a - b)
    return pages.length ? { groups: [pages] } : { groups: [], error: 'Select at least one page.' }
  }, [count, mode, ranges, every, selected])

  async function split() {
    if (!pdf) return
    const result = await task.run('Splitting…', async ({ signal, progress }) => {
      const bytes = await readBytes(pdf.file)
      return runPdf({ op: 'split', input: { bytes, password: pdf.password }, groups: plan.groups }, { signal, onProgress: (d, t) => progress(d / t, `Creating file ${d} of ${t}`) })
    })
    if (result) {
      const base = baseName(pdf.file.name)
      setOutput(
        result.map((bytes, i) => {
          const g = plan.groups[i]!
          const label = mode === 'select' ? 'extracted' : describeGroup(g).replace(/ /g, '-').replace('–', '-')
          return { name: `${base}-${label}.pdf`, blob: pdfBlob(bytes), note: pluralize(g.length, 'page') }
        }),
      )
    }
  }

  function toggle(i: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(i)) next.delete(i)
      else next.add(i)
      return next
    })
  }

  function reset() {
    setOutput(null)
    setRanges('')
    setSelected(new Set())
    clear()
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName={`${pdf ? baseName(pdf.file.name) : 'split'}-split.zip`} onReset={reset} resetLabel="Split another PDF" />
      </div>
    )
  }

  if (!pdf) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={['application/pdf', '.pdf']} signature="pdf" maxSize={1024 ** 3} onFiles={add} title="Choose a PDF to split" hint="It stays on your device." />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between gap-3">
          <p className="min-w-0 truncate text-sm">
            <span className="font-medium">{pdf.file.name}</span>{' '}
            <span className="text-muted">
              · {formatBytes(pdf.file.size)}
              {count > 0 && <> · {pluralize(count, 'page')}</>}
            </span>
          </p>
          <Button size="sm" variant="ghost" onClick={reset}>
            <Trash2 className="h-4 w-4" aria-hidden /> Remove
          </Button>
        </div>
        {pdf.status === 'loading' && (
          <p className="flex items-center gap-2 text-sm text-muted" role="status">
            <Spinner /> Reading PDF…
          </p>
        )}
        {pdf.status === 'error' && <Notice tone="danger" title="This PDF can’t be opened" role="alert">{pdf.error}</Notice>}
        {pdf.status === 'password' && <PasswordForm fileName={pdf.file.name} wrong={pdf.wrongPassword} onSubmit={(p) => unlock(pdf.id, p)} />}
        {pdf.status === 'ready' && pdf.doc && (
          <>
            {mode === 'select' && (
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-muted">{selected.size} selected</span>
                <Button size="sm" variant="ghost" onClick={() => setSelected(new Set(Array.from({ length: count }, (_, i) => i)))}>
                  Select all
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
                  Select none
                </Button>
              </div>
            )}
            <PageScroller label={`All ${pluralize(count, 'page')}`}>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5" aria-label="Pages">
                {Array.from({ length: count }, (_, i) => {
                  const groupIndex = plan.groups.findIndex((g) => g.includes(i))
                  const isSel = selected.has(i)
                  const content = (
                    <>
                      <PdfThumbnail doc={pdf.doc!} page={i + 1} width={120} className={cn(mode === 'select' && isSel && 'ring-2 ring-accent')} />
                      <span className="mt-1 flex items-center justify-center gap-1 text-xs text-muted tabular-nums">
                        {mode === 'select' && isSel && <Check className="h-3 w-3 text-accent" aria-hidden />}
                        {i + 1}
                        {mode !== 'select' && groupIndex >= 0 && <span className="text-subtle">· file {groupIndex + 1}</span>}
                      </span>
                    </>
                  )
                  return (
                    <li key={i}>
                      {mode === 'select' ? (
                        <button type="button" onClick={() => toggle(i)} aria-pressed={isSel} aria-label={`Page ${i + 1}`} className="block w-full rounded-md">
                          {content}
                        </button>
                      ) : (
                        <div className={cn(groupIndex < 0 && 'opacity-40')}>{content}</div>
                      )}
                    </li>
                  )
                })}
              </ul>
            </PageScroller>
          </>
        )}
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Split settings">
        <Segmented<Mode>
          label="Split by"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'ranges', label: 'Ranges' },
            { value: 'every', label: 'Every N' },
            { value: 'single', label: 'Each page' },
            { value: 'select', label: 'Pick pages' },
          ]}
        />
        {mode === 'ranges' && (
          <TextField
            label="Page ranges"
            hint="each range → one file"
            value={ranges}
            onChange={(e) => setRanges(e.target.value)}
            placeholder="1-3, 5, 8-10"
            error={plan.error}
          />
        )}
        {mode === 'every' && (
          <TextField label="Pages per file" inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value.replace(/\D/g, '').slice(0, 5))} error={plan.error} />
        )}
        {mode === 'select' && <p className="text-sm text-muted">Click pages to select them. They’ll be saved together as one new PDF.</p>}
        {mode === 'single' && <p className="text-sm text-muted">Every page becomes its own PDF, downloaded together as a ZIP.</p>}
        {!plan.error && plan.groups.length > 0 && (
          <p className="text-sm" role="status">
            Creates <span className="font-medium">{pluralize(plan.groups.length, 'PDF file')}</span>
            {plan.groups.length > 1 && ' (downloaded as a ZIP or individually)'}.
          </p>
        )}
        {mode === 'select' && plan.error && <p className="text-sm text-muted">{plan.error}</p>}
        <PdfNotices infos={[pdf.info]} operation="split" />
        <RunBar task={task} onRun={() => void split()} onCancel={task.cancel} label="Split PDF" disabled={pdf.status !== 'ready' || !!plan.error || plan.groups.length === 0} />
      </aside>
    </div>
  )
}
