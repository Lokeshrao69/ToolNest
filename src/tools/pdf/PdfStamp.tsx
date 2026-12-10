import { useState } from 'react'
import type { ToolProps } from '@/tools/types'
import { SinglePdfTool } from '@/components/pdf/SinglePdfTool'
import { PdfThumbnail } from '@/components/pdf/PdfThumbnail'
import { Checkbox, Segmented, SelectField, Slider, TextField } from '@/components/ui/Field'
import { formatPageNumber, type NumberFormat } from '@/lib/pdf/edit-shared'
import type { NumberPosition } from '@/lib/pdf/edit'
import { cn } from '@/lib/cn'

/** Latin-1 characters the built-in Helvetica font can draw (checked again, exactly, in the worker). */
const EXTRA = new Set([0x20ac, 0x2013, 0x2014, 0x2018, 0x2019, 0x201c, 0x201d, 0x2022, 0x2026])
const supported = (text: string) =>
  [...text].every((ch) => {
    const c = ch.codePointAt(0)!
    return (c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || EXTRA.has(c)
  })

const COLORS: Record<string, { label: string; rgb: [number, number, number]; css: string }> = {
  grey: { label: 'Grey', rgb: [0.45, 0.45, 0.45], css: '#737373' },
  red: { label: 'Red', rgb: [0.8, 0.1, 0.1], css: '#cc1a1a' },
  blue: { label: 'Blue', rgb: [0.1, 0.3, 0.8], css: '#1a4dcc' },
  black: { label: 'Black', rgb: [0, 0, 0], css: '#000000' },
}

/** Watermark (preset mode "watermark") and Page numbers (preset mode "numbers"). */
export default function PdfStamp({ tool, preset }: ToolProps) {
  return preset.mode === 'numbers' ? <PageNumbers tool={tool} preset={preset} /> : <Watermark tool={tool} preset={preset} />
}

function Watermark({ tool }: ToolProps) {
  const [text, setText] = useState('CONFIDENTIAL')
  const [size, setSize] = useState(48)
  const [opacity, setOpacity] = useState(25)
  const [angle, setAngle] = useState<'0' | '45' | '90'>('45')
  const [color, setColor] = useState('grey')
  const [layout, setLayout] = useState<'center' | 'tile'>('center')
  const trimmed = text.trim()
  const error = !trimmed ? 'Enter the watermark text.' : !supported(trimmed) ? 'Use Latin letters, digits and common punctuation. Other scripts aren’t supported yet.' : undefined
  const c = COLORS[color]!

  return (
    <SinglePdfTool
      tool={tool}
      dropTitle="Choose a PDF to watermark"
      runLabel="Add watermark"
      busyLabel="Adding watermark…"
      suffix="watermarked"
      canRun={!error}
      request={(input) => ({
        op: 'watermark',
        input,
        options: { text: trimmed, size, opacity: opacity / 100, angle: Number(angle), color: c.rgb, layout },
      })}
      preview={(pdf) => (
        <div className="mx-auto max-w-sm">
          <div className="relative overflow-hidden">
            <PdfThumbnail doc={pdf.doc!} page={1} width={360} />
            {trimmed && !error && (
              <div aria-hidden className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden">
                <div className={cn(layout === 'tile' && 'grid grid-cols-2 gap-x-6 gap-y-10')}>
                  {Array.from({ length: layout === 'tile' ? 8 : 1 }, (_, i) => (
                    <span
                      key={i}
                      className="block font-bold whitespace-nowrap"
                      style={{ color: c.css, opacity: opacity / 100, fontSize: `${size * 0.5}px`, transform: `rotate(${-Number(angle)}deg)`, fontFamily: 'Helvetica, Arial, sans-serif' }}
                    >
                      {trimmed}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <p className="mt-2 text-center text-xs text-muted">Preview of page 1 (approximate)</p>
        </div>
      )}
      settings={() => (
        <div className="space-y-4">
          <TextField label="Watermark text" value={text} maxLength={80} onChange={(e) => setText(e.target.value)} error={error} />
          <Segmented label="Layout" value={layout} onChange={setLayout} options={[{ value: 'center', label: 'Once, centred' }, { value: 'tile', label: 'Repeated' }]} />
          <Segmented label="Angle" value={angle} onChange={setAngle} options={[{ value: '0', label: 'Flat' }, { value: '45', label: 'Diagonal' }, { value: '90', label: 'Vertical' }]} />
          <Slider label="Size" value={size} min={12} max={120} onChange={setSize} format={(v) => `${v} pt`} />
          <Slider label="Opacity" value={opacity} min={5} max={100} step={5} onChange={setOpacity} format={(v) => `${v}%`} />
          <SelectField label="Colour" value={color} onChange={(e) => setColor(e.target.value)}>
            {Object.entries(COLORS).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </SelectField>
        </div>
      )}
    />
  )
}

const POSITIONS: Array<{ value: NumberPosition; label: string }> = [
  { value: 'top-left', label: 'Top left' },
  { value: 'top-center', label: 'Top centre' },
  { value: 'top-right', label: 'Top right' },
  { value: 'bottom-left', label: 'Bottom left' },
  { value: 'bottom-center', label: 'Bottom centre' },
  { value: 'bottom-right', label: 'Bottom right' },
]

function PageNumbers({ tool }: ToolProps) {
  const [position, setPosition] = useState<NumberPosition>('bottom-center')
  const [format, setFormat] = useState<NumberFormat>('n')
  const [start, setStart] = useState('1')
  const [size, setSize] = useState(11)
  const [skipFirst, setSkipFirst] = useState(false)
  const startN = Number(start)
  const error = start === '' || !Number.isInteger(startN) || startN < 0 ? 'Enter a whole number, 0 or more.' : undefined

  return (
    <SinglePdfTool
      tool={tool}
      dropTitle="Choose a PDF to number"
      runLabel="Add page numbers"
      busyLabel="Numbering pages…"
      suffix="numbered"
      canRun={!error}
      request={(input) => ({ op: 'pageNumbers', input, options: { position, format, start: startN, size, margin: 28, skipFirst } })}
      preview={(pdf) => {
        const total = (error ? 1 : startN) + (skipFirst ? pdf.info.pageCount - 1 : pdf.info.pageCount) - 1
        const sample = formatPageNumber(format, error ? 1 : startN, total)
        const [v, h] = position.split('-')
        return (
          <div className="mx-auto max-w-sm">
            <div className="relative">
              <PdfThumbnail doc={pdf.doc!} page={skipFirst && pdf.info.pageCount > 1 ? 2 : 1} width={360} />
              <span
                aria-hidden
                className={cn(
                  'absolute rounded bg-accent/10 px-1 text-[11px] text-black ring-1 ring-accent',
                  v === 'top' ? 'top-2' : 'bottom-2',
                  h === 'left' ? 'left-3' : h === 'right' ? 'right-3' : 'left-1/2 -translate-x-1/2',
                )}
              >
                {sample}
              </span>
            </div>
            <p className="mt-2 text-center text-xs text-muted">First numbered page: “{sample}”</p>
          </div>
        )
      }}
      settings={() => (
        <div className="space-y-4">
          <SelectField label="Position" value={position} onChange={(e) => setPosition(e.target.value as NumberPosition)}>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </SelectField>
          <SelectField label="Format" value={format} onChange={(e) => setFormat(e.target.value as NumberFormat)}>
            <option value="n">1</option>
            <option value="page-n">Page 1</option>
            <option value="n-of-total">1 of 10</option>
            <option value="page-n-of-total">Page 1 of 10</option>
          </SelectField>
          <TextField label="Start at" inputMode="numeric" value={start} onChange={(e) => setStart(e.target.value.replace(/\D/g, '').slice(0, 5))} error={error} />
          <Slider label="Text size" value={size} min={6} max={24} onChange={setSize} format={(v) => `${v} pt`} />
          <Checkbox label="Don’t number the first page" description="For a cover page. Numbering starts on page 2." checked={skipFirst} onChange={setSkipFirst} />
        </div>
      )}
    />
  )
}
