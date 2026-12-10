import { useId, useState } from 'react'
import { Lock } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { inputClass } from '@/components/ui/Field'

/** Asks for the password of an encrypted PDF. The password is only used locally to open the file. */
export function PasswordForm({ fileName, wrong, onSubmit, onCancel }: { fileName: string; wrong?: boolean; onSubmit: (password: string) => void; onCancel?: () => void }) {
  const [value, setValue] = useState('')
  const id = useId()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(value)
      }}
      className="rounded-lg border border-border bg-surface-2 p-3"
    >
      <label htmlFor={id} className="flex items-center gap-1.5 text-sm font-medium">
        <Lock className="h-3.5 w-3.5" aria-hidden /> “{fileName}” is password-protected
      </label>
      <p className="mt-0.5 text-xs text-muted">Enter its password to open it. The password stays on this device.</p>
      <div className="mt-2 flex gap-2">
        <input
          id={id}
          type="password"
          autoComplete="off"
          className={inputClass}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          aria-invalid={wrong || undefined}
          aria-describedby={wrong ? `${id}-err` : undefined}
        />
        <Button type="submit" variant="primary" disabled={!value}>
          Unlock
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Remove
          </Button>
        )}
      </div>
      {wrong && (
        <p id={`${id}-err`} className="mt-1.5 text-xs text-danger" role="alert">
          That password is incorrect. Try again.
        </p>
      )}
    </form>
  )
}
