import { describe, expect, it } from 'vitest'
import { detectFromBytes } from '@/lib/filetype'

const bytes = (...parts: Array<string | number[]>) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)))

describe('detectFromBytes', () => {
  it('detects common formats by signature', () => {
    expect(detectFromBytes(bytes('%PDF-1.7'))?.mime).toBe('application/pdf')
    expect(detectFromBytes(bytes([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg')
    expect(detectFromBytes(bytes([0x89], 'PNG\r\n\x1a\n'))?.mime).toBe('image/png')
    expect(detectFromBytes(bytes('RIFF', [0, 0, 0, 0], 'WEBPVP8 '))?.mime).toBe('image/webp')
    expect(detectFromBytes(bytes('GIF89a'))?.mime).toBe('image/gif')
    expect(detectFromBytes(bytes([0, 0, 0, 0x1c], 'ftypavif'))?.mime).toBe('image/avif')
    expect(detectFromBytes(bytes([0, 0, 0, 0x18], 'ftypheic'))?.mime).toBe('image/heic')
    expect(detectFromBytes(bytes('PK', [3, 4]))?.mime).toBe('application/zip')
    expect(detectFromBytes(bytes('{"a":1}'))?.mime).toBe('application/json')
  })

  it('does not trust misleading content', () => {
    expect(detectFromBytes(bytes('hello world'))).toBeNull()
    expect(detectFromBytes(new Uint8Array())).toBeNull()
    expect(detectFromBytes(bytes('%PD'))).toBeNull()
  })
})
