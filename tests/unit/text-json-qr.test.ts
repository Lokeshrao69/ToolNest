import { describe, expect, it } from 'vitest'
import { computeStats, countWords, formatDuration, topKeywords } from '@/lib/text/stats'
import { findUnsafeNumbers, lineCol, parseJson, stringifyJson } from '@/lib/json'
import { contrastRatio, emailPayload, escapeWifi, normalizeUrl, phonePayload, wifiPayload } from '@/lib/qr'
import { safeZipPath } from '@/lib/zip'
import { formatBytes, formatPercent, savedRatio } from '@/lib/format'
import { safeFilename, uniqueName } from '@/lib/download'

describe('text statistics', () => {
  it('counts words, characters and structure', () => {
    const s = computeStats('Hello world. This is a test!\n\nSecond paragraph here.')
    expect(s.words).toBe(9)
    expect(s.sentences).toBe(3)
    expect(s.paragraphs).toBe(2)
    expect(s.lines).toBe(3)
  })
  it('handles empty and whitespace-only input', () => {
    const s = computeStats('   \n ')
    expect(s.words).toBe(0)
    expect(s.sentences).toBe(0)
    expect(s.paragraphs).toBe(0)
    expect(computeStats('').lines).toBe(0)
  })
  it('counts grapheme clusters, not code units', () => {
    const s = computeStats('👍🏽é')
    expect(s.characters).toBe(2)
    expect(s.utf16Length).toBe(5)
    expect(s.bytes).toBe(10)
  })
  it('does not count punctuation as words and handles CJK', () => {
    expect(countWords('— , . !')).toBe(0)
    expect(countWords('日本語のテキスト')).toBeGreaterThan(1)
  })
  it('finds repeated keywords and formats durations', () => {
    const k = topKeywords('apple banana apple cherry banana apple the the the')
    expect(k[0]).toMatchObject({ word: 'apple', count: 3 })
    expect(k.find((x) => x.word === 'the')).toBeUndefined()
    expect(formatDuration(0.5)).toBe('30 sec')
    expect(formatDuration(2.25)).toBe('2 min 15 sec')
  })
})

describe('json', () => {
  it('parses and formats', () => {
    const r = parseJson('{"b":1,"a":[1,2]}')
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(stringifyJson(r.value, 2, true)).toBe('{\n  "a": [\n    1,\n    2\n  ],\n  "b": 1\n}')
      expect(stringifyJson(r.value, 0)).toBe('{"b":1,"a":[1,2]}')
      expect(stringifyJson(r.value, '\t')).toContain('\t"b"')
    }
  })
  it('locates errors by line and column with a clear message', () => {
    const r = parseJson('{\n  "a": 1,\n}')
    expect(r).toMatchObject({ ok: false, line: 3, column: 1 })
    if (!r.ok) expect(r.message).toMatch(/Trailing comma/)
    const q = parseJson("{'a': 1}")
    if (!q.ok) expect(q.message).toMatch(/double quotes/)
    const c = parseJson('{"a": 1 // note\n}')
    if (!c.ok) expect(c.message).toMatch(/Expected “,” or “}”|Comments/)
    const e = parseJson('{"a": [1, 2')
    expect(e.ok).toBe(false)
    if (!e.ok) expect(e.message).toMatch(/end of input/)
    expect(parseJson('').ok).toBe(false)
    expect(parseJson('[1,]')).toMatchObject({ ok: false })
    expect(parseJson('01')).toMatchObject({ ok: false })
  })
  it('accepts a BOM and every JSON value type', () => {
    expect(parseJson('\uFEFF{"a":null}').ok).toBe(true)
    expect(parseJson('"str"').ok).toBe(true)
    expect(parseJson('-1.5e3').ok).toBe(true)
  })
  it('detects numbers that would lose precision', () => {
    expect(findUnsafeNumbers('{"id": 12345678901234567890, "s": "99999999999999999999"}')).toEqual(['12345678901234567890'])
    expect(findUnsafeNumbers('{"id": 9007199254740991}')).toEqual([])
    // Long decimals and exponents are not integers and must not be flagged.
    expect(findUnsafeNumbers('[0.12345678901234567, 1e+12345678901234567, -3.99999999999999999]')).toEqual([])
    expect(findUnsafeNumbers('[-12345678901234567890]')).toEqual(['-12345678901234567890'])
  })
  it('computes line and column', () => {
    expect(lineCol('ab\ncd', 4)).toEqual({ line: 2, column: 2 })
  })
})

describe('qr payloads', () => {
  it('builds Wi-Fi payloads with escaping', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f')
    expect(wifiPayload({ ssid: 'Home;Net', password: 'p:w', security: 'WPA', hidden: false })).toBe('WIFI:T:WPA;S:Home\\;Net;P:p\\:w;;')
    expect(wifiPayload({ ssid: 'Open', password: 'x', security: 'nopass', hidden: true })).toBe('WIFI:T:nopass;S:Open;H:true;;')
  })
  it('builds email, phone and URL payloads', () => {
    expect(emailPayload('a@b.co', 'Hi there', '')).toBe('mailto:a@b.co?subject=Hi%20there')
    expect(phonePayload('+1 (555) 010-0000')).toBe('tel:+15550100000')
    expect(normalizeUrl('example.com')).toBe('https://example.com')
    expect(normalizeUrl('mailto:x@y.z')).toBe('mailto:x@y.z')
    expect(normalizeUrl('example.com:8080/page')).toBe('https://example.com:8080/page')
    expect(normalizeUrl('localhost:3000')).toBe('https://localhost:3000')
    expect(normalizeUrl('http://example.com:8080')).toBe('http://example.com:8080')
    expect(normalizeUrl('tel:+123')).toBe('tel:+123')
  })
  it('computes WCAG contrast', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#777777', '#888888')).toBeLessThan(1.5)
  })
})

describe('file helpers', () => {
  it('sanitises zip paths against traversal', () => {
    expect(safeZipPath('../../etc/passwd')).toBe('etc/passwd')
    expect(safeZipPath('C:\\Users\\me\\a.txt')).toBe('C:/Users/me/a.txt')
    expect(safeZipPath('/abs/./x')).toBe('abs/x')
    expect(safeZipPath('')).toBe('file')
  })
  it('creates unique, safe file names', () => {
    const taken = new Set<string>()
    expect(uniqueName('a.jpg', taken)).toBe('a.jpg')
    expect(uniqueName('A.jpg', taken)).toBe('A (2).jpg')
    expect(safeFilename('bad:/name?.txt')).toBe('bad-name-.txt')
  })
  it('formats sizes and savings', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(1536)).toBe('1.5 KB')
    expect(formatBytes(5 * 1024 ** 2)).toBe('5.0 MB')
    expect(formatPercent(savedRatio(200, 50))).toBe('75%')
    expect(formatPercent(0.123)).toBe('12.3%')
  })
})
