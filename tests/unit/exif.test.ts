import { describe, expect, it } from 'vitest'
import { readJpegOrientation } from '@/lib/image/exif'
import { makeJpeg } from './fixtures'

function withOrientation(value: number, little = true): Uint8Array {
  // APP1 Exif segment with a single IFD0 entry: Orientation (0x0112), SHORT, count 1.
  const tiff: number[] = little ? [0x49, 0x49, 0x2a, 0x00, 8, 0, 0, 0] : [0x4d, 0x4d, 0x00, 0x2a, 0, 0, 0, 8]
  const u16 = (n: number) => (little ? [n & 0xff, n >> 8] : [n >> 8, n & 0xff])
  const u32 = (n: number) => (little ? [n & 0xff, (n >> 8) & 0xff, 0, 0] : [0, 0, (n >> 8) & 0xff, n & 0xff])
  const ifd = [...u16(1), ...u16(0x0112), ...u16(3), ...u32(1), ...u16(value), 0, 0, 0, 0, 0, 0]
  const payload = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff, ...ifd]
  const len = payload.length + 2
  const jpeg = makeJpeg()
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe1, len >> 8, len & 0xff, ...payload, ...jpeg.slice(2)])
}

describe('readJpegOrientation', () => {
  it('reads little- and big-endian orientation tags', () => {
    expect(readJpegOrientation(withOrientation(6))).toBe(6)
    expect(readJpegOrientation(withOrientation(3, false))).toBe(3)
  })
  it('returns null when there is no EXIF or the data is not a JPEG', () => {
    expect(readJpegOrientation(makeJpeg())).toBeNull()
    expect(readJpegOrientation(new Uint8Array([1, 2, 3]))).toBeNull()
    expect(readJpegOrientation(withOrientation(6).slice(0, 20))).toBeNull()
  })
})
