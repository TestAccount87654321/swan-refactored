import { useEffect, useMemo, useRef, useState } from 'react'
import { additionalCosts, formatMoney } from '../lib/bom'
import { deleteItem, updateStock } from '../lib/db'
import { TYPE_LABEL, type BomLine, type Item } from '../lib/types'
import {
  AlertDialog,
  AuditCard,
  CloseIconButton,
  ConfirmDialog,
  ErrorBox,
  FilledButton,
  OutlineButton,
  PencilIcon,
  PrintHeader,
  PrintIcon,
  StatTile,
  tabVars,
  TrashIcon,
} from './ui'
import FormulaSection from './item-detail/FormulaSection'
import WhereUsedSection from './item-detail/WhereUsedSection'
import { useCostingEditor } from './item-detail/useCostingEditor'
import { useFormulaCalculator } from './item-detail/useFormulaCalculator'
import { useWhereUsedCalculator } from './item-detail/useWhereUsedCalculator'
import { MESSAGES } from '../lib/messages'
import {
  indexById,
  ownLines as selectOwnLines,
  totalWeight as sumWeight,
  whereUsedLines,
} from '../lib/selectors'

export default function ItemDetail({
  item,
  items,
  lines,
  rolledCosts,
  displayName,
  onBack,
  onEdit,
  onOpenItem,
  onOpenJobSheet,
  onChanged,
}: {
  item: Item
  items: Item[]
  lines: BomLine[]
  rolledCosts: Map<string, number>
  displayName: string
  onBack: () => void
  onEdit: () => void
  onOpenItem: (item: Item) => void
  onOpenJobSheet: () => void
  onChanged: () => void
}) {
  // The stock input shows the actual stock amount (not a quantity to
  // add). It is re-filled whenever a different item is opened, because
  // this component is not re-mounted when navigating between items.
  const [stockInput, setStockInput] = useState(String(item.stock_qty))
  useEffect(() => {
    setStockInput(String(item.stock_qty))
  }, [item.id, item.stock_qty])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deleteAlert, setDeleteAlert] = useState<string | null>(null)
  // Whether this item is used as a component in any formula: such items
  // cannot be deleted, so Delete shows the warning pop-up straight away
  // instead of the confirm pop-up.
  const isUsed = lines.some((l) => l.component_id === item.id)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const byId = useMemo(() => indexById(items), [items])
  const ownLines = useMemo(
    () => selectOwnLines(lines, item.id),
    [lines, item.id],
  )
  const whereUsed = useMemo(
    () => whereUsedLines(lines, item.id),
    [lines, item.id],
  )
  const rolled = rolledCosts.get(item.id) ?? item.cost
  // Total weight of the formula, for each line's Composition %.
  const totalWeight = useMemo(() => sumWeight(ownLines), [ownLines])
  // Formula-only cost per kg (before additional costs), for the
  // breakdown below. Each line contributes its component's unit cost
  // × its composition (its weight as a share of the total formula
  // weight) — not cost × weight, which would give the cost of the
  // whole batch instead of the cost of one kg. The formula is shown,
  // not edited, here: the job sheet is the one place to change it,
  // so the two cannot drift apart.
  const formulaCost = useMemo(() => {
    let sum = 0
    for (const l of ownLines) {
      const comp = byId.get(l.component_id)
      sum += (rolledCosts.get(l.component_id) ?? comp?.cost ?? 0) * l.qty
    }
    return totalWeight > 0 ? sum / totalWeight : 0
  }, [ownLines, rolledCosts, byId, totalWeight])
  const extra = additionalCosts(item, formulaCost)

  const costing = useCostingEditor({
    item,
    formulaCost,
    displayName,
    onChanged,
    setBusy,
  })
  const formulaCalculator = useFormulaCalculator({
    item,
    ownLines,
    byId,
    rolledCosts,
    totalWeight,
    onEnter: () => costing.setEditing(false),
  })
  const whereCalculator = useWhereUsedCalculator({
    item,
    lines,
    whereUsed,
    byId,
    rolledCosts,
    rolled,
  })

  // "Update stock" sets the stock to exactly what is in the input —
  // it does not add to the existing stock. The input already shows the
  // current amount, so editing it and pressing Update (or Enter)
  // replaces the stock with the new number.
  const doUpdateStock = async () => {
    if (stockInput.trim() === '') return
    const qty = Number(stockInput)
    if (!Number.isFinite(qty) || qty < 0) {
      setError(MESSAGES.stockQuantityZeroOrMore)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await updateStock(item.id, qty, displayName)
      setStockInput(String(qty))
      onChanged()
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotUpdateStock)
    } finally {
      setBusy(false)
    }
  }

  const doDelete = async () => {
    setDeleteDialogOpen(false)
    setBusy(true)
    setError(null)
    try {
      await deleteItem(item, lines)
      onBack()
      onChanged()
    } catch (e) {
      // Delete blocked (e.g. the item is used in a formula): warn in a
      // pop-up instead of inline text above the audit box.
      setDeleteAlert(
        e instanceof Error ? e.message : MESSAGES.couldNotDeleteItem,
      )
    } finally {
      setBusy(false)
    }
  }

  // Scroll targets for the tiles below: the Formula section and the
  // Where used section.
  const formulaRef = useRef<HTMLDivElement>(null)
  const whereUsedRef = useRef<HTMLDivElement>(null)
  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  // The tab's own colours, for the description below (matching the
  // description beside the code in the main list).
  const tone = tabVars(item.type)

  return (
    <div className="flex flex-col gap-3">
      <PrintHeader />
      <div className="no-print flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          data-testid="detail-back-button"
          className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80"
          style={{
            borderColor: 'var(--border)',
            color: 'var(--text)',
            background: 'var(--surface)',
          }}
        >
          ← Back
        </button>
        <CloseIconButton onClick={onBack} label="Back" testid="detail-close-button" />
      </div>

      <div
        data-testid="item-detail"
        className="rounded-xl border p-3 sm:p-4"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <div className="flex flex-wrap items-baseline gap-x-2">
          <h2 className="text-xl font-bold">{item.name}</h2>
        </div>
        <p className="mt-1 text-sm" style={{ color: 'var(--dim)' }}>
          {TYPE_LABEL[item.type]}
          {item.description && (
            <>
              {' | '}
              <span style={{ color: tone.text }}>{item.description}</span>
            </>
          )}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {item.type === 'raw' ? (
            <>
              <StatTile label="Category" value={item.category ?? '—'} />
              <StatTile label="Unit cost" value={`${formatMoney(item.cost)} / ${item.unit}`} />
              <StatTile
                label="Used in"
                value={`${whereUsed.length} ${whereUsed.length === 1 ? 'formula' : 'formulas'}`}
                onClick={() => scrollTo(whereUsedRef)}
              />
            </>
          ) : (
            <>
              <StatTile label="Category" value={item.category ?? '—'} />
              <StatTile label="Total cost" value={`${formatMoney(rolled)} / ${item.unit}`} />
              <StatTile
                label="Components used"
                value={`${ownLines.length} ${ownLines.length === 1 ? 'component' : 'components'}`}
                onClick={() => scrollTo(formulaRef)}
              />
              <StatTile
                label="Used in"
                value={`${whereUsed.length} ${whereUsed.length === 1 ? 'formula' : 'formulas'}`}
                onClick={() => scrollTo(whereUsedRef)}
              />
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span
            className="text-sm font-semibold"
            style={{ color: 'var(--dim)' }}
          >
            Stock on hand:
          </span>
          <input
            className="placeholder-sm no-print w-48"
            value={stockInput}
            onChange={(e) => setStockInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void doUpdateStock()
            }}
            placeholder="Stock amount"
            aria-label="Stock on hand in kg"
            inputMode="decimal"
            data-testid="stock-quantity-input"
          />
          <span
            className="text-sm font-semibold"
            style={{ color: 'var(--dim)' }}
          >
            {item.unit}
          </span>
          <FilledButton
            tone={item.type}
            onClick={() => void doUpdateStock()}
            disabled={busy}
            data-testid="update-stock-button"
            className="no-print"
          >
            Update stock
          </FilledButton>
        </div>

        <div className="no-print mt-3 flex justify-end gap-2">
          <OutlineButton tone={item.type} onClick={onEdit} data-testid="edit-details-button">
            <PencilIcon /> Edit details
          </OutlineButton>
          <OutlineButton
            tone={item.type}
            onClick={() => window.print()}
            data-testid="detail-print-button"
          >
            <PrintIcon /> Print
          </OutlineButton>
          <button
            type="button"
            onClick={() => {
              if (isUsed) {
                setDeleteAlert(
                  MESSAGES.cannotDeleteUsedItem(item.name),
                )
              } else {
                setDeleteDialogOpen(true)
              }
            }}
            data-testid="delete-item-button"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80"
            style={{
              borderColor: 'var(--danger)',
              color: 'var(--danger)',
              background: 'transparent',
            }}
          >
            <TrashIcon /> Delete item
          </button>
        </div>
      </div>

      {item.type !== 'raw' && (
        <FormulaSection
          item={item}
          ownLines={ownLines}
          byId={byId}
          rolledCosts={rolledCosts}
          totalWeight={totalWeight}
          formulaCost={formulaCost}
          extra={extra}
          busy={busy}
          sectionRef={formulaRef}
          calculator={formulaCalculator}
          costing={costing}
          onOpenItem={onOpenItem}
          onOpenJobSheet={onOpenJobSheet}
        />
      )}

      <WhereUsedSection
        item={item}
        whereUsed={whereUsed}
        byId={byId}
        rolled={rolled}
        sectionRef={whereUsedRef}
        calculator={whereCalculator}
        onOpenItem={onOpenItem}
      />
      {error && <ErrorBox messages={[error]} />}

      {/* Audit: only here, at the very bottom of the detail view. */}
      <AuditCard
        testId="audit-section"
        createdBy={item.created_by}
        createdOn={item.created_on}
        modifiedBy={item.modified_by}
        modifiedOn={item.modified_on}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        title={MESSAGES.deleteItemTitle(item.name)}
        message={MESSAGES.deleteItemMessage(item.name)}
        confirmLabel={MESSAGES.delete}
        busy={busy}
        onConfirm={() => void doDelete()}
        onCancel={() => setDeleteDialogOpen(false)}
        testid="delete-item-dialog"
      />

      <AlertDialog
        open={deleteAlert !== null}
        title={MESSAGES.cannotDelete}
        message={deleteAlert ?? ''}
        onClose={() => setDeleteAlert(null)}
        testid="delete-alert-dialog"
      />

      <AlertDialog
        open={costing.alert !== null}
        title={MESSAGES.cannotSave}
        message={costing.alert ?? ''}
        onClose={() => costing.setAlert(null)}
        testid="costing-alert-dialog"
      />
    </div>
  )
}
