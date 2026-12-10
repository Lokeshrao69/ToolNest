import { useId, useState } from 'react'

/** Before/after comparison. The range input provides keyboard and screen reader control. */
export function CompareSlider({
  before,
  after,
  width,
  height,
  beforeLabel = 'Original',
  afterLabel = 'Result',
}: {
  before: string
  after: string
  width: number
  height: number
  beforeLabel?: string
  afterLabel?: string
}) {
  const [pos, setPos] = useState(50)
  const id = useId()
  return (
    <div className="checker relative mx-auto w-full max-w-full overflow-hidden rounded-xl border border-border" style={{ aspectRatio: `${width} / ${height}`, maxHeight: '60vh' }}>
      <img src={before} alt={beforeLabel} className="absolute inset-0 h-full w-full object-contain" draggable={false} />
      <img
        src={after}
        alt={afterLabel}
        className="absolute inset-0 h-full w-full object-contain"
        style={{ clipPath: `inset(0 0 0 ${pos}%)` }}
        draggable={false}
      />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.25)]" style={{ left: `calc(${pos}% - 1px)` }}>
        <span className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xs text-black shadow-pop">
          ⇆
        </span>
      </div>
      <span className="pointer-events-none absolute top-2 left-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">{beforeLabel}</span>
      <span className="pointer-events-none absolute top-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">{afterLabel}</span>
      <label htmlFor={id} className="sr-only">
        Comparison position: drag to reveal more of the {beforeLabel.toLowerCase()} or {afterLabel.toLowerCase()} image
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        value={pos}
        onChange={(e) => setPos(Number(e.target.value))}
        className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  )
}
