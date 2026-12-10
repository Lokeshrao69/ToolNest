import type { FaqItem } from '@/registry/types'

/** Expandable FAQ list. Answers are in the HTML (not loaded on demand), so crawlers and screen readers see them. */
export function FaqList({ items }: { items: FaqItem[] }) {
  return (
    <div className="divide-y divide-border rounded-xl border border-border bg-surface">
      {items.map((item, i) => (
        <details key={i} className="group px-4 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-3.5 font-medium">
            <h3 className="text-[15px]">{item.q}</h3>
            <span aria-hidden className="text-subtle transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="pb-4 leading-7 text-muted">{item.a}</p>
        </details>
      ))}
    </div>
  )
}
