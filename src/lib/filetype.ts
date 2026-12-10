/**
 * Detects a file's real format from its first bytes ("magic numbers") instead of trusting
 * the extension. Used to validate inputs and to suggest relevant tools.
 */
export interface DetectedType {
  mime: string
  label: string
  ext: string
}

const ascii = (bytes: Uint8Array, offset: number, text: string) =>
  [...text].every((ch, i) => bytes[offset + i] === ch.charCodeAt(0))

export function detectFromBytes(b: Uint8Array): DetectedType | null {
  if (b.length >= 5 && ascii(b, 0, '%PDF-')) return { mime: 'application/pdf', label: 'PDF document', ext: 'pdf' }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { mime: 'image/jpeg', label: 'JPEG image', ext: 'jpg' }
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 'PNG\r\n\x1a\n')) return { mime: 'image/png', label: 'PNG image', ext: 'png' }
  if (b.length >= 6 && (ascii(b, 0, 'GIF87a') || ascii(b, 0, 'GIF89a'))) return { mime: 'image/gif', label: 'GIF image', ext: 'gif' }
  if (b.length >= 12 && ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP')) return { mime: 'image/webp', label: 'WebP image', ext: 'webp' }
  if (b.length >= 12 && ascii(b, 0, 'RIFF') && ascii(b, 8, 'WAVE')) return { mime: 'audio/wav', label: 'WAV audio', ext: 'wav' }
  if (b.length >= 2 && ascii(b, 0, 'BM')) return { mime: 'image/bmp', label: 'BMP image', ext: 'bmp' }
  if (b.length >= 12 && ascii(b, 4, 'ftyp')) {
    const brand = String.fromCharCode(...b.slice(8, 12))
    if (brand === 'avif' || brand === 'avis') return { mime: 'image/avif', label: 'AVIF image', ext: 'avif' }
    if (['heic', 'heix', 'hevc', 'mif1', 'msf1'].includes(brand)) return { mime: 'image/heic', label: 'HEIC image', ext: 'heic' }
    if (brand.startsWith('M4A')) return { mime: 'audio/mp4', label: 'M4A audio', ext: 'm4a' }
    if (brand === 'qt  ') return { mime: 'video/quicktime', label: 'QuickTime video', ext: 'mov' }
    return { mime: 'video/mp4', label: 'MP4 video', ext: 'mp4' }
  }
  if (b.length >= 4 && b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return { mime: 'video/webm', label: 'WebM/Matroska video', ext: 'webm' }
  if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5 || b[2] === 7)) return { mime: 'application/zip', label: 'ZIP archive (or Office document)', ext: 'zip' }
  if (b.length >= 3 && ascii(b, 0, 'ID3')) return { mime: 'audio/mpeg', label: 'MP3 audio', ext: 'mp3' }
  if (b.length >= 2 && b[0] === 0xff && (b[1]! & 0xe0) === 0xe0) return { mime: 'audio/mpeg', label: 'MP3 audio', ext: 'mp3' }
  if (b.length >= 4 && ascii(b, 0, 'OggS')) return { mime: 'audio/ogg', label: 'Ogg audio', ext: 'ogg' }
  if (b.length >= 4 && ascii(b, 0, 'fLaC')) return { mime: 'audio/flac', label: 'FLAC audio', ext: 'flac' }
  // Text-like content: JSON / SVG / plain text (checked on a small sample).
  const sample = new TextDecoder('utf-8', { fatal: false }).decode(b.slice(0, 512)).replace(/^\uFEFF/, '').trimStart()
  if (sample.startsWith('<svg') || (sample.startsWith('<?xml') && sample.includes('<svg'))) return { mime: 'image/svg+xml', label: 'SVG image', ext: 'svg' }
  if (/^[{[]/.test(sample)) return { mime: 'application/json', label: 'JSON (probably)', ext: 'json' }
  return null
}

export async function detectFileType(file: Blob): Promise<DetectedType | null> {
  const head = new Uint8Array(await file.slice(0, 512).arrayBuffer())
  return detectFromBytes(head)
}
