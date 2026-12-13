import { getDeviceProfile } from '@/lib/device'
import { detectEncoders, domEnv, processImage, type ImageJob, type ImageResult, type OutputMime } from './core'

/**
 * Runs image jobs in a pool of Web Workers (OffscreenCanvas) sized to the device, so the
 * page stays responsive. Falls back to the main thread on browsers without OffscreenCanvas.
 */
const workerCapable =
  typeof window !== 'undefined' &&
  typeof Worker !== 'undefined' &&
  typeof OffscreenCanvas !== 'undefined' &&
  'convertToBlob' in OffscreenCanvas.prototype

interface Pending {
  resolve: (v: unknown) => void
  reject: (e: Error) => void
}

class WorkerSlot {
  worker = new Worker(new URL('../../workers/image.worker.ts', import.meta.url), { type: 'module' })
  pending = new Map<number, Pending>()
  busy = 0
  constructor() {
    this.worker.onmessage = (e: MessageEvent<{ id: number; ok: boolean; value?: unknown; error?: string }>) => {
      const p = this.pending.get(e.data.id)
      if (!p) return
      this.pending.delete(e.data.id)
      this.busy--
      if (e.data.ok) p.resolve(e.data.value)
      else p.reject(new Error(e.data.error))
    }
    this.worker.onerror = (e) => {
      // A crash (usually out of memory) can leave the worker unusable. Retire it so later images
      // get a fresh worker instead of waiting forever on this one.
      const message = e.message || 'The image worker crashed — the image may be too large for this device.'
      this.worker.terminate()
      slots = slots.filter((s) => s !== this)
      for (const p of this.pending.values()) p.reject(new Error(message))
      this.pending.clear()
      this.busy = 0
    }
  }
  terminate() {
    this.worker.terminate()
    for (const p of this.pending.values()) p.reject(new DOMException('Cancelled', 'AbortError'))
    this.pending.clear()
  }
}

let nextId = 1
let slots: WorkerSlot[] = []

function call<T>(msg: Record<string, unknown>): Promise<T> {
  const size = getDeviceProfile().concurrency
  if (slots.length < size) {
    const free = slots.find((s) => s.busy === 0)
    if (!free) slots.push(new WorkerSlot())
  }
  const slot = slots.reduce((a, b) => (b.busy < a.busy ? b : a))
  const id = nextId++
  slot.busy++
  return new Promise<T>((resolve, reject) => {
    slot.pending.set(id, { resolve: resolve as (v: unknown) => void, reject })
    slot.worker.postMessage({ id, ...msg })
  })
}

export function processImageJob(job: ImageJob): Promise<ImageResult> {
  if (workerCapable) return call<ImageResult>({ type: 'process', job })
  return processImage(domEnv, job)
}

let encoderCache: Promise<Record<OutputMime, boolean>> | undefined
export function getEncoderSupport(): Promise<Record<OutputMime, boolean>> {
  encoderCache ??= (workerCapable ? call<Record<OutputMime, boolean>>({ type: 'encoders' }) : detectEncoders(domEnv)).catch(() => detectEncoders(domEnv))
  return encoderCache
}

/** Stops all running work immediately and frees worker memory. */
export function cancelAllImageJobs(): void {
  for (const s of slots) s.terminate()
  slots = []
}

export function imageConcurrency(): number {
  return workerCapable ? getDeviceProfile().concurrency : 1
}
