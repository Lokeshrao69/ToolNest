/** Helpers shared by the PDF worker and the tool UIs. No pdf-lib import, so UIs stay light. */

export type Rotation = 0 | 90 | 180 | 270

export const normRotation = (deg: number): Rotation => ((((Math.round(deg / 90) * 90) % 360) + 360) % 360) as Rotation

export type NumberFormat = 'n' | 'page-n' | 'n-of-total' | 'page-n-of-total'

export function formatPageNumber(format: NumberFormat, n: number, total: number): string {
  if (format === 'page-n') return `Page ${n}`
  if (format === 'n-of-total') return `${n} of ${total}`
  if (format === 'page-n-of-total') return `Page ${n} of ${total}`
  return String(n)
}

/** Smallest page side allowed after cropping, in points (half an inch). */
export const MIN_CROPPED = 36

export const MM_TO_PT = 72 / 25.4
