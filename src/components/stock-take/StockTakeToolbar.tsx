import { formatDateTime } from '../../lib/bom'
import { monthLabel } from '../../lib/db'
import { MESSAGES } from '../../lib/messages'
import {
  CalculatorIcon,
  FilledButton,
  OutlineButton,
  PencilIcon,
  PrintIcon,
} from '../ui'
import type { useStockTake } from './useStockTake'

type StockTakeState = ReturnType<typeof useStockTake>

/** Month picker row. */
export function StockMonthPicker({ stock }: { stock: StockTakeState }) {
  return (
    <div className="no-print flex flex-wrap items-center gap-2 text-sm">
      <label htmlFor="stock-month-picker" className="font-medium">
        Month
      </label>
      <select
        id="stock-month-picker"
        value={stock.selectedMonth}
        onChange={(e) => stock.setSelectedMonth(e.target.value)}
        data-testid="stock-month-picker"
        className="rounded-lg border px-2 py-1.5 text-sm"
        style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
      >
        <option value={stock.currentMonth}>
          {monthLabel(stock.currentMonth)} (current)
        </option>
        {stock.months
          .filter((m) => m !== stock.currentMonth)
          .map((m) => (
            <option key={m} value={m}>
              {monthLabel(m)}
            </option>
          ))}
      </select>
      {stock.isPastMonth && (
        <span style={{ color: 'var(--dim)' }}>{MESSAGES.pastMonthReadOnly}</span>
      )}
    </div>
  )
}

/** Audit summary + Save/Calculate/Reset/Print/Edit actions. */
export function StockTakeToolbar({ stock }: { stock: StockTakeState }) {
  const { audit, snapshotMeta, isPastMonth, readOnly, busy, rows } = stock
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-2">
      <div className="text-sm" style={{ color: 'var(--dim)' }}>
        {isPastMonth ? (
          snapshotMeta ? (
            <div data-testid="stock-snapshot-saved">
              {MESSAGES.savedAt(formatDateTime(snapshotMeta.on), snapshotMeta.by)}
            </div>
          ) : (
            <div>{MESSAGES.noStockTakeForMonth}</div>
          )
        ) : (
          <>
            {audit?.last_saved_on ? (
              <div data-testid="stock-audit-last-saved">
                {MESSAGES.lastSavedAt(
                  formatDateTime(audit.last_saved_on),
                  audit.last_saved_by,
                )}
              </div>
            ) : null}
            {audit?.last_reset_on ? (
              <div data-testid="stock-audit-last-reset">
                {MESSAGES.lastResetAt(
                  formatDateTime(audit.last_reset_on),
                  audit.last_reset_by,
                )}
              </div>
            ) : null}
            {!audit?.last_saved_on && !audit?.last_reset_on ? (
              <div>{MESSAGES.stockNotSavedOrResetYet}</div>
            ) : null}
          </>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {isPastMonth ? (
          <OutlineButton
            tone="stock"
            onClick={() => window.print()}
            disabled={stock.snapshotLoading || stock.viewRows.length === 0}
            data-testid="stock-print-button"
          >
            <PrintIcon /> Print
          </OutlineButton>
        ) : readOnly ? (
          <>
            <OutlineButton
              tone="stock"
              onClick={() => window.print()}
              data-testid="stock-print-button"
            >
              <PrintIcon /> Print
            </OutlineButton>
            <FilledButton
              tone="stock"
              onClick={() => stock.setReadOnly(false)}
              data-testid="stock-edit-button"
            >
              <PencilIcon /> Edit
            </FilledButton>
            <OutlineButton
              tone="stock"
              onClick={() => stock.setShowResetConfirm(true)}
              disabled={busy || rows.length === 0}
              data-testid="stock-reset-button"
            >
              Reset
            </OutlineButton>
          </>
        ) : (
          <>
            <FilledButton
              tone="stock"
              onClick={() => void stock.save()}
              disabled={!stock.isDirty || busy}
              data-testid="stock-save-button"
            >
              Save
            </FilledButton>
            <OutlineButton
              tone="stock"
              onClick={() => void stock.calculate()}
              disabled={busy || rows.length === 0}
              data-testid="stock-calculate-button"
            >
              <CalculatorIcon /> Calculate stock cost
            </OutlineButton>
            <OutlineButton
              tone="stock"
              onClick={() => stock.setShowResetConfirm(true)}
              disabled={busy || rows.length === 0}
              data-testid="stock-reset-button"
            >
              Reset
            </OutlineButton>
          </>
        )}
      </div>
    </div>
  )
}
