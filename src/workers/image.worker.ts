/// <reference lib="webworker" />
import { detectEncoders, offscreenEnv, processImage, type ImageJob } from '@/lib/image/core'

type Req = { id: number; type: 'process'; job: ImageJob } | { id: number; type: 'encoders' }

self.onmessage = async (e: MessageEvent<Req>) => {
  const msg = e.data
  try {
    if (msg.type === 'encoders') {
      self.postMessage({ id: msg.id, ok: true, value: await detectEncoders(offscreenEnv) })
    } else {
      const result = await processImage(offscreenEnv, msg.job)
      self.postMessage({ id: msg.id, ok: true, value: result })
    }
  } catch (err) {
    self.postMessage({ id: msg.id, ok: false, error: err instanceof Error ? err.message : String(err) })
  }
}
