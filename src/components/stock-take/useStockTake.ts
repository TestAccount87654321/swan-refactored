import { useEffect, useMemo, useState } from 'react'
import {
  currentMonthSG,
  fetchMonthlyStockTake,
  fetchStockTakeAudit,
  fetchStockTakeMonths,
  resetStockTake,
  saveMonthlyStockTake,
  saveStockTake,
  type StockTakeAudit,
  type StockTakeMonthlyRow,
} from '../../lib/db'
import { MESSAGES } from '../../lib/messages'
import type { Item } from '../../lib/types'
import { nextSortState, sortRows, type SortState } from '../../hooks/useSort'

export type StockSortKey =
  | 'code'
  | 'type'
  | 'category'
  | 'unitCost'
  | 'stock'
  | 'totalCost'

export interface StockViewRow {
  id: string
  code: string
  type: 'semi' | 'finished_goods'
  category: string | null
  stockQty: number
  unitCost: number
}

/**
 * Stock-take state: typed values, audit, monthly snapshots (last
 * input per month), search/sort, save/calculate/reset. Calculate
 * saves first, then switches read-only.
 */
export function useStockTake({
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
  const rows = useMemo(() => {
    const order: Record<string, number> = { semi: 0, finished_goods: 1 }
    return items
      .filter((i) => i.type === 'semi' || i.type === 'finished_goods')
      .sort(
        (a, b) =>
          (order[a.type] ?? 2) - (order[b.type] ?? 2) ||
          a.name.localeCompare(b.name),
      )
  }, [items])

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((i) => [i.id, String(i.stock_qty)])),
  )
  const [audit, setAudit] = useState<StockTakeAudit | null>(null)
  const [readOnly, setReadOnly] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortState<StockSortKey> | null>(null)

  const currentMonth = currentMonthSG()
  const [months, setMonths] = useState<string[]>([])
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const isPastMonth = selectedMonth !== currentMonth
  const [snapshot, setSnapshot] = useState<StockTakeMonthlyRow[] | null>(null)
  const [snapshotLoading, setSnapshotLoading] = useState(false)

  useEffect(() => {
    let cancelled = false
    void fetchStockTakeMonths()
      .then((m) => {
        if (!cancelled) setMonths(m)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!isPastMonth) {
      setSnapshot(null)
      return
    }
    let cancelled = false
    setSnapshotLoading(true)
    void fetchMonthlyStockTake(selectedMonth)
      .then((snapshotRows) => {
        if (!cancelled) setSnapshot(snapshotRows)
      })
      .catch(() => {
        if (!cancelled) setSnapshot([])
      })
      .finally(() => {
        if (!cancelled) setSnapshotLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [selectedMonth, isPastMonth])

  useEffect(() => {
    let cancelled = false
    void fetchStockTakeAudit()
      .then((a) => {
        if (!cancelled) setAudit(a)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const isDirty = rows.some((item) => {
    const raw = (values[item.id] ?? '').trim()
    const n = Number(raw)
    return raw !== '' && Number.isFinite(n) && n !== item.stock_qty
  })

  const viewRows = useMemo((): StockViewRow[] => {
    if (isPastMonth) {
      if (!snapshot) return []
      const order: Record<string, number> = { semi: 0, finished_goods: 1 }
      return snapshot
        .map((s) => ({
          id: s.item_id,
          code: s.code,
          type: (s.type === 'finished_goods'
            ? 'finished_goods'
            : 'semi') as 'semi' | 'finished_goods',
          category: s.category,
          stockQty: s.stock_qty,
          unitCost: s.unit_cost,
        }))
        .sort(
          (a, b) =>
            (order[a.type] ?? 2) - (order[b.type] ?? 2) ||
            a.code.localeCompare(b.code),
        )
    }
    return rows.map((item) => ({
      id: item.id,
      code: item.name,
      type: item.type as 'semi' | 'finished_goods',
      category: item.category,
      stockQty: Number(values[item.id] ?? item.stock_qty) || 0,
      unitCost: rolledCosts.get(item.id) ?? 0,
    }))
  }, [isPastMonth, snapshot, rows, values, rolledCosts])

  const displayed = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = viewRows
    if (q !== '') {
      list = viewRows.filter(
        (r) =>
          r.code.toLowerCase().includes(q) ||
          (r.type === 'semi' ? 'sf' : 'fg').includes(q) ||
          (r.category ?? '').toLowerCase().includes(q),
      )
    }
    return sortRows(list, sort, (r, key) => {
      switch (key) {
        case 'code':
          return r.code
        case 'type':
          return r.type === 'semi' ? 0 : 1
        case 'category':
          return r.category?.toLowerCase() ?? ''
        case 'unitCost':
          return r.unitCost
        case 'stock':
          return r.stockQty
        case 'totalCost':
          return r.stockQty * r.unitCost
      }
    })
  }, [viewRows, query, sort])

  const grandTotal = displayed.reduce(
    (sum, r) => sum + r.stockQty * r.unitCost,
    0,
  )

  const snapshotMeta =
    isPastMonth && snapshot && snapshot.length > 0
      ? { by: snapshot[0].saved_by, on: snapshot[0].saved_on }
      : null

  const toggleSort = (key: StockSortKey) => {
    setSort((prev) => nextSortState(prev, key))
  }

  const snapshotMonth = async (stockById: Record<string, number>) => {
    const entries = rows.map((item) => ({
      item_id: item.id,
      code: item.name,
      type: item.type,
      category: item.category,
      stock_qty: stockById[item.id] ?? item.stock_qty,
      unit_cost: rolledCosts.get(item.id) ?? 0,
    }))
    await saveMonthlyStockTake(currentMonth, entries, displayName)
  }

  const save = async (): Promise<boolean> => {
    for (const item of rows) {
      const raw = (values[item.id] ?? '').trim()
      const n = Number(raw)
      if (raw === '' || !Number.isFinite(n) || n < 0) {
        setError(MESSAGES.stockForItemZeroOrMore(item.name))
        return false
      }
    }
    const changed = rows
      .map((item) => ({ id: item.id, stock_qty: Number(values[item.id]) }))
      .filter((u) => {
        const item = rows.find((r) => r.id === u.id)!
        return u.stock_qty !== item.stock_qty
      })
    if (changed.length === 0) return true
    setBusy(true)
    try {
      await saveStockTake(changed, displayName)
      await snapshotMonth(
        Object.fromEntries(
          rows.map((item) => [item.id, Number(values[item.id] ?? 0)]),
        ),
      )
      setAudit(await fetchStockTakeAudit())
      onChanged?.()
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotSaveStockTake)
      return false
    } finally {
      setBusy(false)
    }
  }

  const calculate = async () => {
    const ok = await save()
    if (ok) setReadOnly(true)
  }

  const reset = async () => {
    setShowResetConfirm(false)
    setBusy(true)
    try {
      await resetStockTake(
        rows.map((i) => i.id),
        displayName,
      )
      await snapshotMonth(Object.fromEntries(rows.map((i) => [i.id, 0])))
      setValues(Object.fromEntries(rows.map((i) => [i.id, '0'])))
      setReadOnly(false)
      setAudit(await fetchStockTakeAudit())
      onChanged?.()
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotResetStockTake)
    } finally {
      setBusy(false)
    }
  }

  const viewingReadOnly = isPastMonth || readOnly

  return {
    rows,
    values,
    setValues,
    audit,
    readOnly,
    setReadOnly,
    showResetConfirm,
    setShowResetConfirm,
    busy,
    error,
    setError,
    query,
    setQuery,
    sort,
    toggleSort,
    currentMonth,
    months,
    selectedMonth,
    setSelectedMonth,
    isPastMonth,
    snapshotLoading,
    isDirty,
    viewRows,
    displayed,
    grandTotal,
    snapshotMeta,
    save,
    calculate,
    reset,
    viewingReadOnly,
  }
}
