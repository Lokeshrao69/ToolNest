export type CategoryId =
  | 'pdf'
  | 'image'
  | 'video'
  | 'audio'
  | 'file'
  | 'text'
  | 'developer'
  | 'calculators'
  | 'generators'
  | 'security'

/**
 * How a tool handles user data. Only `local` tools may claim that files never leave the device.
 * - local: everything happens in this browser tab; no network requests involve user data.
 */
export type ProcessingMode = 'local'

export type IconName =
  | 'file-text' | 'files' | 'scissors' | 'minimize' | 'image' | 'images' | 'file-image'
  | 'scaling' | 'repeat' | 'qr-code' | 'wifi' | 'braces' | 'check-check' | 'fold-horizontal'
  | 'archive' | 'type' | 'letter-text' | 'film' | 'music' | 'folder' | 'code' | 'calculator'
  | 'sparkles' | 'shield' | 'case-sensitive' | 'binary' | 'key-round' | 'fingerprint' | 'clock'
  | 'link' | 'hash' | 'percent' | 'dices' | 'list-ordered' | 'rotate-cw' | 'layout-grid' | 'stamp' | 'crop'
  | 'lock' | 'lock-open'

export type PresetValue = string | number | boolean
export type ToolPreset = Record<string, PresetValue>

export interface FaqItem {
  q: string
  a: string
}

export interface ToolMeta {
  /** Globally unique, stable id. */
  id: string
  category: CategoryId
  /** URL segment under the category, e.g. `merge` → /pdf/merge. */
  slug: string
  name: string
  /** One sentence used on cards and in search results. */
  description: string
  /** Short explanation shown under the title on the tool page. */
  intro: string
  icon: IconName
  /** Extra words people type when they look for this tool. */
  keywords: string[]
  /** Key into the lazy component map. Variants share a component and differ by preset. */
  component: ComponentKey
  preset?: ToolPreset
  processing: ProcessingMode
  /** Human readable input/output formats. */
  formats?: { input?: string[]; output?: string[] }
  /** MIME types / extensions accepted, used for smart suggestions and chaining. */
  accepts?: string[]
  /** Engine downloaded on first use, shown in the privacy indicator. */
  engine?: string
  /** True when the tool works offline once the page has been loaded. */
  offlineReady: boolean
  popular?: boolean
  related: string[]
  /** Concrete situations where the tool helps; shown on the tool page. */
  useCases: string[]
  /** ISO date the tool was published. Drives “Recently added” and the sitemap’s lastmod. */
  added: string
  /** ISO date of the last meaningful change to the tool or its page content (defaults to `added`). */
  updated?: string
  /** A preset page of another tool (e.g. “Compress PDF to 100 KB”); listed under that tool, not as its own tile. */
  variantOf?: string
  /** Set to false to keep a tool reachable but out of search engines and the sitemap. */
  indexable?: boolean
  seo: { title: string; description: string }
  howTo: string[]
  faq: FaqItem[]
}

export type ComponentKey =
  | 'pdf-merge'
  | 'pdf-split'
  | 'pdf-compress'
  | 'pdf-to-image'
  | 'image-to-pdf'
  | 'image-process'
  | 'qr-code'
  | 'json-formatter'
  | 'zip-creator'
  | 'word-counter'
  | 'pdf-pages'
  | 'pdf-stamp'
  | 'pdf-crop'
  | 'pdf-security'

export interface Category {
  id: CategoryId
  name: string
  /** Short label for navigation. */
  short: string
  description: string
  icon: IconName
  /** Paragraphs introducing the category page. Required for categories that have tools. */
  intro?: string[]
  seo: { title: string; description: string }
}
