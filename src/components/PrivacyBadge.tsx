import { ShieldCheck, WifiOff } from 'lucide-react'
import type { ToolMeta } from '@/registry/types'

/** States how the tool actually handles data — derived from the registry, never hard-coded marketing. */
export function PrivacyBadge({ tool }: { tool: ToolMeta }) {
  const fileBased = !!tool.accepts
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {tool.processing === 'local' && (
        <span
          className="inline-flex h-7 items-center gap-1.5 rounded-full bg-success-soft px-2.5 font-medium text-success"
          title={fileBased ? 'Your files are processed in this browser tab and never uploaded.' : 'Everything you enter stays in this browser tab.'}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden />
          {fileBased ? 'Processed on your device — files are never uploaded' : 'Runs on your device — nothing is sent'}
        </span>
      )}
      {tool.offlineReady && (
        <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-surface-2 px-2.5 text-muted" title="After this page has loaded, the tool keeps working without an internet connection.">
          <WifiOff className="h-3.5 w-3.5" aria-hidden />
          Works offline once loaded
        </span>
      )}
    </div>
  )
}
