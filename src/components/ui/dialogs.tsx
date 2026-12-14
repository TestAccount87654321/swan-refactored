import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { MESSAGES } from '../../lib/messages'
import { ErrorIcon } from './icons'

export function ErrorBox({
  title,
  messages,
  children,
}: {
  title?: string
  messages?: string[]
  children?: ReactNode
}) {
  return (
    <div
      className="rounded-lg border p-4"
      style={{
        borderColor: 'var(--danger)',
        background: 'var(--danger-bg)',
      }}
      role="alert"
    >
      <div style={{ color: 'var(--danger)' }}>
        <ErrorIcon />
      </div>
      <div className="mt-2 text-sm">
        {title && (
          <p className="font-medium" style={{ color: 'var(--danger)' }}>
            {title}
          </p>
        )}
        {messages?.map((m, i) => (
          <p key={i} className={title || i > 0 ? 'mt-1' : ''}>
            {m}
          </p>
        ))}
        {children}
      </div>
    </div>
  )
}

/** Pop-up confirmation dialog (modal) for destructive actions. Renders
 * nothing when closed. Escape or tapping outside the box cancels. */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
  testid,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
  testid: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.5)' }}
      onClick={onCancel}
      role="presentation"
    >
      <div
        data-testid={testid}
        className="w-full max-w-sm rounded-xl border p-5"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold">{title}</h3>
        <p className="mt-2 text-sm" style={{ color: 'var(--dim)' }}>
          {message}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            data-testid={`${testid}-cancel`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text)',
              background: 'transparent',
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            data-testid={`${testid}-confirm`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
            style={{ background: 'var(--danger)', color: 'var(--danger-on)' }}
          >
            {busy ? MESSAGES.deleting : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Pop-up alert with a single OK button. Renders nothing when closed.
 * Escape or tapping outside the box closes it. */
export function AlertDialog({
  open,
  title,
  message,
  onClose,
  testid,
}: {
  open: boolean
  title: string
  message: string
  onClose: () => void
  testid: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.5)' }}
      onClick={onClose}
      role="presentation"
    >
      <div
        data-testid={testid}
        className="w-full max-w-sm rounded-xl border p-5"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold">{title}</h3>
        <p className="mt-2 text-sm" style={{ color: 'var(--dim)' }}>
          {message}
        </p>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            data-testid={`${testid}-ok`}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text)',
              background: 'transparent',
            }}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  )
}
