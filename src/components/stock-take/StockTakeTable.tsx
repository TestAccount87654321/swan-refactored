import { formatMoney } from '../../lib/bom'
import { MESSAGES } from '../../lib/messages'
import { NumberField } from '../ui'
import type { StockSortKey, useStockTake } from './useStockTake'

type StockTakeState = ReturnType<typeof useStockTake>

/** Stock in kg, up to 3 decimal places, with grouping separators. */
function fmtQty(n: number): string {
  return n.toLocaleString('en-US', { maximumFractionDigits: 3 })
}

const COLUMNS: Array<{
  key: StockSortKey
  label: string
  testId: string
  align: 'left' | 'right'
}> = [
  { key: 'type', label: 'Type', testId: 'stock-sort-type', align: 'left' },
  { key: 'category', label: 'Category', testId: 'stock-sort-category', align: 'left' },
  { key: 'code', label: 'Code', testId: 'stock-sort-code', align: 'left' },
  { key: 'unitCost', label: 'Unit cost', testId: 'stock-sort-unit-cost', align: 'right' },
  { key: 'stock', label: 'Stock (kg)', testId: 'stock-sort-stock', align: 'right' },
  { key: 'totalCost', label: 'Total cost', testId: 'stock-sort-total-cost', align: 'right' },
]

/** Sortable stock-take table; zero-cost lines are hidden in print. */
export default function StockTakeTable({ stock }: { stock: StockTakeState }) {
  const sortArrow = (key: StockSortKey) => {
    if (stock.sort?.key === key) {
      return <span aria-hidden="true">{stock.sort.dir === 'asc' ? ' ▲' : ' ▼'}</span>
    }
    return (
      <span aria-hidden="true" style={{ opacity: 0.45 }}>
        {' ↕'}
      </span>
    )
  }

  return (
    <table className="w-full border-collapse text-sm" data-testid="stock-take-table">
      <thead>
        <tr style={{ color: 'var(--dim)' }}>
          {COLUMNS.map((col) => (
            <th
              key={col.key}
              className={`border-b px-2 py-2 font-medium ${
                col.align === 'right' ? 'text-right' : 'text-left'
              }`}
            >
              <button
                type="button"
                onClick={() => stock.toggleSort(col.key)}
                data-testid={col.testId}
                title={MESSAGES.clickToSort}
                className="cursor-pointer font-medium hover:opacity-80"
                style={{ color: 'inherit' }}
              >
                {col.label}
                {sortArrow(col.key)}
              </button>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {stock.displayed.map((r) => (
          <tr
            key={r.id}
            className={`border-b${r.stockQty * r.unitCost === 0 ? ' print:hidden' : ''}`}
          >
            <td className="px-2 py-2">{r.type === 'semi' ? 'SF' : 'FG'}</td>
            <td className="px-2 py-2">{r.category ?? '—'}</td>
            <td className="px-2 py-2">
              <div className="font-medium">{r.code}</div>
            </td>
            <td className="px-2 py-2 text-right">{formatMoney(r.unitCost)}</td>
            <td className="px-2 py-2 text-right">
              {stock.viewingReadOnly ? (
                fmtQty(r.stockQty)
              ) : (
                <NumberField
                  min="0"
                  step="0.001"
                  value={stock.values[r.id] ?? ''}
                  onChange={(e) =>
                    stock.setValues((prev) => ({ ...prev, [r.id]: e.target.value }))
                  }
                  aria-label={`Stock in kg for ${r.code}`}
                  data-testid={`stock-input-${r.id}`}
                  className="w-28 text-right"
                />
              )}
            </td>
            <td className="px-2 py-2 text-right">
              {stock.viewingReadOnly ? formatMoney(r.stockQty * r.unitCost) : '—'}
            </td>
          </tr>
        ))}
      </tbody>
      {stock.viewingReadOnly && (
        <tfoot>
          <tr>
            <td colSpan={5} className="px-2 py-2 text-right font-semibold">
              Total stock cost
            </td>
            <td
              className="px-2 py-2 text-right font-semibold"
              data-testid="stock-grand-total"
            >
              {formatMoney(stock.grandTotal)}
            </td>
          </tr>
        </tfoot>
      )}
    </table>
  )
}
