import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Download, RotateCcw, Trash2, TriangleAlert } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import type { OutputMime, ResizeSpec } from '@/lib/image/core'
import { cancelAllImageJobs, getEncoderSupport, imageConcurrency, processImageJob } from '@/lib/image/client'
import { mapLimit } from '@/lib/queue'
import { takeHandoff } from '@/lib/handoff'
import { baseName, downloadBlob, uniqueName } from '@/lib/download'
import { formatBytes, formatPercent, savedRatio } from '@/lib/format'
import { getDeviceProfile } from '@/lib/device'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { CompareSlider } from '@/components/tool/CompareSlider'
import { ContinueWith } from '@/components/tool/ContinueWith'
import { Button } from '@/components/ui/Button'
import { Checkbox, Label, Segmented, Slider, inputClass } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Progress, Spinner } from '@/components/ui/Progress'
import { cn } from '@/lib/cn'

type Mode = 'compress' | 'resize' | 'convert'
type FormatChoice = 'auto' | OutputMime

interface Item {
  id: number
  file: File
  originalUrl: string
  status: 'queued' | 'processing' | 'done' | 'error'
  /** Settings the current output/error was produced with. */
  key?: string
  error?: string
  out?: {
    blob: Blob
    url: string
    width: number
    height: number
    originalWidth: number
    originalHeight: number
    quality: number
    keptOriginal: boolean
    targetMissed: boolean
    downscaledForTarget: boolean
  }
}

interface Settings {
  format: FormatChoice
  quality: number
  background: string
  resizeUnit: 'none' | 'px' | 'percent'
  width: string
  height: string
  percent: number
  lockAspect: boolean
  allowUpscale: boolean
  targetKb: string
}

const EXT: Record<OutputMime, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }
const LABEL: Record<OutputMime, string> = { 'image/jpeg': 'JPG', 'image/png': 'PNG', 'image/webp': 'WebP', 'image/avif': 'AVIF' }
const MAX_SIZE = 256 * 1024 * 1024

function defaults(mode: Mode, to?: string, preset: ToolProps['preset'] = {}): Settings {
  return {
    format: (to as OutputMime | undefined) ?? (typeof preset.format === 'string' ? (preset.format as OutputMime) : mode === 'convert' ? 'image/jpeg' : 'auto'),
    quality: mode === 'compress' ? 0.8 : 0.9,
    background: '#ffffff',
    resizeUnit: mode === 'resize' ? 'percent' : 'none',
    width: '',
    height: '',
    percent: 50,
    lockAspect: true,
    allowUpscale: false,
    targetKb: typeof preset.targetKb === 'number' ? String(preset.targetKb) : '',
  }
}

function resolveFormat(choice: FormatChoice, input: File, mode: Mode, supported: Record<OutputMime, boolean>): OutputMime {
  if (choice !== 'auto') return choice
  const t = input.type as OutputMime
  if (t === 'image/png' && mode === 'compress') return supported['image/webp'] ? 'image/webp' : 'image/png'
  if (t in EXT && supported[t]) return t
  // GIF, BMP, HEIC … → a format the browser can write.
  return 'image/jpeg'
}

let nextId = 1

export default function ImageProcessor({ tool, preset }: ToolProps) {
  const mode = (preset.mode as Mode) ?? 'compress'
  const lockedFormat = typeof preset.to === 'string' ? (preset.to as OutputMime) : undefined
  const [items, setItems] = useState<Item[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [settings, setSettings] = useState<Settings>(() => defaults(mode, lockedFormat, preset))
  const [supported, setSupported] = useState<Record<OutputMime, boolean> | null>(null)
  const [zipping, setZipping] = useState(false)
  const itemsRef = useRef(items)
  itemsRef.current = items
  const device = useMemo(() => getDeviceProfile(), [])

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => setSettings((s) => ({ ...s, [key]: value }))

  useEffect(() => {
    let alive = true
    void getEncoderSupport().then((s) => alive && setSupported(s))
    return () => {
      alive = false
    }
  }, [])

  const addFiles = useCallback((files: File[]) => {
    const added = files.map<Item>((file) => ({ id: nextId++, file, originalUrl: URL.createObjectURL(file), status: 'queued' }))
    setItems((prev) => [...prev, ...added])
    setSelected((s) => s ?? added[0]?.id ?? null)
  }, [])

  // Files sent from another tool (tool chaining or homepage suggestions).
  useEffect(() => {
    const files = takeHandoff(tool.id)
    if (files) addFiles(files)
  }, [tool.id, addFiles])

  // Free every object URL and stop workers when leaving the tool.
  useEffect(
    () => () => {
      cancelAllImageJobs()
      for (const it of itemsRef.current) {
        URL.revokeObjectURL(it.originalUrl)
        if (it.out) URL.revokeObjectURL(it.out.url)
      }
    },
    [],
  )

  // 1 KB = 1000 bytes here: the result then also meets limits that count 1024 bytes per KB.
  const targetBytes = settings.targetKb && Number(settings.targetKb) > 0 ? Number(settings.targetKb) * 1000 : undefined
  const resize: ResizeSpec | undefined = useMemo(() => {
    if (settings.resizeUnit === 'percent') return { mode: 'scale', percent: settings.percent }
    if (settings.resizeUnit === 'px') {
      const w = Number(settings.width) || undefined
      const h = Number(settings.height) || undefined
      if (!w && !h) return undefined
      return { mode: settings.lockAspect ? 'fit' : 'exact', width: w, height: h, allowUpscale: settings.allowUpscale }
    }
    return undefined
  }, [settings.resizeUnit, settings.percent, settings.width, settings.height, settings.lockAspect, settings.allowUpscale])

  // Each item remembers the settings its output was made with; anything out of date is reprocessed.
  const settingsKey = JSON.stringify([settings.format, settings.quality, settings.background, resize, targetBytes])
  const run = useRef({ key: settingsKey, gen: 0 })
  const inflight = useRef(new Set<number>())
  const staleIds = items.filter((i) => i.key !== settingsKey).map((i) => i.id).join(',')

  useEffect(() => {
    if (!supported) return
    if (run.current.key !== settingsKey) {
      run.current = { key: settingsKey, gen: run.current.gen + 1 }
      inflight.current.clear()
    }
    const gen = run.current.gen
    const isStale = () => gen !== run.current.gen
    // Debounced so dragging a slider doesn't start dozens of encodes.
    const timer = setTimeout(() => {
      const queue = itemsRef.current.filter((i) => i.key !== settingsKey && !inflight.current.has(i.id))
      for (const i of queue) inflight.current.add(i.id)
      void mapLimit(
        queue,
        imageConcurrency(),
        async (item) => {
          if (isStale()) return
          setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, status: 'processing' } : p)))
          const mime = resolveFormat(settings.format, item.file, mode, supported)
          try {
            const r = await processImageJob({ file: item.file, mime, quality: settings.quality, resize, background: settings.background, targetBytes })
            // Also stop if the image was removed while it was processing (its preview URL would never be freed).
            if (isStale() || !itemsRef.current.some((p) => p.id === item.id)) return
            // Don't hand back a bigger file in the same format: keep the original instead.
            const keep = mode === 'compress' && !resize && r.blob.size >= item.file.size && item.file.type === mime
            const blob = keep ? item.file : r.blob
            const url = URL.createObjectURL(blob)
            setItems((prev) =>
              prev.map((p) => {
                if (p.id !== item.id) return p
                if (p.out) URL.revokeObjectURL(p.out.url)
                return {
                  ...p,
                  key: settingsKey,
                  status: 'done',
                  error: undefined,
                  out: { ...r, blob, url, width: keep ? r.originalWidth : r.width, height: keep ? r.originalHeight : r.height, keptOriginal: keep },
                }
              }),
            )
          } catch (err) {
            if (isStale()) return
            const message = err instanceof Error ? err.message : 'Processing failed.'
            setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, key: settingsKey, status: 'error', error: message } : p)))
          } finally {
            inflight.current.delete(item.id)
          }
        },
        isStale,
      )
    }, 250)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- settingsKey captures every setting used here
  }, [supported, settingsKey, staleIds])

  function remove(id: number) {
    setItems((prev) => {
      const it = prev.find((p) => p.id === id)
      if (it) {
        URL.revokeObjectURL(it.originalUrl)
        if (it.out) URL.revokeObjectURL(it.out.url)
      }
      return prev.filter((p) => p.id !== id)
    })
    setSelected((s) => (s === id ? (items.find((i) => i.id !== id)?.id ?? null) : s))
  }

  function clearAll() {
    run.current = { ...run.current, gen: run.current.gen + 1 }
    inflight.current.clear()
    cancelAllImageJobs()
    for (const it of items) {
      URL.revokeObjectURL(it.originalUrl)
      if (it.out) URL.revokeObjectURL(it.out.url)
    }
    setItems([])
    setSelected(null)
  }

  function outputName(it: Item, taken?: Set<string>) {
    const mime = (it.out?.blob.type as OutputMime) || 'image/jpeg'
    const suffix = mode === 'compress' ? '-compressed' : mode === 'resize' ? '-resized' : ''
    const name = `${baseName(it.file.name)}${suffix}.${EXT[mime] ?? 'img'}`
    return taken ? uniqueName(name, taken) : name
  }

  const done = items.filter((i) => i.status === 'done' && i.out && i.key === settingsKey)
  const working = items.some((i) => i.key !== settingsKey)
  const totalIn = done.reduce((s, i) => s + i.file.size, 0)
  const totalOut = done.reduce((s, i) => s + (i.out?.blob.size ?? 0), 0)
  const current = items.find((i) => i.id === selected) ?? items[0]
  const hasPng = items.some((i) => i.file.type === 'image/png')
  const resultFiles = useMemo(
    () => done.map((i) => new File([i.out!.blob], outputName(i), { type: i.out!.blob.type })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [done.map((d) => d.out?.url).join()],
  )

  async function downloadZip() {
    setZipping(true)
    try {
      const { createZip } = await import('@/lib/zip')
      const taken = new Set<string>()
      const zip = await createZip(done.map((i) => ({ path: outputName(i, taken), data: i.out!.blob })), 0)
      downloadBlob(zip, `${mode === 'compress' ? 'compressed' : mode === 'resize' ? 'resized' : 'converted'}-images.zip`)
    } finally {
      setZipping(false)
    }
  }

  if (items.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone
          accept={['image/*', '.heic', '.heif', '.avif']}
          multiple
          signature="image"
          maxSize={MAX_SIZE}
          allowPaste
          onFiles={addFiles}
          title={mode === 'convert' ? 'Choose images to convert' : mode === 'resize' ? 'Choose images to resize' : 'Choose images to compress'}
          hint="JPG, PNG, WebP, GIF, BMP, AVIF — one or many. Images stay on your device."
        />
        {device.lowMemory && (
          <Notice tone="warning" className="mt-4" title="Your device reports limited memory">
            Very large images may fail. UsePDFTools processes one image at a time on this device.
          </Notice>
        )}
      </div>
    )
  }

  const formatOptions: Array<{ value: FormatChoice; label: string; disabled?: boolean; title?: string }> = [
    ...(lockedFormat ? [] : [{ value: 'auto' as const, label: mode === 'compress' ? 'Auto' : 'Same' }]),
    ...(['image/jpeg', 'image/webp', 'image/png', 'image/avif'] as OutputMime[]).map((m) => ({
      value: m,
      label: LABEL[m],
      disabled: supported ? !supported[m] : false,
      title: supported && !supported[m] ? `Your browser can’t save ${LABEL[m]}` : undefined,
    })),
  ]
  const effectiveFormats = new Set(items.map((i) => (supported ? resolveFormat(settings.format, i.file, mode, supported) : null)))
  const lossy = [...effectiveFormats].some((f) => f && f !== 'image/png')
  const jpegOut = effectiveFormats.has('image/jpeg')

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-5 border-border p-4 sm:p-6 lg:border-r">
        {current && (
          <div>
            {current.status === 'done' && current.out ? (
              <CompareSlider
                before={current.originalUrl}
                after={current.out.url}
                width={current.out.width}
                height={current.out.height}
                afterLabel={mode === 'compress' ? 'Compressed' : mode === 'resize' ? 'Resized' : LABEL[current.out.blob.type as OutputMime] ?? 'Result'}
              />
            ) : current.status === 'error' ? (
              <Notice tone="danger" title={`Couldn’t process ${current.file.name}`} role="alert">
                {current.error}
              </Notice>
            ) : (
              <div className="checker flex aspect-video items-center justify-center rounded-xl border border-border">
                <span className="flex items-center gap-2 rounded-lg bg-surface/90 px-3 py-2 text-sm text-muted" role="status">
                  <Spinner /> Processing…
                </span>
              </div>
            )}
          </div>
        )}

        <FileDropzone
          compact
          accept={['image/*', '.heic', '.heif', '.avif']}
          multiple
          signature="image"
          maxSize={MAX_SIZE}
          allowPaste
          onFiles={addFiles}
          title="Add more images"
          hint="Drop, choose or paste"
        />

        <ul className="divide-y divide-border rounded-xl border border-border" aria-label="Images">
          {items.map((it) => {
            const ratio = it.out ? savedRatio(it.file.size, it.out.blob.size) : 0
            return (
              <li key={it.id} className={cn('flex items-center gap-3 p-2.5 pr-3', it.id === current?.id && 'bg-surface-2')}>
                <button
                  type="button"
                  onClick={() => setSelected(it.id)}
                  className="checker h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border"
                  aria-label={`Preview ${it.file.name}`}
                  aria-pressed={it.id === current?.id}
                >
                  <img src={it.out?.url ?? it.originalUrl} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium" title={it.file.name}>
                    {it.file.name}
                  </p>
                  <p className="text-xs text-muted tabular-nums">
                    {it.status === 'done' && it.out ? (
                      <>
                        {formatBytes(it.file.size)} → <span className="text-fg">{formatBytes(it.out.blob.size)}</span>
                        {it.out.keptOriginal ? (
                          <span className="ml-1.5 text-muted">· already optimal, original kept</span>
                        ) : ratio > 0 ? (
                          <span className="ml-1.5 font-medium text-success">−{formatPercent(ratio)}</span>
                        ) : (
                          <span className="ml-1.5 font-medium text-warning">+{formatPercent(-ratio)}</span>
                        )}
                        <span className="ml-1.5 hidden sm:inline">
                          · {it.out.width}×{it.out.height}
                        </span>
                      </>
                    ) : it.status === 'error' ? (
                      <span className="text-danger">{it.error}</span>
                    ) : (
                      <>
                        {formatBytes(it.file.size)} · {it.status === 'processing' ? 'processing…' : 'waiting…'}
                      </>
                    )}
                  </p>
                  {it.out?.targetMissed && (
                    <p className="text-xs text-warning">Couldn’t reach the target size; this is the smallest result.</p>
                  )}
                  {it.out?.downscaledForTarget && !it.out.targetMissed && (
                    <p className="text-xs text-muted">Scaled down to {it.out.width}×{it.out.height} to meet the target size.</p>
                  )}
                </div>
                {it.status === 'done' && it.out ? (
                  <Button size="sm" variant="secondary" onClick={() => downloadBlob(it.out!.blob, outputName(it))} aria-label={`Download ${outputName(it)}`}>
                    <Download className="h-4 w-4" aria-hidden />
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                ) : it.status !== 'error' ? (
                  <Spinner className="mx-2 text-muted" />
                ) : null}
                <button
                  type="button"
                  onClick={() => remove(it.id)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger"
                  aria-label={`Remove ${it.file.name}`}
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Settings">
        <Segmented<FormatChoice>
          label="Output format"
          value={settings.format}
          options={formatOptions}
          onChange={(v) => set('format', v)}
        />
        {settings.format === 'auto' && (
          <p className="-mt-3 text-xs text-muted">
            {mode === 'compress' ? 'Keeps JPG and WebP as they are; PNG becomes WebP (transparency is kept).' : 'Keeps each image’s format where possible.'}
          </p>
        )}

        {lossy && (
          <Slider
            label="Quality"
            min={0.1}
            max={1}
            step={0.01}
            value={settings.quality}
            onChange={(v) => set('quality', v)}
            format={(v) => `${Math.round(v * 100)}%`}
          />
        )}
        {mode === 'compress' && hasPng && settings.format === 'image/png' && (
          <Notice tone="info">PNG is lossless, so re-saving as PNG rarely shrinks it. WebP or JPG will be much smaller.</Notice>
        )}

        {jpegOut && (
          <div>
            <Label htmlFor="bg">Background for transparent areas</Label>
            <div className="flex items-center gap-2">
              <input
                id="bg"
                type="color"
                value={settings.background}
                onChange={(e) => set('background', e.target.value)}
                className="h-10 w-12 cursor-pointer rounded-lg border border-border-strong bg-surface p-1"
              />
              <span className="font-mono text-sm text-muted">{settings.background}</span>
            </div>
          </div>
        )}

        <fieldset className="space-y-3">
          <Segmented
            label="Resize"
            value={settings.resizeUnit}
            onChange={(v) => set('resizeUnit', v)}
            options={[
              { value: 'none', label: 'Original' },
              { value: 'percent', label: 'Percent' },
              { value: 'px', label: 'Pixels' },
            ]}
          />
          {settings.resizeUnit === 'percent' && (
            <Slider label="Scale" min={5} max={200} step={5} value={settings.percent} onChange={(v) => set('percent', v)} format={(v) => `${v}%`} />
          )}
          {settings.resizeUnit === 'px' && (
            <>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="w">Width</Label>
                  <input id="w" inputMode="numeric" className={inputClass} placeholder="auto" value={settings.width} onChange={(e) => set('width', e.target.value.replace(/\D/g, '').slice(0, 5))} />
                </div>
                <div>
                  <Label htmlFor="h">Height</Label>
                  <input id="h" inputMode="numeric" className={inputClass} placeholder="auto" value={settings.height} onChange={(e) => set('height', e.target.value.replace(/\D/g, '').slice(0, 5))} />
                </div>
              </div>
              <Checkbox
                label="Lock aspect ratio"
                description={settings.lockAspect ? 'Fits inside the box without stretching.' : 'Forces exact dimensions (may stretch).'}
                checked={settings.lockAspect}
                onChange={(v) => set('lockAspect', v)}
              />
              {settings.lockAspect && <Checkbox label="Allow enlarging" checked={settings.allowUpscale} onChange={(v) => set('allowUpscale', v)} />}
            </>
          )}
        </fieldset>

        {mode === 'compress' && lossy && (
          <div>
            <Label htmlFor="target" hint="optional">
              Maximum file size (KB)
            </Label>
            <input
              id="target"
              inputMode="numeric"
              className={inputClass}
              placeholder="e.g. 200"
              value={settings.targetKb}
              onChange={(e) => set('targetKb', e.target.value.replace(/\D/g, '').slice(0, 7))}
            />
          </div>
        )}

        <Button variant="ghost" size="sm" onClick={() => setSettings(defaults(mode, lockedFormat, preset))} className="-ml-2">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Reset settings
        </Button>

        <div className="space-y-3 border-t border-border pt-5">
          {working ? (
            <Progress value={done.length / items.length} label={`Processing ${done.length} of ${items.length}`} />
          ) : (
            done.length > 0 && (
              <p className="text-sm" role="status">
                <span className="font-medium">{done.length === 1 ? '1 image' : `${done.length} images`}:</span>{' '}
                <span className="text-muted tabular-nums">
                  {formatBytes(totalIn)} → {formatBytes(totalOut)}
                </span>{' '}
                {totalOut < totalIn ? (
                  <span className="font-medium text-success">saved {formatPercent(savedRatio(totalIn, totalOut))}</span>
                ) : totalOut > totalIn ? (
                  <span className="text-warning">
                    <TriangleAlert className="inline h-3.5 w-3.5" aria-hidden /> larger than before
                  </span>
                ) : null}
              </p>
            )
          )}
          {done.length > 1 && (
            <Button variant="primary" className="w-full" disabled={working || zipping} onClick={() => void downloadZip()}>
              {zipping ? <Spinner /> : <Download className="h-4 w-4" aria-hidden />} Download all as ZIP
            </Button>
          )}
          {done.length === 1 && (
            <Button variant="primary" className="w-full" disabled={working} onClick={() => downloadBlob(done[0]!.out!.blob, outputName(done[0]!))}>
              <Download className="h-4 w-4" aria-hidden /> Download
            </Button>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            {resultFiles.length > 0 && !working && <ContinueWith files={resultFiles} fromToolId={tool.id} />}
            <Button variant="ghost" size="sm" onClick={clearAll} className="text-muted">
              Clear all
            </Button>
          </div>
        </div>
      </aside>
    </div>
  )
}
