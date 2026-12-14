import { formatMoney } from '../../lib/bom'
import type { Item } from '../../lib/types'
import { FilledButton, NumberField, OutlineButton, SaveIcon } from '../ui'
import type { useCostingEditor } from './useCostingEditor'

/** Additional-cost editor shown inside the Formula section. */
export default function CostingEditor({
  item,
  busy,
  costing,
}: {
  item: Item
  busy: boolean
  costing: ReturnType<typeof useCostingEditor>
}) {
  if (!costing.editing) return null
  return (
    <div
      data-testid="costing-editor"
      className="mt-3 flex flex-col gap-3 rounded-xl border p-3"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="text-sm font-medium">Additional cost</div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-sm font-medium">
          Production cost
          <NumberField
            min="0"
            value={costing.production}
            onChange={(e) => costing.setProduction(e.target.value)}
            placeholder="0.00"
            data-testid="costing-production-cost"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Packaging cost
          <NumberField
            min="0"
            value={costing.packaging}
            onChange={(e) => costing.setPackaging(e.target.value)}
            placeholder="0.00"
            data-testid="costing-packaging-cost"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Adjustment cost %
          <NumberField
            value={costing.adjustment}
            onChange={(e) => costing.setAdjustment(e.target.value)}
            placeholder="0"
            data-testid="costing-adjustment-pct"
          />
          <span className="text-xs font-normal" style={{ color: 'var(--dim)' }}>
            Adjustment: {formatMoney(costing.preview.adjustment)} (
            {Number(costing.adjustment) || 0}% of the formula cost{' '}
            {formatMoney(costing.preview.formulaCost)})
          </span>
        </label>
      </div>
      <div className="flex justify-end gap-2">
        <OutlineButton
          tone={item.type}
          onClick={() => costing.setEditing(false)}
          disabled={busy}
          data-testid="costing-cancel-button"
          className="no-print"
        >
          Cancel
        </OutlineButton>
        <FilledButton
          tone={item.type}
          onClick={() => void costing.save()}
          disabled={busy}
          data-testid="costing-save-button"
          className="no-print"
        >
          <SaveIcon /> Save costing
        </FilledButton>
      </div>
    </div>
  )
}
