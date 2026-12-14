import { useMemo, useState } from 'react'
import { formatMoney } from '../lib/bom'
import { updateCosts } from '../lib/db'
import type { Item, ItemType } from '../lib/types'
import { slug } from '../lib/testids'
import { ErrorBox, PencilIcon, SaveIcon, tabVars } from './ui'
import { MESSAGES } from '../lib/messages'
import { nextSortState, sortRows, type SortState as GenericSortState } from '../hooks/useSort'

export type SortKey = 'code' | 'cost' | 'category'

export type SortState = GenericSortState<SortKey>

const SORT_FIELDS: Record<ItemType, { key: SortKey; label: string }[]> = {
  raw: [
    { key: 'code', label: 'Code' },
    { key: 'cost', label: 'Cost' },
    { key: 'category', label: 'Category' },
  ],
  semi: [
    { key: 'code', label: 'Code' },
    { key: 'cost', label: 'Cost' },
    { key: 'category', label: 'Category' },
  ],
  finished_goods: [
    { key: 'code', label: 'Code' },
    { key: 'cost', label: 'Cost' },
    { key: 'category', label: 'Category' },
  ],
}

export default function ItemList({
  type,
  items,
  rolledCosts,
  sort,
  onSortChange,
  onOpen,
  displayName,
  onChanged,
}: {
  type: ItemType
  items: Item[]
  rolledCosts: Map<string, number>
  sort: SortState | null
  onSortChange: (next: SortState) => void
  onOpen: (item: Item) => void
  displayName: string
  onChanged?: () => void
}) {
  // The tab's own colours: the text colour for the description beside
  // each code, and the fill + on colours for the category badge.
  const tone = tabVars(type)

  // Bulk cost edit mode, raw materials only. Costs are read-only
  // until the user taps "Bulk edit" in the sort row; then they
  // become editable, and the same button turns into "Save" to
  // apply the bulk edit (Cancel beside it exits without saving).
  // Semi-finished and finished goods have a computed (rolled) cost,
  // so theirs is never editable. Each entry is the exact text typed,
  // so an empty or half-typed value is kept until Save validates it.
  const [editMode, setEditMode] = useState(false)
  const [costEdits, setCostEdits] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const sorted = useMemo(
    () =>
      sortRows(items, sort, (i, key) => {
        switch (key) {
          case 'code':
            return i.name.toLowerCase()
          case 'cost':
            return rolledCosts.get(i.id) ?? i.cost
          case 'category':
            // No category sorts first (empty string).
            return i.category?.toLowerCase() ?? ''
        }
      }),
    [items, sort, rolledCosts],
  )

  // The raw items whose typed cost differs from the saved cost.
  // An edit that ends up equal to the saved cost is not a change.
  const changed = useMemo(() => {
    if (type !== 'raw') return []
    return items.filter((it) => {
      const edited = costEdits[it.id]
      if (edited === undefined) return false
      const n = Number(edited.trim())
      return edited.trim() !== '' && Number.isFinite(n) && n !== it.cost
    })
  }, [items, costEdits, type])

  const toggleSort = (key: SortKey) => {
    onSortChange(nextSortState(sort, key))
  }

  // Save every changed raw cost in one go. Every edited value is
  // validated first, so a bad value blocks the whole save and nothing
  // is written; a value equal to the saved cost is skipped.
  const doSaveCosts = async () => {
    const updates: { id: string; cost: number }[] = []
    for (const it of items) {
      const edited = costEdits[it.id]
      if (edited === undefined) continue
      const raw = edited.trim()
      const n = Number(raw)
      if (raw === '' || !Number.isFinite(n) || n < 0) {
        setError(MESSAGES.costForItemZeroOrMore(it.name))
        return
      }
      if (n !== it.cost) updates.push({ id: it.id, cost: n })
    }
    if (updates.length === 0) {
      setCostEdits({})
      setError(null)
      setEditMode(false)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await updateCosts(updates, displayName)
      setCostEdits({})
      onChanged?.()
      setEditMode(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotSaveCosts)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div data-testid="item-list" className="flex flex-col gap-2">
      {/* Sort controls: desktop screens only, hidden on mobile. */}
      <div className="hidden flex-wrap items-center gap-1 md:flex">
        <span
          className="mr-1 text-xs font-medium"
          style={{ color: 'var(--dim)' }}
        >
          Sort by:
        </span>
        {SORT_FIELDS[type].map((f) => {
          const active = sort?.key === f.key
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => toggleSort(f.key)}
              aria-pressed={active}
              data-testid={`sort-${f.key}`}
              className="cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium hover:opacity-80"
              style={{
                borderColor: active ? tone.text : 'var(--border)',
                color: active ? tone.text : 'var(--dim)',
                background: active ? 'var(--surface)' : 'transparent',
              }}
            >
              {f.label}
              {active ? (sort!.dir === 'asc' ? ' ↑' : ' ↓') : ''}
            </button>
          )
        })}
        {/* Bulk edit, raw materials only. One action button at the
            right end of the sort row: "Bulk edit" enters edit mode
            (costs become inputs), and the same button turns into
            "Save" to apply the bulk edit; Cancel beside it exits
            without saving. It is a filled rectangular action button,
            deliberately unlike the pill-shaped sort buttons. Costs
            stay read-only until Bulk edit is tapped, so nobody edits
            a cost by accident. */}
        {type === 'raw' && !editMode && (
          <button
            type="button"
            onClick={() => setEditMode(true)}
            data-testid="bulk-edit-costs-button"
            className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold shadow-sm hover:opacity-90"
            style={{ background: 'var(--raw)', color: 'var(--raw-on)' }}
          >
            <PencilIcon />
            Bulk edit
          </button>
        )}
        {type === 'raw' && editMode && (
          <>
            <button
              type="button"
              onClick={() => void doSaveCosts()}
              disabled={busy}
              data-testid="save-costs-button"
              className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold shadow-sm hover:opacity-90 disabled:opacity-50"
              style={{ background: 'var(--raw)', color: 'var(--raw-on)' }}
            >
              <SaveIcon />
              {busy
                ? MESSAGES.saving
                : changed.length > 0
                  ? MESSAGES.saveCostsCount(changed.length)
                  : 'Save'}
            </button>
            <button
              type="button"
              onClick={() => {
                setCostEdits({})
                setError(null)
                setEditMode(false)
              }}
              disabled={busy}
              data-testid="cancel-costs-button"
              className="cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
              style={{
                borderColor: 'var(--border)',
                color: 'var(--dim)',
                background: 'transparent',
              }}
            >
              Cancel
            </button>
          </>
        )}
      </div>

      {error && <ErrorBox messages={[error]} />}

      {sorted.length === 0 && (
        <p className="py-8 text-center text-sm" style={{ color: 'var(--dim)' }}>
          {MESSAGES.noItemsYet}
        </p>
      )}

      {sorted.length > 0 && (
        <div
          className="overflow-hidden rounded-xl border"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          {sorted.map((item, idx) => {
            const rolled = rolledCosts.get(item.id) ?? item.cost
            return (
              <div
                key={item.id}
                className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 hover:bg-[var(--surface-muted)]${
                  idx > 0 ? ' border-t' : ''
                }`}
                style={{ borderColor: 'var(--border)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  data-testid={`item-row-${slug(item.name)}`}
                  className="min-w-0 flex-1 cursor-pointer text-left"
                >
                  <div className="flex items-center gap-x-2">
                    {item.category && (
                      <span
                        data-testid={`item-category-${slug(item.name)}`}
                        className="inline-flex h-6 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                        style={{ background: tone.fill, color: tone.on }}
                      >
                        {item.category}
                      </span>
                    )}
                    <span className="shrink-0 font-semibold">{item.name}</span>
                    {item.description && (
                      <span
                        className="min-w-0 truncate text-xs"
                        style={{ color: tone.text }}
                      >
                        {item.description}
                      </span>
                    )}
                  </div>
                </button>
                <div className="shrink-0 text-right">
                  {type === 'raw' && editMode ? (
                    <span className="inline-flex items-center gap-1">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        inputMode="decimal"
                        aria-label={`Unit cost for ${item.name}`}
                        data-testid={`item-cost-${slug(item.name)}`}
                        value={costEdits[item.id] ?? String(item.cost)}
                        onChange={(e) =>
                          setCostEdits((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        className="h-6 min-h-0 w-24 px-2 py-0 text-right text-sm"
                      />
                      <span
                        className="text-xs font-normal"
                        style={{ color: 'var(--dim)' }}
                      >
                        / {item.unit}
                      </span>
                    </span>
                  ) : (
                    <div className="text-sm font-semibold">
                      {formatMoney(rolled)}
                      <span
                        className="ml-1 text-xs font-normal"
                        style={{ color: 'var(--dim)' }}
                      >
                        / {item.unit}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
