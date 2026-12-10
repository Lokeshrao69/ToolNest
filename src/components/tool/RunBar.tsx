import type { ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { Notice } from '@/components/ui/Notice'
import { Progress } from '@/components/ui/Progress'
import type { TaskState } from '@/hooks/useTask'

/** Primary action + real progress + cancel + error display, shared by file tools. */
export function RunBar({
  task,
  onRun,
  onCancel,
  label,
  disabled,
  disabledReason,
}: {
  task: TaskState
  onRun: () => void
  onCancel: () => void
  label: ReactNode
  disabled?: boolean
  disabledReason?: string
}) {
  return (
    <div className="space-y-3">
      {task.error && (
        <Notice tone="danger" title="That didn’t work" role="alert">
          {task.error}
        </Notice>
      )}
      {task.running ? (
        <div className="flex items-end gap-3">
          <Progress value={task.progress} label={task.label} className="flex-1" />
          <Button variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      ) : (
        <>
          <Button variant="primary" size="lg" className="w-full" onClick={onRun} disabled={disabled}>
            {label}
          </Button>
          {disabled && disabledReason && <p className="text-center text-xs text-muted">{disabledReason}</p>}
        </>
      )}
    </div>
  )
}
