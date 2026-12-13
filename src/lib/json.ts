export type ParseResult =
  | { ok: true; value: unknown; unsafeNumbers: string[] }
  | { ok: false; message: string; line: number; column: number; position: number }

/** Converts an absolute offset into 1-based line and column numbers. */
export function lineCol(text: string, position: number): { line: number; column: number } {
  const before = text.slice(0, Math.max(0, position))
  const lines = before.split('\n')
  return { line: lines.length, column: lines[lines.length - 1]!.length + 1 }
}

/**
 * Finds the offset of the first syntax error by scanning the text ourselves, because each
 * browser words JSON.parse errors differently (and some omit the position entirely).
 */
export function findErrorPosition(text: string): { position: number; message: string } {
  let i = 0
  const n = text.length
  const ws = () => {
    while (i < n && ' \t\n\r'.includes(text[i]!)) i++
  }
  const fail = (message: string): never => {
    throw { position: i, message }
  }
  const value = (): void => {
    ws()
    if (i >= n) fail('Unexpected end of input — the JSON is incomplete.')
    const c = text[i]!
    if (c === '{') {
      i++
      ws()
      if (text[i] === '}') return void i++
      for (;;) {
        ws()
        if (text[i] !== '"') fail(text[i] === '}' ? 'Trailing comma before “}”.' : text[i] === "'" ? 'Keys must use double quotes, not single quotes.' : 'Expected a double-quoted property name.')
        string()
        ws()
        if (text[i] !== ':') fail('Expected “:” after the property name.')
        i++
        value()
        ws()
        if (text[i] === ',') {
          i++
          continue
        }
        if (text[i] === '}') return void i++
        fail(i >= n ? 'Unexpected end of input — missing “}”.' : 'Expected “,” or “}” after a property value.')
      }
    }
    if (c === '[') {
      i++
      ws()
      if (text[i] === ']') return void i++
      for (;;) {
        ws()
        if (text[i] === ']') fail('Trailing comma before “]”.')
        value()
        ws()
        if (text[i] === ',') {
          i++
          continue
        }
        if (text[i] === ']') return void i++
        fail(i >= n ? 'Unexpected end of input — missing “]”.' : 'Expected “,” or “]” after an array item.')
      }
    }
    if (c === '"') return string()
    if (c === "'") fail('Strings must use double quotes, not single quotes.')
    if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) fail('Comments are not allowed in JSON.')
    if (c === '-' || (c >= '0' && c <= '9')) return number()
    for (const lit of ['true', 'false', 'null']) {
      if (text.startsWith(lit, i)) {
        i += lit.length
        return
      }
    }
    fail(/[A-Za-z]/.test(c) ? `Unexpected word — strings need double quotes, and only true, false and null are allowed bare.` : `Unexpected character “${c}”.`)
  }
  const string = () => {
    i++
    while (i < n) {
      const c = text[i]!
      if (c === '"') return void i++
      if (c === '\\') {
        const e = text[i + 1]
        if (e === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail('Invalid \\u escape — it needs four hex digits.')
          i += 6
          continue
        }
        if (!e || !'"\\/bfnrt'.includes(e)) fail('Invalid escape sequence in string.')
        i += 2
        continue
      }
      if (c < ' ') fail(c === '\n' ? 'Line break inside a string — use \\n instead.' : 'Control character inside a string.')
      i++
    }
    fail('Unterminated string — missing closing quote.')
  }
  const number = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i))
    if (!m) fail('Invalid number.')
    i += m![0].length
    if (i < n && /[0-9.]/.test(text[i]!)) fail('Invalid number (leading zeros are not allowed).')
  }
  try {
    value()
    ws()
    if (i < n) fail('Unexpected content after the end of the JSON value.')
  } catch (e) {
    if (e && typeof e === 'object' && 'position' in e) return e as { position: number; message: string }
    throw e
  }
  return { position: 0, message: 'Invalid JSON.' }
}

/** Integers that JavaScript can't represent exactly (they'd silently change when re-serialised). */
export function findUnsafeNumbers(text: string): string[] {
  const out = new Set<string>()
  // Whole integers only: not the digits after a decimal point or in an exponent (0.12345678901234567, 1e+12345678901234567).
  const re = /"(?:[^"\\]|\\.)*"|(?<![\d.eE+-])(-?\d{16,})(?![\d.eE])/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text))) {
    if (m[1] && !Number.isSafeInteger(Number(m[1]))) out.add(m[1])
    if (out.size >= 5) break
  }
  return [...out]
}

export function parseJson(text: string): ParseResult {
  const src = text.replace(/^\uFEFF/, '')
  try {
    const value = JSON.parse(src)
    return { ok: true, value, unsafeNumbers: findUnsafeNumbers(src) }
  } catch {
    const { position, message } = findErrorPosition(src)
    const { line, column } = lineCol(src, position)
    return { ok: false, message, line, column, position }
  }
}

function sortDeep(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortDeep)
  if (v && typeof v === 'object') {
    return Object.fromEntries(
      Object.keys(v as object)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, sortDeep((v as Record<string, unknown>)[k])]),
    )
  }
  return v
}

export function stringifyJson(value: unknown, indent: number | '\t' | 0, sortKeys = false): string {
  const v = sortKeys ? sortDeep(value) : value
  return indent === 0 ? JSON.stringify(v) : JSON.stringify(v, null, indent)
}
