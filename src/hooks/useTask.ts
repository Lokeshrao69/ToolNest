import { useCallback, useEffect, useRef, useState } from 'react'
import { currentToolId, trackEvent } from '@/lib/analytics'

export interface TaskState {
  running: boolean
  progress: number
  label: string
  error: string | null
}

/**
 * Runs one cancellable async job at a time with real progress reporting.
 * Cancellation aborts the signal; workers listening to it are terminated.
 */
export function useTask() {
  const [state, setState] = useState<TaskState>({ running: false, progress: 0, label: '', error: null })
  const controller = useRef<AbortController | null>(null)

  const run = useCallback(async <T,>(label: string, fn: (ctx: { signal: AbortSignal; progress: (p: number, label?: string) => void }) => Promise<T>): Promise<T | undefined> => {
    controller.current?.abort()
    const ac = new AbortController()
    controller.current = ac
    setState({ running: true, progress: 0, label, error: null })
    try {
      const result = await fn({
        signal: ac.signal,
        progress: (p, l) => {
          if (!ac.signal.aborted) setState((s) => ({ ...s, progress: p, label: l ?? s.label }))
        },
      })
      if (ac.signal.aborted) return undefined
      setState({ running: false, progress: 1, label, error: null })
      return result
    } catch (err) {
      if (ac.signal.aborted || (err as Error)?.name === 'AbortError') {
        setState({ running: false, progress: 0, label: '', error: null })
        return undefined
      }
      setState({ running: false, progress: 0, label: '', error: err instanceof Error ? err.message : 'Something went wrong.' })
      const tool = currentToolId()
      if (tool) trackEvent({ name: 'tool_error', tool })
      return undefined
    } finally {
      if (controller.current === ac) controller.current = null
    }
  }, [])

  const cancel = useCallback(() => controller.current?.abort(), [])
  const clearError = useCallback(() => setState((s) => ({ ...s, error: null })), [])

  useEffect(() => () => controller.current?.abort(), [])

  return { ...state, run, cancel, clearError }
}
