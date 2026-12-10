import { useState } from 'react'
import type { ToolProps } from '@/tools/types'
import { SinglePdfTool } from '@/components/pdf/SinglePdfTool'
import { Checkbox, TextField } from '@/components/ui/Field'
import { Notice } from '@/components/ui/Notice'

/** Protect (preset mode "protect") and Unlock (preset mode "unlock"). */
export default function PdfSecurity({ tool, preset }: ToolProps) {
  return preset.mode === 'unlock' ? <Unlock tool={tool} preset={preset} /> : <Protect tool={tool} preset={preset} />
}

function Protect({ tool }: ToolProps) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [printing, setPrinting] = useState(true)
  const [copying, setCopying] = useState(false)
  const [editing, setEditing] = useState(false)
  const mismatch = confirm.length > 0 && confirm !== password
  const weak = password.length > 0 && password.length < 6

  return (
    <SinglePdfTool
      tool={tool}
      dropTitle="Choose a PDF to protect"
      runLabel="Protect PDF"
      busyLabel="Encrypting…"
      suffix="protected"
      notices="protect"
      canRun={password.length > 0 && confirm === password}
      onReset={() => {
        setPassword('')
        setConfirm('')
      }}
      request={(input) => ({ op: 'protect', input, options: { password, allowPrinting: printing, allowCopying: copying, allowEditing: editing } })}
      settings={() => (
        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <TextField label="Password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint={weak ? 'short passwords are easy to guess' : undefined} />
          <TextField label="Repeat password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={mismatch ? 'The passwords don’t match.' : undefined} />
          <fieldset className="space-y-2">
            <legend className="mb-1 text-sm font-medium">After opening, allow</legend>
            <Checkbox label="Printing" checked={printing} onChange={setPrinting} />
            <Checkbox label="Copying text and images" checked={copying} onChange={setCopying} />
            <Checkbox label="Editing, comments and form filling" checked={editing} onChange={setEditing} />
          </fieldset>
          <p className="text-xs text-muted">Encrypted with AES-256. Write the password down: there is no way to recover it. Some PDF apps ignore the “allow” settings, so treat them as a request, not a guarantee.</p>
        </form>
      )}
    />
  )
}

function Unlock({ tool }: ToolProps) {
  return (
    <SinglePdfTool
      tool={tool}
      dropTitle="Choose a password-protected PDF"
      runLabel="Remove password"
      busyLabel="Removing password…"
      suffix="unlocked"
      request={(input) => ({ op: 'unlock', input })}
      settings={(pdf) =>
        pdf.info.encrypted ? (
          <p className="text-sm text-muted">The password is correct. Save a copy that opens without it.</p>
        ) : (
          <Notice tone="info" title="This PDF isn’t password-protected">
            It already opens without a password. Saving a copy won’t change anything.
          </Notice>
        )
      }
    />
  )
}
