import type { Category, CategoryId } from './types'

export const categories: Category[] = [
  {
    id: 'pdf',
    name: 'PDF tools',
    short: 'PDF',
    description: 'Merge, split, compress and convert PDF files right in your browser.',
    icon: 'file-text',
    seo: {
      title: 'Free PDF tools — merge, split, compress, convert',
      description:
        'Merge, split, compress and convert PDFs for free. Files are processed in your browser and never uploaded. No signup, no watermarks.',
    },
  },
  {
    id: 'image',
    name: 'Image tools',
    short: 'Images',
    description: 'Compress, resize and convert JPG, PNG, WebP and AVIF images.',
    icon: 'image',
    seo: {
      title: 'Free image tools — compress, resize, convert',
      description:
        'Compress, resize and convert images for free without uploading them. Batch processing and ZIP download. No signup, no watermarks.',
    },
  },
  {
    id: 'video',
    name: 'Video tools',
    short: 'Video',
    description: 'Compress, convert and trim videos.',
    icon: 'film',
    seo: { title: 'Free video tools', description: 'Free browser-based video tools.' },
  },
  {
    id: 'audio',
    name: 'Audio tools',
    short: 'Audio',
    description: 'Convert, trim and adjust audio files.',
    icon: 'music',
    seo: { title: 'Free audio tools', description: 'Free browser-based audio tools.' },
  },
  {
    id: 'file',
    name: 'File tools',
    short: 'Files',
    description: 'Create ZIP archives and work with everyday files.',
    icon: 'folder',
    seo: {
      title: 'Free file tools — ZIP creator and more',
      description: 'Create ZIP archives and work with files directly in your browser. Nothing is uploaded.',
    },
  },
  {
    id: 'text',
    name: 'Text tools',
    short: 'Text',
    description: 'Count, clean up and transform text instantly.',
    icon: 'type',
    seo: {
      title: 'Free text tools — word counter, character counter',
      description: 'Count words and characters and analyse text instantly. Your text stays in your browser.',
    },
  },
  {
    id: 'developer',
    name: 'Developer tools',
    short: 'Developer',
    description: 'Format, validate and convert data formats.',
    icon: 'code',
    seo: {
      title: 'Free developer tools — JSON formatter and validator',
      description: 'Format, validate and minify JSON in your browser. Fast, private and free.',
    },
  },
  {
    id: 'calculators',
    name: 'Calculators',
    short: 'Calculators',
    description: 'Everyday calculators for money, dates and units.',
    icon: 'calculator',
    seo: { title: 'Free online calculators', description: 'Free everyday calculators.' },
  },
  {
    id: 'generators',
    name: 'Generators',
    short: 'Generators',
    description: 'Generate QR codes and more.',
    icon: 'sparkles',
    seo: {
      title: 'Free generators — QR code generator',
      description: 'Generate QR codes for links, text, email and Wi-Fi. Free, no signup, no tracking redirects.',
    },
  },
  {
    id: 'security',
    name: 'Privacy & security',
    short: 'Security',
    description: 'Hashes, passwords and privacy helpers.',
    icon: 'shield',
    seo: { title: 'Free privacy and security tools', description: 'Free privacy and security tools.' },
  },
]

const byId = new Map(categories.map((c) => [c.id, c]))

export function getCategory(id: string): Category | undefined {
  return byId.get(id as CategoryId)
}
