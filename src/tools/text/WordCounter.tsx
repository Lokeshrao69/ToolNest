import { useDeferredValue, useMemo, useState } from 'react'
import type { ToolProps } from '@/tools/types'
import { computeStats, formatDuration, topKeywords } from '@/lib/text/stats'
import { formatBytes, formatPercent } from '@/lib/format'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

const LIMITS = [
  { label: 'X / Twitter post', max: 280 },
  { label: 'SMS (single, GSM-7)', max: 160 },
  { label: 'Meta description', max: 160 },
  { label: 'Page title (SEO)', max: 60 },
  { label: 'Instagram caption', max: 2200 },
  { label: 'LinkedIn post', max: 3000 },
]

export default function WordCounter({ preset }: ToolProps) {
  const focus = preset.focus === 'characters' ? 'characters' : 'words'
  const [text, setText] = useState('')
  // Keeps typing smooth on very long documents.
  const deferred = useDeferredValue(text)
  const stats = useMemo(() => computeStats(deferred), [deferred])
  const keywords = useMemo(() => (focus === 'words' ? topKeywords(deferred) : []), [deferred, focus])

  const primary =
    focus === 'words'
      ? [
          { label: 'Words', value: stats.words },
          { label: 'Characters', value: stats.characters },
          { label: 'Sentences', value: stats.sentences },
          { label: 'Paragraphs', value: stats.paragraphs },
        ]
      : [
          { label: 'Characters', value: stats.characters },
          { label: 'Without spaces', value: stats.charactersNoSpaces },
          { label: 'Words', value: stats.words },
          { label: 'Lines', value: stats.lines },
        ]

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-live="polite">
          {primary.map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-bg px-4 py-3">
              <dt className="text-xs text-muted">{s.label}</dt>
              <dd className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums">{s.value.toLocaleString('en-US')}</dd>
            </div>
          ))}
        </dl>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="wc-text" className="text-sm font-medium">
              Your text
            </label>
            {text && (
              <Button size="sm" variant="ghost" onClick={() => setText('')}>
                Clear
              </Button>
            )}
          </div>
          <textarea
            id="wc-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start typing or paste your text…"
            className="block h-80 w-full resize-y rounded-xl border border-border-strong bg-bg p-4 text-[15px] leading-7 focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:h-[26rem]"
          />
        </div>
      </div>
      <aside className="space-y-6 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Details">
        <section>
          <h3 className="text-sm font-medium">Details</h3>
          <dl className="mt-2 divide-y divide-border text-sm">
            {[
              ['Characters (no spaces)', stats.charactersNoSpaces.toLocaleString('en-US')],
              ['UTF-16 length', stats.utf16Length.toLocaleString('en-US')],
              ['Size (UTF-8)', formatBytes(stats.bytes)],
              ['Lines', stats.lines.toLocaleString('en-US')],
              ['Reading time', `≈ ${formatDuration(stats.readingMinutes)}`],
              ['Speaking time', `≈ ${formatDuration(stats.speakingMinutes)}`],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 py-1.5">
                <dt className="text-muted">{k}</dt>
                <dd className="font-medium tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-subtle">Times are estimates at 238 wpm reading and 150 wpm speaking.</p>
        </section>

        {focus === 'characters' && (
          <section>
            <h3 className="text-sm font-medium">Common limits</h3>
            <ul className="mt-2 space-y-2.5">
              {LIMITS.map((l) => {
                const used = stats.characters
                const over = used > l.max
                return (
                  <li key={l.label}>
                    <div className="flex justify-between text-xs">
                      <span className="text-muted">{l.label}</span>
                      <span className={cn('tabular-nums', over ? 'font-medium text-danger' : 'text-muted')}>
                        {used.toLocaleString('en-US')} / {l.max.toLocaleString('en-US')}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-2" role="meter" aria-label={l.label} aria-valuemin={0} aria-valuemax={l.max} aria-valuenow={Math.min(used, l.max)}>
                      <div className={cn('h-full rounded-full', over ? 'bg-danger' : 'bg-ink')} style={{ width: `${Math.min(100, (used / l.max) * 100)}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
            <p className="mt-2 text-xs text-subtle">Platforms count some characters (emoji, URLs) differently, so check before posting.</p>
          </section>
        )}

        {focus === 'words' && (
          <section>
            <h3 className="text-sm font-medium">Most used words</h3>
            {keywords.length ? (
              <ol className="mt-2 space-y-1 text-sm">
                {keywords.map((k) => (
                  <li key={k.word} className="flex justify-between gap-3">
                    <span className="truncate">{k.word}</span>
                    <span className="text-muted tabular-nums">
                      {k.count} · {formatPercent(k.share)}
                    </span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-2 text-sm text-muted">Words used more than once appear here (common words like “the” are skipped).</p>
            )}
          </section>
        )}
      </aside>
    </div>
  )
}
