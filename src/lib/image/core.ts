/**
 * Image processing core shared by the Web Worker and the main-thread fallback.
 * Decoding uses createImageBitmap (applies EXIF orientation), encoding uses the browser's
 * native canvas encoders. Re-encoding drops EXIF/GPS metadata by design.
 */

export type OutputMime = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'

export interface ResizeSpec {
  /** 'fit': scale to fit inside width×height keeping aspect ratio (never enlarges unless allowUpscale). 'exact': force dimensions. 'scale': percentage. */
  mode: 'fit' | 'exact' | 'scale'
  width?: number
  height?: number
  percent?: number
  allowUpscale?: boolean
}

export interface ImageJob {
  file: Blob
  mime: OutputMime
  /** 0..1, ignored for PNG. */
  quality: number
  resize?: ResizeSpec
  /** Fill colour for transparent pixels when encoding to JPEG. */
  background: string
  /** Optional upper bound for output size in bytes. */
  targetBytes?: number
}

export interface ImageResult {
  blob: Blob
  width: number
  height: number
  originalWidth: number
  originalHeight: number
  /** Quality actually used (may be lower than requested when a target size applies). */
  quality: number
  /** True when the target size could not be met even at minimum quality and size. */
  targetMissed: boolean
  /** True when dimensions were reduced to meet the target size. */
  downscaledForTarget: boolean
}

export type AnyCanvas = OffscreenCanvas | HTMLCanvasElement
type Ctx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D

export interface CanvasEnv {
  create(w: number, h: number): AnyCanvas
  toBlob(canvas: AnyCanvas, type: string, quality?: number): Promise<Blob>
}

export const MAX_PIXELS = 268_000_000 // ~16384×16384, beyond what browsers reliably allocate.

export function computeSize(w: number, h: number, spec?: ResizeSpec): { width: number; height: number } {
  if (!spec) return { width: w, height: h }
  let width: number
  let height: number
  if (spec.mode === 'scale') {
    const p = Math.max(1, spec.percent ?? 100) / 100
    width = w * p
    height = h * p
  } else if (spec.mode === 'exact') {
    width = spec.width || (spec.height ? (w * spec.height) / h : w)
    height = spec.height || (spec.width ? (h * spec.width) / w : h)
  } else {
    const maxW = spec.width || Infinity
    const maxH = spec.height || Infinity
    let ratio = Math.min(maxW / w, maxH / h)
    if (!Number.isFinite(ratio)) ratio = 1
    if (!spec.allowUpscale) ratio = Math.min(1, ratio)
    width = w * ratio
    height = h * ratio
  }
  return { width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(height)) }
}

function ctx2d(c: AnyCanvas): Ctx {
  const ctx = c.getContext('2d') as Ctx | null
  if (!ctx) throw new Error('Your browser could not create a drawing surface. It may be low on memory.')
  return ctx
}

/** High-quality downscale: halve repeatedly, then do the final resize (avoids aliasing). */
function drawScaled(env: CanvasEnv, source: ImageBitmap, width: number, height: number, background: string | null): AnyCanvas {
  let current: CanvasImageSource = source
  let cw = source.width
  let ch = source.height
  const temps: AnyCanvas[] = []
  while (cw / 2 >= width && ch / 2 >= height && cw > 2 && ch > 2) {
    const nw = Math.max(width, Math.floor(cw / 2))
    const nh = Math.max(height, Math.floor(ch / 2))
    const step = env.create(nw, nh)
    const c = ctx2d(step)
    c.imageSmoothingEnabled = true
    c.imageSmoothingQuality = 'high'
    c.drawImage(current, 0, 0, nw, nh)
    temps.push(step)
    current = step as CanvasImageSource
    cw = nw
    ch = nh
  }
  const out = env.create(width, height)
  const c = ctx2d(out)
  if (background) {
    c.fillStyle = background
    c.fillRect(0, 0, width, height)
  }
  c.imageSmoothingEnabled = true
  c.imageSmoothingQuality = 'high'
  c.drawImage(current, 0, 0, width, height)
  // Release intermediate buffers promptly.
  for (const t of temps) {
    t.width = 0
    t.height = 0
  }
  return out
}

async function encode(env: CanvasEnv, canvas: AnyCanvas, mime: OutputMime, quality: number): Promise<Blob> {
  const blob = await env.toBlob(canvas, mime, mime === 'image/png' ? undefined : quality)
  if (blob.type !== mime) {
    const name = mime.split('/')[1]!.toUpperCase()
    throw new Error(`Your browser can’t save ${name} images. Choose a different output format.`)
  }
  return blob
}

export async function processImage(env: CanvasEnv, job: ImageJob, signal?: { aborted: boolean }): Promise<ImageResult> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(job.file, { imageOrientation: 'from-image' } as ImageBitmapOptions)
  } catch {
    throw new Error('This image could not be opened. It may be damaged, or in a format your browser can’t decode (for example HEIC outside Safari).')
  }
  try {
    const ow = bitmap.width
    const oh = bitmap.height
    let { width, height } = computeSize(ow, oh, job.resize)
    if (width * height > MAX_PIXELS) throw new Error(`The output (${width}×${height}) is too large for a browser to handle. Try smaller dimensions.`)
    const bg = job.mime === 'image/jpeg' ? job.background : null

    let canvas = drawScaled(env, bitmap, width, height, bg)
    let quality = job.quality
    let blob = await encode(env, canvas, job.mime, quality)
    let targetMissed = false
    let downscaled = false

    if (job.targetBytes && blob.size > job.targetBytes) {
      const target = job.targetBytes
      const lossy = job.mime !== 'image/png'
      const check = () => {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
      }
      /** Highest quality in [lo, hi] whose result fits, or null. */
      const search = async (lo: number, hi: number) => {
        let best: { blob: Blob; q: number } | null = null
        const top = await encode(env, canvas, job.mime, hi)
        if (top.size <= target) return { blob: top, q: hi }
        for (let i = 0; i < 7 && hi - lo > 0.02; i++) {
          check()
          const mid = (lo + hi) / 2
          const b = await encode(env, canvas, job.mime, mid)
          if (b.size <= target) {
            best = { blob: b, q: mid }
            lo = mid
          } else hi = mid
        }
        if (!best) {
          const b = await encode(env, canvas, job.mime, lo)
          if (b.size <= target) best = { blob: b, q: lo }
        }
        return best
      }
      const shrink = (size: number) => {
        // JPEG/WebP size grows roughly with pixel count: scale both sides by sqrt of the ratio.
        const factor = Math.min(0.9, Math.max(0.25, Math.sqrt(target / size) * 0.92))
        width = Math.max(1, Math.round(width * factor))
        height = Math.max(1, Math.round(height * factor))
        canvas.width = 0
        canvas = drawScaled(env, bitmap, width, height, bg)
        downscaled = true
      }
      // Prefer fewer pixels over visible compression artefacts: keep quality at or above this
      // floor and reduce the dimensions instead (photos for forms look far better this way).
      const FLOOR = 0.4
      if (lossy) {
        let found = null as { blob: Blob; q: number } | null
        for (let round = 0; round < 8 && width > 16 && height > 16; round++) {
          check()
          found = await search(FLOOR, Math.max(FLOOR, quality))
          if (found) break
          shrink((await encode(env, canvas, job.mime, FLOOR)).size)
        }
        if (found) {
          blob = found.blob
          quality = found.q
        } else {
          quality = 0.1
          blob = await encode(env, canvas, job.mime, quality)
        }
      }
      // PNG (lossless) or still too big: shrink dimensions step by step.
      let attempts = 0
      while (blob.size > target && attempts < 12 && width > 16 && height > 16) {
        check()
        attempts++
        shrink(blob.size)
        blob = await encode(env, canvas, job.mime, quality)
      }
      targetMissed = blob.size > target
    }
    canvas.width = 0
    canvas.height = 0
    return { blob, width, height, originalWidth: ow, originalHeight: oh, quality, targetMissed, downscaledForTarget: downscaled }
  } finally {
    bitmap.close()
  }
}

/** Which formats this browser can encode (detected by encoding a 1×1 image). */
export async function detectEncoders(env: CanvasEnv): Promise<Record<OutputMime, boolean>> {
  const c = env.create(1, 1)
  ctx2d(c).fillRect(0, 0, 1, 1)
  const out = { 'image/jpeg': true, 'image/png': true, 'image/webp': false, 'image/avif': false } as Record<OutputMime, boolean>
  for (const mime of ['image/webp', 'image/avif'] as const) {
    try {
      const b = await env.toBlob(c, mime, 0.8)
      out[mime] = b.type === mime
    } catch {
      out[mime] = false
    }
  }
  return out
}

export const offscreenEnv: CanvasEnv = {
  create: (w, h) => new OffscreenCanvas(w, h),
  toBlob: (c, type, quality) => (c as OffscreenCanvas).convertToBlob({ type, quality }),
}

export const domEnv: CanvasEnv = {
  create: (w, h) => {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    return c
  },
  toBlob: (c, type, quality) =>
    new Promise((resolve, reject) =>
      (c as HTMLCanvasElement).toBlob((b) => (b ? resolve(b) : reject(new Error('Encoding failed — the image may be too large for this device.'))), type, quality),
    ),
}
