/** Device-aware processing limits derived from what the browser reports. */
export interface DeviceProfile {
  cores: number
  /** Approximate RAM in GB (Chromium only); undefined when the browser doesn't say. */
  memoryGb: number | undefined
  lowMemory: boolean
  /** Number of files to process in parallel for CPU-heavy work. */
  concurrency: number
}

export function getDeviceProfile(): DeviceProfile {
  const nav = typeof navigator === 'undefined' ? undefined : navigator
  const cores = Math.max(1, nav?.hardwareConcurrency ?? 2)
  const memoryGb = (nav as (Navigator & { deviceMemory?: number }) | undefined)?.deviceMemory
  const lowMemory = memoryGb !== undefined && memoryGb <= 2
  let concurrency = Math.min(4, Math.max(1, cores - 1))
  if (lowMemory) concurrency = 1
  else if (memoryGb !== undefined && memoryGb <= 4) concurrency = Math.min(concurrency, 2)
  return { cores, memoryGb, lowMemory, concurrency }
}
