import { useState } from 'react'
import { Check, Share2 } from 'lucide-react'
import { absoluteUrl } from '@/config/site'
import { cn } from '@/lib/cn'

/**
 * Shares the canonical URL of a page with the system share sheet where available (phones), and
 * otherwise copies it to the clipboard. No third-party scripts or share widgets.
 */
export function ShareButton({ path, title, className }: { path: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const url = absoluteUrl(path)

  async function share() {
    try {
      if (typeof navigator.share === 'function' && window.matchMedia('(hover: none)').matches) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // The user closed the share sheet, or clipboard access was refused: nothing to do.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-surface px-3 text-sm text-muted shadow-soft transition-colors hover:border-border-strong hover:text-fg',
        className,
      )}
    >
      {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Share2 className="h-4 w-4" aria-hidden />}
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  )
}
