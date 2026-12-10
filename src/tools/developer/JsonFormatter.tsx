import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, CircleCheck, Copy, Download, FileUp, TriangleAlert } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { parseJson, stringifyJson, type ParseResult } from '@/lib/json'
import { takeHandoff } from '@/lib/handoff'
import { downloadBlob } from '@/lib/download'
import { formatBytes, formatPercent, savedRatio } from '@/lib/format'
import { Button } from '@/components/ui/Button'
import { Checkbox, Segmented } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { cn } from '@/lib/cn'

type Mode = 'format' | 'minify' | 'validate'
type Indent = '2' | '4' | 'tab'

const SAMPLE = '{"name":"EverythingTool","free":true,"tools":["Merge PDF","Compress Image"],"meta":{"signup":null,"uploads":0}}'
const MAX_FILE = 50 * 1024 * 1024
const textareaCls =
  'block h-[22rem] w-full resize-y rounded-xl border border-border-strong bg-bg p-3 font-mono text-[13px] leading-5 text-fg focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-ring focus-visible:outline-none sm:h-[28rem]'

export default function JsonFormatter({ preset }: ToolProps) {
  const [mode, setMode] = useState<Mode>((preset.mode as Mode) ?? 'format')
  const [input, setInput] = useState('')
  const [indent, setIndent] = useState<Indent>('2')
  const [sortKeys, setSortKeys] = useState(false)
  const [result, setResult] = useState<ParseResult | null>(null)
  const [copied, setCopied] = useState(false)
  const [fileError, setFileError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const handed = takeHandoff(preset.mode === 'minify' ? 'json-minifier' : preset.mode === 'validate' ? 'json-validator' : 'json-formatter')
    if (handed?.[0]) void handed[0].text().then(setInput)
  }, [preset.mode])

  // Parse instantly for normal input; debounce very large documents.
  useEffect(() => {
    if (!input.trim()) {
      setResult(null)
      return
    }
    const delay = input.length > 200_000 ? 300 : 0
    const t = setTimeout(() => setResult(parseJson(input)), delay)
    return () => clearTimeout(t)
  }, [input])

  const output = useMemo(() => {
    if (!result?.ok || mode === 'validate') return ''
    return stringifyJson(result.value, mode === 'minify' ? 0 : indent === 'tab' ? '\t' : Number(indent), sortKeys)
  }, [result, mode, indent, sortKeys])

  const inBytes = useMemo(() => new TextEncoder().encode(input).length, [input])
  const outBytes = useMemo(() => new TextEncoder().encode(output).length, [output])

  function jumpToError() {
    if (!result || result.ok || !inputRef.current) return
    const el = inputRef.current
    el.focus()
    el.setSelectionRange(result.position, Math.min(input.length, result.position + 1))
    // Scroll the error line into view.
    el.scrollTop = Math.max(0, (result.line - 5) * 20)
  }

  async function openFile(file: File) {
    setFileError(null)
    if (file.size > MAX_FILE) return setFileError(`That file is ${formatBytes(file.size)}. Files up to ${formatBytes(MAX_FILE)} are supported.`)
    setInput(await file.text())
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(output)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setFileError('Copying was blocked by your browser. Select the output and copy it manually.')
    }
  }

  const errorLine = result && !result.ok ? input.replace(/^\uFEFF/, '').split('\n')[result.line - 1] ?? '' : ''

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <Segmented<Mode>
          label="Mode"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'format', label: 'Format' },
            { value: 'minify', label: 'Minify' },
            { value: 'validate', label: 'Validate' },
          ]}
        />
        {mode === 'format' && (
          <Segmented<Indent>
            label="Indent"
            value={indent}
            onChange={setIndent}
            options={[
              { value: '2', label: '2 spaces' },
              { value: '4', label: '4 spaces' },
              { value: 'tab', label: 'Tab' },
            ]}
          />
        )}
        {mode !== 'validate' && (
          <div className="pb-2">
            <Checkbox label="Sort keys A–Z" checked={sortKeys} onChange={setSortKeys} />
          </div>
        )}
      </div>

      <div className={cn('grid gap-4', mode !== 'validate' && 'lg:grid-cols-2')}>
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label htmlFor="json-in" className="text-sm font-medium">
              Input
            </label>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={() => setInput(SAMPLE)}>
                Sample
              </Button>
              <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
                <FileUp className="h-4 w-4" aria-hidden /> Open file
              </Button>
              {input && (
                <Button size="sm" variant="ghost" onClick={() => setInput('')}>
                  Clear
                </Button>
              )}
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json,text/plain"
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) void openFile(f)
                  e.target.value = ''
                }}
              />
            </div>
          </div>
          <textarea
            id="json-in"
            ref={inputRef}
            className={textareaCls}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Paste JSON here…"
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            aria-invalid={result && !result.ok ? true : undefined}
            aria-describedby="json-status"
          />
        </div>
        {mode !== 'validate' && (
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="json-out" className="text-sm font-medium">
                Output
              </label>
              <div className="flex items-center gap-1">
                <Button size="sm" variant="ghost" disabled={!output} onClick={() => void copy()}>
                  {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />} {copied ? 'Copied' : 'Copy'}
                </Button>
                <Button size="sm" variant="ghost" disabled={!output} onClick={() => downloadBlob(new Blob([output], { type: 'application/json' }), mode === 'minify' ? 'minified.json' : 'formatted.json')}>
                  <Download className="h-4 w-4" aria-hidden /> Download
                </Button>
              </div>
            </div>
            <textarea id="json-out" readOnly className={cn(textareaCls, 'bg-surface-2')} value={output} placeholder="Formatted JSON appears here" spellCheck={false} />
          </div>
        )}
      </div>

      <div id="json-status" aria-live="polite">
        {fileError && <Notice tone="danger">{fileError}</Notice>}
        {result?.ok && (
          <div className="space-y-2">
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="inline-flex items-center gap-1.5 font-medium text-success">
                <CircleCheck className="h-4 w-4" aria-hidden /> Valid JSON
              </span>
              <span className="text-muted tabular-nums">
                {formatBytes(inBytes)}
                {output && (
                  <>
                    {' '}
                    → {formatBytes(outBytes)}
                    {mode === 'minify' && outBytes < inBytes && <span className="ml-1 text-success">(−{formatPercent(savedRatio(inBytes, outBytes))})</span>}
                  </>
                )}
              </span>
            </p>
            {result.unsafeNumbers.length > 0 && (
              <Notice tone="warning" title="Some numbers will lose precision">
                {result.unsafeNumbers.join(', ')} {result.unsafeNumbers.length === 1 ? 'is' : 'are'} larger than JavaScript can represent exactly, so
                the output will differ slightly. Store such IDs as strings if precision matters.
              </Notice>
            )}
          </div>
        )}
        {result && !result.ok && (
          <div className="rounded-xl border border-danger/30 bg-danger-soft p-3.5 text-sm" role="alert">
            <p className="flex items-center gap-1.5 font-medium">
              <TriangleAlert className="h-4 w-4 text-danger" aria-hidden />
              Invalid JSON — line {result.line}, column {result.column}
            </p>
            <p className="mt-1 text-muted">{result.message}</p>
            <pre className="mt-2 overflow-x-auto rounded-lg bg-surface p-2 font-mono text-xs leading-5">
              <span className="text-subtle select-none">{String(result.line).padStart(4)} │ </span>
              {errorLine.slice(0, 200)}
              {'\n'}
              <span className="text-danger select-none">
                {' '.repeat(7 + Math.min(result.column - 1, 200))}^
              </span>
            </pre>
            <Button size="sm" variant="secondary" className="mt-2" onClick={jumpToError}>
              Go to error
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
