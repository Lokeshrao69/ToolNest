import { lazy, type ComponentType, type LazyExoticComponent } from 'react'
import type { ComponentKey } from '@/registry/types'
import type { ToolProps } from './types'

type Loader = () => Promise<{ default: ComponentType<ToolProps> }>

/**
 * Each tool's UI is code-split so the homepage and other tools never download it.
 * Heavy engines (pdf.js, pdf-lib, fflate …) are imported dynamically inside the tools.
 */
const loaders: Record<ComponentKey, Loader> = {
  'pdf-merge': () => import('./pdf/PdfMerge'),
  'pdf-split': () => import('./pdf/PdfSplit'),
  'pdf-compress': () => import('./pdf/PdfCompress'),
  'pdf-to-image': () => import('./pdf/PdfToImage'),
  'image-to-pdf': () => import('./pdf/ImageToPdf'),
  'image-process': () => import('./image/ImageProcessor'),
  'qr-code': () => import('./generator/QrCode'),
  'json-formatter': () => import('./developer/JsonFormatter'),
  'zip-creator': () => import('./file/ZipCreator'),
  'word-counter': () => import('./text/WordCounter'),
  'pdf-pages': () => import('./pdf/PdfPages'),
  'pdf-stamp': () => import('./pdf/PdfStamp'),
  'pdf-crop': () => import('./pdf/PdfCrop'),
  'pdf-security': () => import('./pdf/PdfSecurity'),
}

const lazies = new Map<ComponentKey, LazyExoticComponent<ComponentType<ToolProps>>>()
const resolved = new Map<ComponentKey, ComponentType<ToolProps>>()

/**
 * Loads a tool's code ahead of rendering. Used before prerendering and before hydration so the
 * page renders without suspending (no fallback flash, no inline streaming scripts).
 */
export async function preloadTool(key: ComponentKey): Promise<void> {
  if (resolved.has(key)) return
  const mod = await loaders[key]()
  resolved.set(key, mod.default)
}

export function getToolComponent(key: ComponentKey): ComponentType<ToolProps> {
  const ready = resolved.get(key)
  if (ready) return ready
  let l = lazies.get(key)
  if (!l) {
    l = lazy(async () => {
      const mod = await loaders[key]()
      resolved.set(key, mod.default)
      return mod
    })
    lazies.set(key, l)
  }
  return l
}
