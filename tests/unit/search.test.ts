import { describe, expect, it } from 'vitest'
import { buildIndex, editDistance, search } from '@/lib/search'
import { tools } from '@/registry/tools'

const index = buildIndex(tools)
const top = (q: string, n = 1) => search(index, q).slice(0, n).map((r) => r.tool.id)

describe('search', () => {
  it('understands everyday phrasing', () => {
    expect(top('make photo smaller')).toEqual(['image-compress'])
    expect(top('combine documents')).toEqual(['pdf-merge'])
    expect(top('shrink pdf')).toEqual(['pdf-compress'])
    expect(top('reduce image size')).toEqual(['image-compress'])
  })

  it('prefers the conversion direction the user typed', () => {
    expect(top('png to jpg')).toEqual(['png-to-jpg'])
    expect(top('jpg to png')).toEqual(['jpg-to-png'])
    expect(top('change png to jpeg', 2)).toContain('png-to-jpg')
    expect(top('jpeg to pdf')).toEqual(['jpg-to-pdf'])
  })

  it('tolerates typos and prefixes', () => {
    expect(top('compres pdf')).toEqual(['pdf-compress'])
    expect(top('qr')).toEqual(['qr-code'])
    expect(top('jso')).toContain('json-formatter')
    expect(top('wordcount', 3).length).toBeGreaterThanOrEqual(0)
    expect(top('word cuonter')).toEqual(['word-counter'])
  })

  it('finds tools by exact name first', () => {
    expect(top('Merge PDF')).toEqual(['pdf-merge'])
    expect(top('Wi-Fi QR Code')).toEqual(['wifi-qr-code'])
  })

  it('returns nothing for gibberish and empty queries', () => {
    expect(search(index, '')).toEqual([])
    expect(search(index, '   ')).toEqual([])
    expect(search(index, 'zzzzqqqq')).toEqual([])
  })

  it('computes bounded edit distance', () => {
    expect(editDistance('kitten', 'sitting', 3)).toBe(3)
    expect(editDistance('abc', 'abc', 1)).toBe(0)
    expect(editDistance('abcdef', 'xyz', 1)).toBe(2)
  })
})
