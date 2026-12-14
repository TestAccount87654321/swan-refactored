import { supabase } from '../../supabaseClient'
import type { BomLine, Item, ItemInput, ItemType } from '../types'
import { MESSAGES } from '../messages'

export interface FetchResult {
  items: Item[]
  lines: BomLine[]
}

export function toItem(row: Record<string, unknown>): Item {
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description ?? ''),
    type: row.type as ItemType,
    unit: 'kg',
    category:
      row.category === null || row.category === undefined
        ? null
        : String(row.category),
    cost: Number(row.cost ?? 0),
    production_cost: Number(row.production_cost ?? 0),
    packaging_cost: Number(row.packaging_cost ?? 0),
    adjustment_pct: Number(row.adjustment_pct ?? 0),
    stock_qty: Number(row.stock_qty ?? 0),
    created_by: String(row.created_by ?? 'admin'),
    created_on: String(row.created_on ?? ''),
    modified_by: String(row.modified_by ?? 'admin'),
    modified_on: String(row.modified_on ?? ''),
  }
}

export function toLine(row: Record<string, unknown>): BomLine {
  return {
    id: String(row.id),
    item_id: String(row.item_id),
    component_id: String(row.component_id),
    qty: Number(row.qty ?? 0),
    created_by: String(row.created_by ?? 'admin'),
    created_on: String(row.created_on ?? ''),
    modified_by: String(row.modified_by ?? 'admin'),
    modified_on: String(row.modified_on ?? ''),
  }
}

export async function fetchAll(): Promise<FetchResult> {
  const [itemsRes, linesRes] = await Promise.all([
    supabase.from('items').select('*').order('name', { ascending: true }),
    supabase.from('bom_lines').select('*'),
  ])
  if (itemsRes.error) throw new Error(itemsRes.error.message)
  if (linesRes.error) throw new Error(linesRes.error.message)
  return {
    items: (itemsRes.data as Record<string, unknown>[]).map(toItem),
    lines: (linesRes.data as Record<string, unknown>[]).map(toLine),
  }
}


export async function createItem(
  input: ItemInput,
  displayName: string,
): Promise<Item> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const id = crypto.randomUUID()
  const { error } = await supabase.from('items').insert({
    id,
    name: input.name.trim(),
    description: input.description.trim(),
    type: input.type,
    unit: 'kg',
    category: input.category,
    // Semi-finished goods and finished goods have no separate unit cost —
    // theirs comes from the formula, so always store 0.
    cost: input.type === 'raw' ? input.cost : 0,
    // Optional additional costs, added to the formula cost. Raw materials
    // do not use them.
    production_cost: input.type === 'raw' ? 0 : (input.production_cost || 0),
    packaging_cost: input.type === 'raw' ? 0 : (input.packaging_cost || 0),
    adjustment_pct: input.type === 'raw' ? 0 : (input.adjustment_pct || 0),
    stock_qty: input.stock_qty,
    created_by: by,
    created_on: now,
    modified_by: by,
    modified_on: now,
  })
  if (error) throw new Error(error.message)
  if (input.formula.length > 0) {
    const { error: lineError } = await supabase.from('bom_lines').insert(
      input.formula.map((f) => ({
        id: crypto.randomUUID(),
        item_id: id,
        component_id: f.component_id,
        qty: f.qty,
        created_by: by,
        created_on: now,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (lineError) throw new Error(lineError.message)
  }
  const { data } = await supabase
    .from('items')
    .select('*')
    .eq('id', id)
    .single()
  return toItem(data as Record<string, unknown>)
}

export async function updateItem(
  id: string,
  input: ItemInput,
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const { error } = await supabase
    .from('items')
    .update({
      name: input.name.trim(),
      description: input.description.trim(),
      unit: 'kg',
      category: input.category,
      // Semi-finished goods and finished goods have no separate unit cost.
      cost: input.type === 'raw' ? input.cost : 0,
      production_cost: input.type === 'raw' ? 0 : (input.production_cost || 0),
      packaging_cost: input.type === 'raw' ? 0 : (input.packaging_cost || 0),
      adjustment_pct: input.type === 'raw' ? 0 : (input.adjustment_pct || 0),
      stock_qty: input.stock_qty,
      modified_by: by,
      modified_on: now,
    })
    .eq('id', id)
  if (error) throw new Error(error.message)
  const { error: delError } = await supabase
    .from('bom_lines')
    .delete()
    .eq('item_id', id)
  if (delError) throw new Error(delError.message)
  if (input.formula.length > 0) {
    const { error: lineError } = await supabase.from('bom_lines').insert(
      input.formula.map((f) => ({
        id: crypto.randomUUID(),
        item_id: id,
        component_id: f.component_id,
        qty: f.qty,
        created_by: by,
        created_on: now,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (lineError) throw new Error(lineError.message)
  }
}

// Bulk-update the unit cost of raw materials, for the in-place cost
// edit on the Raw materials list. Only the cost column changes (plus
// the audit stamp); the formula and everything else are untouched.
// The type guard keeps a semi-finished or finished good's computed
// cost from ever being overwritten by mistake.
export async function updateCosts(
  changes: { id: string; cost: number }[],
  displayName: string,
): Promise<void> {
  if (changes.length === 0) return
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  for (const c of changes) {
    const { error } = await supabase
      .from('items')
      .update({ cost: c.cost, modified_by: by, modified_on: now })
      .eq('id', c.id)
      .eq('type', 'raw')
    if (error) throw new Error(error.message)
  }
}

/** Delete an item. Blocked when any formula uses it. */
export async function deleteItem(
  item: Item,
  lines: BomLine[],
): Promise<void> {
  const usedIn = lines.some((l) => l.component_id === item.id)
  if (usedIn)
    throw new Error(
      MESSAGES.cannotDeleteUsedItem(item.name),
    )
  const { error: lineError } = await supabase
    .from('bom_lines')
    .delete()
    .eq('item_id', item.id)
  if (lineError) throw new Error(lineError.message)
  const { error } = await supabase.from('items').delete().eq('id', item.id)
  if (error) throw new Error(error.message)
}

export async function updateStock(
  id: string,
  stockQty: number,
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const { error } = await supabase
    .from('items')
    .update({
      stock_qty: stockQty,
      modified_by: displayName || 'admin',
      modified_on: now,
    })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/**
 * Update only an item's additional costing (production cost, packaging
 * cost, adjustment %). Used by the detail view's Edit costing button;
 * it touches nothing else (not the formula, not the stock).
 */
export async function updateCosting(
  id: string,
  input: {
    production_cost: number
    packaging_cost: number
    adjustment_pct: number
  },
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const { error } = await supabase
    .from('items')
    .update({
      production_cost: input.production_cost || 0,
      packaging_cost: input.packaging_cost || 0,
      adjustment_pct: input.adjustment_pct || 0,
      modified_by: displayName || 'admin',
      modified_on: now,
    })
    .eq('id', id)
  if (error) throw new Error(error.message)
}

/**
 * Replace an item's whole formula with the given lines (delete all its
 * formula lines, then insert the new ones). Used when a job sheet is
 * saved: the job sheet sets the formula, so the formula follows the
 * sheet. The item's modified stamp is updated too.
 */
