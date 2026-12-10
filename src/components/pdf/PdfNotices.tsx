import type { PdfInfo } from '@/lib/pdf/ops'
import { Notice } from '@/components/ui/Notice'

/** Warns about PDF features an operation can't preserve — never silently drop them. */
export function PdfNotices({ infos, operation }: { infos: Array<PdfInfo | undefined>; operation: 'merge' | 'split' | 'compress' | 'raster' | 'edit' | 'protect' }) {
  const list = infos.filter((i): i is PdfInfo => !!i)
  const signed = list.some((i) => i.hasSignatures)
  const forms = list.some((i) => i.hasForm)
  const outline = list.some((i) => i.hasOutline)
  const encrypted = list.some((i) => i.encrypted)
  if (!signed && !forms && !outline && !encrypted && operation !== 'raster') return null
  return (
    <div className="space-y-2">
      {signed && (
        <Notice tone="warning" title="Digital signature detected">
          Any change to a signed PDF invalidates its signature. Keep the original if the signature matters.
        </Notice>
      )}
      {forms && (operation === 'merge' || operation === 'split' || operation === 'raster') && (
        <Notice tone="warning" title="Fillable form detected">
          {operation === 'raster'
            ? 'Strong compression turns pages into images, so form fields will no longer be fillable.'
            : 'Form fields are copied as they look, but they may no longer be fillable in the new file.'}
        </Notice>
      )}
      {outline && (operation === 'merge' || operation === 'split' || operation === 'raster') && (
        <Notice tone="info" title="Bookmarks won’t be carried over">
          This PDF has a bookmark outline, which isn’t included in the new file. Page content is unaffected.
        </Notice>
      )}
      {encrypted && operation !== 'protect' && <Notice tone="info">The output file will not be password-protected.</Notice>}
      {operation === 'raster' && (
        <Notice tone="warning" title="Strong compression is lossy">
          Each page becomes a JPEG image: text will no longer be selectable or searchable, and links and form fields are removed.
        </Notice>
      )}
    </div>
  )
}
