import { useEffect } from 'react'
import type { ImportPreviewRow } from '../../lib/db'
import { MESSAGES } from '../../lib/messages'
import { FilledButton } from '../ui'

/** Pop-up to review an items upload before it is applied: what will
 * be added, what will replace an existing item, and what cannot be
 * inserted and why. Renders nothing when closed. Escape or tapping
 * outside the box closes it. */
export default function ImportReviewDialog({
  open,
  rows,
  createdCategories,
  busy,
  onConfirm,
  onCancel,
}: {
  open: boolean
  rows: ImportPreviewRow[]
  createdCategories: string[]
  busy: boolean
  onConfirm: () => void
  onCancel: () => void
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
  const inserts = rows.filter((r) => r.action === 'insert').length
  const updates = rows.filter((r) => r.action === 'update').length
  const skipped = rows.filter((r) => r.action === 'skip').length
  const canImport = inserts + updates > 0
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0, 0, 0, 0.5)' }}
      onClick={onCancel}
      role="presentation"
    >
      <div
        data-testid="import-review-dialog"
        className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-xl border p-5"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        role="dialog"
        aria-modal="true"
        aria-label="Review items import"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="text-base font-bold">Review items import</h3>
        <p className="mt-1 text-sm" style={{ color: 'var(--dim)' }}>
          {MESSAGES.importReviewSummary(inserts, updates, skipped)}
          {createdCategories.length > 0 &&
            MESSAGES.newCategoriesCreated(createdCategories)}
        </p>
        <div className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-lg border" style={{ borderColor: 'var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ background: 'var(--surface-muted)' }}>
                <th className="px-3 py-2 text-left font-semibold">Code</th>
                <th className="px-3 py-2 text-left font-semibold">Type</th>
                <th className="px-3 py-2 text-left font-semibold">Category</th>
                <th className="px-3 py-2 text-right font-semibold">Cost</th>
                <th className="px-3 py-2 text-left font-semibold">Result</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr
                  key={r.rowNo}
                  className="border-t"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <td className="px-3 py-2 font-medium">{r.code || '—'}</td>
                  <td className="px-3 py-2">{r.type || '—'}</td>
                  <td className="px-3 py-2">{r.category || '—'}</td>
                  <td className="px-3 py-2 text-right">
                    {r.type === 'Raw' ? `$${r.cost.toFixed(2)}` : '—'}
                  </td>
                  <td className="px-3 py-2">
                    {r.action === 'insert' && (
                      <span style={{ color: 'var(--raw-text)' }}>Add</span>
                    )}
                    {r.action === 'update' && (
                      <span style={{ color: 'var(--job-text)' }}>Update</span>
                    )}
                    {r.action === 'skip' && (
                      <span>
                        <span style={{ color: 'var(--danger)' }}>Skip</span>
                        <span
                          className="block text-xs"
                          style={{ color: 'var(--dim)' }}
                        >
                          {r.reason}
                        </span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            data-testid="import-review-dialog-cancel"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--text)',
              background: 'transparent',
            }}
          >
            Cancel
          </button>
          <FilledButton
            tone="data"
            onClick={onConfirm}
            disabled={busy || !canImport}
            data-testid="import-review-dialog-confirm"
          >
            {busy ? MESSAGES.importing : 'Import'}
          </FilledButton>
        </div>
      </div>
    </div>
  )
}

