import { useState, type DragEvent } from 'react'
import { ArrowLeft, ArrowRight, FilePlus2, RotateCcw, RotateCw, Trash2, Undo2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { SinglePdfTool, type ReadyPdf } from '@/components/pdf/SinglePdfTool'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { PageScroller } from '@/components/pdf/PageScroller'
import { Button } from '@/components/ui/Button'
import { normRotation } from '@/lib/pdf/edit-shared'
import { pluralize } from '@/lib/format'
import { cn } from '@/lib/cn'

interface Item {
  key: number
  source: number | 'blank'
  rotate: number
}

// Original pages are keyed by their index (stable across renders); inserted blank pages count up from here.
let nextKey = 1_000_000
const initial = (count: number): Item[] => Array.from({ length: count }, (_, i) => ({ key: i, source: i, rotate: 0 }))

/** Rotate (preset mode "rotate") and Organize (reorder, delete, insert blank pages). */
export default function PdfPages({ tool, preset }: ToolProps) {
  const organize = preset.mode === 'organize'
  const [items, setItems] = useState<Item[] | null>(null)
  const [dragging, setDragging] = useState<number | null>(null)

  const listFor = (pdf: ReadyPdf) => items ?? initial(pdf.info.pageCount)
  const update = (pdf: ReadyPdf, fn: (list: Item[]) => Item[]) => setItems(fn(listFor(pdf)))

  const rotateAll = (pdf: ReadyPdf, by: number) => update(pdf, (l) => l.map((it) => ({ ...it, rotate: it.rotate + by })))
  const changed = (pdf: ReadyPdf) => {
    const l = listFor(pdf)
    return l.length !== pdf.info.pageCount || l.some((it, i) => it.source !== i || normRotation(it.rotate) !== 0)
  }

  function move(pdf: ReadyPdf, from: number, to: number) {
    update(pdf, (l) => {
      if (to < 0 || to >= l.length) return l
      const next = [...l]
      const [it] = next.splice(from, 1)
      next.splice(to, 0, it!)
      return next
    })
  }

  function onDrop(pdf: ReadyPdf, e: DragEvent, to: number) {
    e.preventDefault()
    if (dragging !== null && dragging !== to) move(pdf, dragging, to)
    setDragging(null)
  }

  return (
    <SinglePdfTool
      tool={tool}
      dropTitle={organize ? 'Choose a PDF to organize' : 'Choose a PDF to rotate'}
      runLabel={organize ? 'Save new PDF' : 'Rotate PDF'}
      busyLabel={organize ? 'Saving…' : 'Rotating…'}
      suffix={organize ? 'organized' : 'rotated'}
      notices={organize ? 'split' : 'edit'}
      onReset={() => setItems(null)}
      canRun
      request={(input, pdf) => {
        const l = listFor(pdf)
        return organize
          ? { op: 'organize', input, plan: l.map(({ source, rotate }) => ({ source, rotate })) }
          : { op: 'rotate', input, rotations: l.map((it) => normRotation(it.rotate)) }
      }}
      preview={(pdf) => {
        const l = listFor(pdf)
        return (
          <PageScroller label="Page list">
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4" aria-label="Pages">
              {l.map((it, i) => {
                const deg = normRotation(it.rotate)
                const label = it.source === 'blank' ? `Blank page (position ${i + 1})` : `Page ${it.source + 1}`
                return (
                  <li
                    key={it.key}
                    draggable={organize}
                    onDragStart={() => setDragging(i)}
                    onDragOver={(e) => organize && e.preventDefault()}
                    onDrop={(e) => organize && onDrop(pdf, e, i)}
                    onDragEnd={() => setDragging(null)}
                    className={cn('rounded-lg border border-transparent p-1.5', dragging === i && 'opacity-50', organize && 'cursor-grab hover:border-border')}
                  >
                    <button
                      type="button"
                      onClick={() => update(pdf, (list) => list.map((x) => (x.key === it.key ? { ...x, rotate: x.rotate + 90 } : x)))}
                      aria-label={`Rotate ${label} clockwise`}
                      className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-md bg-surface-2"
                    >
                      <span className="block w-[70%] transition-transform duration-200 motion-reduce:transition-none" style={{ transform: `rotate(${deg}deg)` }}>
                        {it.source === 'blank' ? (
                          <span className="block aspect-[1/1.414] w-full rounded-md border border-dashed border-border-strong bg-white" />
                        ) : (
                          <PdfThumbnail doc={pdf.doc!} page={it.source + 1} width={140} />
                        )}
                      </span>
                    </button>
                    <div className="mt-1.5 flex items-center justify-between gap-1">
                      <span className="text-xs text-muted tabular-nums">
                        {it.source === 'blank' ? 'Blank' : it.source + 1}
                        {deg !== 0 && <span className="text-subtle"> · {deg}°</span>}
                      </span>
                      {organize && (
                        <span className="flex">
                          <IconBtn label={`Move ${label} earlier`} disabled={i === 0} onClick={() => move(pdf, i, i - 1)}>
                            <ArrowLeft />
                          </IconBtn>
                          <IconBtn label={`Move ${label} later`} disabled={i === l.length - 1} onClick={() => move(pdf, i, i + 1)}>
                            <ArrowRight />
                          </IconBtn>
                          <IconBtn label={`Insert a blank page after ${label}`} onClick={() => update(pdf, (list) => [...list.slice(0, i + 1), { key: nextKey++, source: 'blank', rotate: 0 }, ...list.slice(i + 1)])}>
                            <FilePlus2 />
                          </IconBtn>
                          <IconBtn label={`Delete ${label}`} onClick={() => update(pdf, (list) => list.filter((x) => x.key !== it.key))}>
                            <Trash2 />
                          </IconBtn>
                        </span>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          </PageScroller>
        )
      }}
      settings={(pdf) => {
        const l = listFor(pdf)
        const kept = l.filter((it) => it.source !== 'blank').length
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              {organize
                ? 'Drag pages, or use the arrows, to change the order. Click a page to rotate it.'
                : 'Click a page to rotate it by 90°, or rotate every page at once.'}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => rotateAll(pdf, -90)}>
                <RotateCcw className="h-4 w-4" aria-hidden /> All left
              </Button>
              <Button size="sm" onClick={() => rotateAll(pdf, 90)}>
                <RotateCw className="h-4 w-4" aria-hidden /> All right
              </Button>
              {changed(pdf) && (
                <Button size="sm" variant="ghost" onClick={() => setItems(null)}>
                  <Undo2 className="h-4 w-4" aria-hidden /> Undo changes
                </Button>
              )}
            </div>
            {organize && (
              <p className="text-sm" role="status">
                New PDF: <span className="font-medium">{pluralize(l.length, 'page')}</span>
                {kept < pdf.info.pageCount && <span className="text-muted"> ({pluralize(pdf.info.pageCount - kept, 'page')} removed)</span>}
              </p>
            )}
          </div>
        )
      }}
    />
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted hover:bg-surface-2 hover:text-fg disabled:opacity-30 [&_svg]:h-3.5 [&_svg]:w-3.5"
    >
      {children}
    </button>
  )
}
