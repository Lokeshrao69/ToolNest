import { useCallback, useEffect, useMemo, useState } from 'react'
import { File as FileIcon, Trash2 } from 'lucide-react'
import type { ToolProps } from '@/tools/types'
import { useTask } from '@/hooks/useTask'
import { takeHandoff } from '@/lib/handoff'
import { pathOf } from '@/lib/files'
import { safeFilename, uniqueName } from '@/lib/download'
import { formatBytes, pluralize } from '@/lib/format'
import { getDeviceProfile } from '@/lib/device'
import { safeZipPath } from '@/lib/zip'
import { FileDropzone } from '@/components/tool/FileDropzone'
import { Results, type OutputFile } from '@/components/tool/Results'
import { RunBar } from '@/components/tool/RunBar'
import { Segmented, TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'
import { Button } from '@/components/ui/Button'

interface Entry {
  id: number
  file: File
  path: string
}

type Level = '0' | '6' | '9'
let nextId = 1

export default function ZipCreator({ tool }: ToolProps) {
  const [entries, setEntries] = useState<Entry[]>([])
  const [name, setName] = useState('archive')
  const [level, setLevel] = useState<Level>('6')
  const [output, setOutput] = useState<OutputFile[] | null>(null)
  const task = useTask()
  const device = useMemo(() => getDeviceProfile(), [])

  const add = useCallback((files: File[]) => {
    setEntries((prev) => {
      const taken = new Set(prev.map((e) => e.path.toLowerCase()))
      return [...prev, ...files.map((file) => ({ id: nextId++, file, path: uniqueName(safeZipPath(pathOf(file)), taken) }))]
    })
  }, [])

  useEffect(() => {
    const handed = takeHandoff(tool.id)
    if (handed) add(handed)
  }, [tool.id, add])

  const total = entries.reduce((s, e) => s + e.file.size, 0)
  // The archive is assembled in memory alongside the inputs, so very large totals can exhaust RAM.
  const memoryWarning = total > (device.lowMemory ? 300 : 1500) * 1024 ** 2
  const fileName = `${safeFilename(name.replace(/\.zip$/i, ''), 'archive')}.zip`

  async function create() {
    const result = await task.run('Reading files…', async ({ signal, progress }) => {
      const { createZip } = await import('@/lib/zip')
      return createZip(
        entries.map((e) => ({ path: e.path, data: e.file })),
        Number(level) as 0 | 6 | 9,
        (p) => progress(p, p < 0.5 ? 'Reading files…' : 'Compressing…'),
        signal,
      )
    })
    if (result) setOutput([{ name: fileName, blob: result, originalSize: total, note: pluralize(entries.length, 'file') }])
  }

  function reset() {
    setEntries([])
    setOutput(null)
  }

  if (output) {
    return (
      <div className="p-4 sm:p-6">
        <Results outputs={output} toolId={tool.id} zipName={fileName} onReset={reset} resetLabel="Create another ZIP" />
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <FileDropzone accept={['*']} multiple allowFolders onFiles={add} title="Choose files or a folder" hint="Any type of file. Folder structure is kept." />
      </div>
    )
  }

  return (
    <div className="grid lg:grid-cols-[1fr_20rem]">
      <div className="min-w-0 space-y-4 border-border p-4 sm:p-6 lg:border-r">
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted">
            {pluralize(entries.length, 'file')} · {formatBytes(total)}
          </p>
          <Button size="sm" variant="ghost" onClick={reset}>
            Clear all
          </Button>
        </div>
        <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto rounded-xl border border-border" aria-label="Files in the archive">
          {entries.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-3 py-2">
              <FileIcon className="h-4 w-4 shrink-0 text-subtle" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono text-[13px]" title={e.path}>
                {e.path}
              </span>
              <span className="shrink-0 text-xs text-muted tabular-nums">{formatBytes(e.file.size)}</span>
              <button
                type="button"
                onClick={() => setEntries((prev) => prev.filter((x) => x.id !== e.id))}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-subtle hover:bg-surface-2 hover:text-danger"
                aria-label={`Remove ${e.path}`}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <FileDropzone compact accept={['*']} multiple allowFolders onFiles={add} title="Add more files" />
      </div>
      <aside className="space-y-5 border-t border-border p-4 sm:p-6 lg:border-t-0" aria-label="Archive settings">
        <TextField label="Archive name" value={name} onChange={(e) => setName(e.target.value)} hint=".zip" />
        <Segmented<Level>
          label="Compression"
          value={level}
          onChange={setLevel}
          options={[
            { value: '0', label: 'None' },
            { value: '6', label: 'Normal' },
            { value: '9', label: 'Maximum' },
          ]}
        />
        <p className="-mt-3 text-xs text-muted">
          {level === '0' ? 'Fastest: files are stored as they are.' : level === '9' ? 'Smallest archive, slower.' : 'Good balance of speed and size.'} Already-compressed files (JPG, MP4, PDF…) are stored without recompression.
        </p>
        {memoryWarning && (
          <Notice tone="warning" title="That’s a lot of data">
            The archive is built in your device’s memory. With {formatBytes(total)} of files it may fail or be slow, especially on phones.
          </Notice>
        )}
        <RunBar task={task} onRun={() => void create()} onCancel={task.cancel} label="Create ZIP" disabled={entries.length === 0} />
      </aside>
    </div>
  )
}
