import { monthLabel } from '../lib/db'
import { MESSAGES } from '../lib/messages'
import type { Item } from '../lib/types'
import { AlertDialog, ConfirmDialog, EmptyState, PrintHeader, SearchField } from './ui'
import StockTakeTable from './stock-take/StockTakeTable'
import { StockMonthPicker, StockTakeToolbar } from './stock-take/StockTakeToolbar'
import { useStockTake } from './stock-take/useStockTake'

/**
 * Stock Take: semi-finished and finished goods with unit cost and
 * stock input, search + sortable headers, monthly snapshots (last
 * input per month), Calculate saves then shows read-only totals.
 */
export default function StockTake({
  items,
  rolledCosts,
  displayName,
  onChanged,
}: {
  items: Item[]
  rolledCosts: Map<string, number>
  displayName: string
  onChanged?: () => void
}) {
  const stock = useStockTake({ items, rolledCosts, displayName, onChanged })

  return (
    <div className="flex flex-col gap-3">
      <PrintHeader />
      <h2 className="print-only text-lg font-semibold">
        Stock take
        {stock.isPastMonth ? ` — ${monthLabel(stock.selectedMonth)}` : ''}
      </h2>

      <StockMonthPicker stock={stock} />
      <StockTakeToolbar stock={stock} />

      <SearchField
        className="no-print"
        value={stock.query}
        onChange={stock.setQuery}
        placeholder="Search stock take"
        ariaLabel="Search stock take"
        testId="stock-search-input"
        clearTestId="stock-search-clear-button"
      />

      {stock.isPastMonth && stock.snapshotLoading ? (
        <EmptyState className="text-sm">{MESSAGES.loading}</EmptyState>
      ) : stock.viewRows.length === 0 ? (
        <EmptyState className="text-sm">
          {stock.isPastMonth
            ? MESSAGES.noStockTakeRecordedFor(monthLabel(stock.selectedMonth))
            : MESSAGES.noSemiOrFinishedYet}
        </EmptyState>
      ) : stock.displayed.length === 0 ? (
        <EmptyState className="text-sm">{MESSAGES.noItemsMatchTheSearch}</EmptyState>
      ) : (
        <StockTakeTable stock={stock} />
      )}

      <AlertDialog
        open={stock.error !== null}
        title={MESSAGES.cannotSave}
        message={stock.error ?? ''}
        onClose={() => stock.setError(null)}
        testid="stock-save-error-dialog"
      />

      <ConfirmDialog
        open={stock.showResetConfirm}
        title={MESSAGES.resetStockTitle}
        message={MESSAGES.resetStockMessage}
        confirmLabel={MESSAGES.reset}
        busy={stock.busy}
        onConfirm={() => void stock.reset()}
        onCancel={() => stock.setShowResetConfirm(false)}
        testid="stock-reset-dialog"
      />
    </div>
  )
}
