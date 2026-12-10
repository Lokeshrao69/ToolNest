/** Reads the EXIF orientation tag (1–8) from JPEG bytes, or null if absent/invalid. */
export function readJpegOrientation(bytes: Uint8Array): number | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let offset = 2
  while (offset + 4 <= bytes.length) {
    if (bytes[offset] !== 0xff) return null
    const marker = bytes[offset + 1]!
    if (marker === 0xda || marker === 0xd9) return null // start of scan / end of image
    const length = view.getUint16(offset + 2)
    if (length < 2) return null
    if (marker === 0xe1 && offset + 10 <= bytes.length && String.fromCharCode(...bytes.subarray(offset + 4, offset + 8)) === 'Exif') {
      const tiff = offset + 10
      if (tiff + 8 > bytes.length) return null
      const little = view.getUint16(tiff) === 0x4949
      const ifd = tiff + view.getUint32(tiff + 4, little)
      if (ifd + 2 > bytes.length) return null
      const entries = view.getUint16(ifd, little)
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12
        if (entry + 12 > bytes.length) return null
        if (view.getUint16(entry, little) === 0x0112) {
          const v = view.getUint16(entry + 8, little)
          return v >= 1 && v <= 8 ? v : null
        }
      }
      return null
    }
    offset += 2 + length
  }
  return null
}
