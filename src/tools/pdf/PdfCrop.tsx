import { useEffect, useState } from 'react'
import type { ToolProps } from '@/tools/types'
import { SinglePdfTool } from '@/components/pdf/SinglePdfTool'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { TextField } from '@/components/ui/Field'
import { MM_TO_PT } from '@/lib/pdf/edit-shared'

type Side = 'top' | 'right' | 'bottom' | 'left'
const SIDES: Side[] = ['top', 'right', 'bottom', 'left']
const LABEL: Record<Side, string> = { top: 'Top', right: 'Right', bottom: 'Bottom', left: 'Left' }

export default function PdfCrop({ tool }: ToolProps) {
  const [mm, setMm] = useState<Record<Side, string>>({ top: '10', right: '10', bottom: '10', left: '10' })
  const values = Object.fromEntries(SIDES.map((s) => [s, Number(mm[s] || 0)])) as Record<Side, number>
  const invalid = SIDES.some((s) => !Number.isFinite(values[s]) || values[s] < 0 || values[s] > 500)
  const allZero = SIDES.every((s) => values[s] === 0)

  return (
    <SinglePdfTool
      tool={tool}
      dropTitle="Choose a PDF to crop"
      runLabel="Crop PDF"
      busyLabel="Cropping…"
      suffix="cropped"
      canRun={!invalid && !allZero}
      request={(input) => ({
        op: 'crop',
        input,
        margins: { top: values.top * MM_TO_PT, right: values.right * MM_TO_PT, bottom: values.bottom * MM_TO_PT, left: values.left * MM_TO_PT },
      })}
      preview={(pdf) => (
        <CropPreview pdf={pdf.doc!} values={values} />
      )}
      settings={() => (
        <div className="space-y-4">
          <p className="text-sm text-muted">Trim this much from each edge of every page, in millimetres.</p>
          <div className="grid grid-cols-2 gap-3">
            {SIDES.map((s) => (
              <TextField
                key={s}
                label={`${LABEL[s]} (mm)`}
                inputMode="decimal"
                value={mm[s]}
                onChange={(e) => setMm((m) => ({ ...m, [s]: e.target.value.replace(/[^\d.]/g, '').slice(0, 5) }))}
              />
            ))}
          </div>
          {invalid && <p className="text-sm text-danger">Enter margins between 0 and 500 mm.</p>}
          {allZero && <p className="text-sm text-muted">Enter at least one margin.</p>}
          <p className="text-xs text-muted">Cropping hides the edges; the hidden content stays in the file. To remove sensitive content permanently, don’t rely on cropping.</p>
        </div>
      )}
    />
  )
}

function CropPreview({ pdf, values }: { pdf: Parameters<typeof PdfThumbnail>[0]['doc']; values: Record<Side, number> }) {
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => {
    let alive = true
    pdf
      .getPage(1)
      .then((p) => {
        // Viewport size is in points (1/72 inch) with the page rotation applied.
        const vp = p.getViewport({ scale: 1 })
        if (alive) setSize({ w: vp.width, h: vp.height })
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [pdf])
  const pct = (v: number, of: number | undefined) => (of ? `${Math.min(50, ((v * MM_TO_PT) / of) * 100)}%` : '0%')
  return (
    <div className="mx-auto max-w-sm">
      <div className="relative">
        <PdfThumbnail doc={pdf} page={1} width={360} />
        <div
          aria-hidden
          className="pointer-events-none absolute border-2 border-dashed border-accent shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]"
          style={{ top: pct(values.top, size?.h), right: pct(values.right, size?.w), bottom: pct(values.bottom, size?.h), left: pct(values.left, size?.w) }}
        />
      </div>
      <p className="mt-2 text-center text-xs text-muted">Shaded areas are cropped away (page 1 shown)</p>
    </div>
  )
}
