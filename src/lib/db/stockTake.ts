import { supabase } from '../../supabaseClient'

/** When the stock take was last saved or last reset, and by whom.
 * All four fields are null until the first save or reset. */
export interface StockTakeAudit {
  last_saved_by: string | null
  last_saved_on: string | null
  last_reset_by: string | null
  last_reset_on: string | null
}

function toStockTakeAudit(
  row: Record<string, unknown> | null,
): StockTakeAudit | null {
  if (!row) return null
  return {
    last_saved_by:
      row.last_saved_by == null ? null : String(row.last_saved_by),
    last_saved_on:
      row.last_saved_on == null ? null : String(row.last_saved_on),
    last_reset_by:
      row.last_reset_by == null ? null : String(row.last_reset_by),
    last_reset_on:
      row.last_reset_on == null ? null : String(row.last_reset_on),
  }
}

export async function fetchStockTakeAudit(): Promise<StockTakeAudit | null> {
  const { data, error } = await supabase
    .from('stock_take_audit')
    .select('*')
    .eq('id', 1)
    .maybeSingle()
  if (error) throw new Error(error.message)
  return toStockTakeAudit(data as Record<string, unknown> | null)
}

/**
 * Save a stock take: set each item's stock to the given amount (and
 * stamp it modified), then record the save in the audit (who, when).
 * Only the items passed in are touched.
 */
export async function saveStockTake(
  updates: { id: string; stock_qty: number }[],
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  await Promise.all(
    updates.map(async (u) => {
      const { error } = await supabase
        .from('items')
        .update({ stock_qty: u.stock_qty, modified_by: by, modified_on: now })
        .eq('id', u.id)
      if (error) throw new Error(error.message)
    }),
  )
  const { error } = await supabase
    .from('stock_take_audit')
    .upsert({ id: 1, last_saved_by: by, last_saved_on: now })
  if (error) throw new Error(error.message)
}

/**
 * Reset a stock take: set every given item's stock to 0 (and stamp it
 * modified), then record the reset in the audit (who, when).
 */
export async function resetStockTake(
  itemIds: string[],
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  await Promise.all(
    itemIds.map(async (id) => {
      const { error } = await supabase
        .from('items')
        .update({ stock_qty: 0, modified_by: by, modified_on: now })
        .eq('id', id)
      if (error) throw new Error(error.message)
    }),
  )
  const { error } = await supabase
    .from('stock_take_audit')
    .upsert({ id: 1, last_reset_by: by, last_reset_on: now })
  if (error) throw new Error(error.message)
}

/** --- Monthly Stock Take history --- */

// The current month as 'YYYY-MM', in Singapore time (UTC+8, no
// daylight saving) — the office's month, not the browser's.

export interface StockTakeMonthlyRow {
  month: string
  item_id: string
  code: string
  type: string
  category: string | null
  stock_qty: number
  unit_cost: number
  saved_by: string
  saved_on: string
}

function toStockTakeMonthlyRow(
  row: Record<string, unknown>,
): StockTakeMonthlyRow {
  return {
    month: String(row.month ?? ''),
    item_id: String(row.item_id ?? ''),
    code: String(row.code ?? ''),
    type: String(row.type ?? 'semi'),
    category:
      row.category == null ? null : String(row.category),
    stock_qty: Number(row.stock_qty ?? 0),
    unit_cost: Number(row.unit_cost ?? 0),
    saved_by: String(row.saved_by ?? 'admin'),
    saved_on: String(row.saved_on ?? ''),
  }
}

// Snapshot the full stock take for a month: one row per item, keyed
// by (month, item_id), so a later save in the same month overwrites
// the earlier one — each month keeps only its last input. The code,
// type and category travel with the row, so a past month reads from
// its own snapshot even if the item is later renamed or deleted.
export async function saveMonthlyStockTake(
  month: string,
  entries: {
    item_id: string
    code: string
    type: string
    category: string | null
    stock_qty: number
    unit_cost: number
  }[],
  displayName: string,
): Promise<void> {
  if (entries.length === 0) return
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const { error } = await supabase.from('stock_take_monthly').upsert(
    entries.map((e) => ({
      month,
      item_id: e.item_id,
      code: e.code,
      type: e.type,
      category: e.category,
      stock_qty: e.stock_qty,
      unit_cost: e.unit_cost,
      saved_by: by,
      saved_on: now,
    })),
    { onConflict: 'month,item_id' },
  )
  if (error) throw new Error(error.message)
}

// Every month that has a snapshot, newest first.
export async function fetchStockTakeMonths(): Promise<string[]> {
  const { data, error } = await supabase
    .from('stock_take_monthly')
    .select('month')
    .order('month', { ascending: false })
  if (error) throw new Error(error.message)
  const months: string[] = []
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const m = String(row.month ?? '')
    if (m !== '' && !months.includes(m)) months.push(m)
  }
  return months
}

// All snapshot rows for one month.
export async function fetchMonthlyStockTake(
  month: string,
): Promise<StockTakeMonthlyRow[]> {
  const { data, error } = await supabase
    .from('stock_take_monthly')
    .select('*')
    .eq('month', month)
  if (error) throw new Error(error.message)
  return ((data ?? []) as Record<string, unknown>[]).map(
    toStockTakeMonthlyRow,
  )
}

/** --- Job Sheet --- */

