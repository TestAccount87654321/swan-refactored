import { supabase } from '../../supabaseClient'
import { allowedComponentTypes, wouldCreateCycle } from '../bom'
import {
  TYPE_CATEGORIES,
  isValidCategoryCode,
  type BomLine,
  type Item,
  type ItemType,
  type JobStep,
  type JobStepLine,
} from '../types'
import { MESSAGES } from '../messages'
import { toLine } from './items'

export interface ImportResult {
  inserted: number
  /** Rows whose code already existed and were updated with the file's values. */
  updated?: number
  skipped: number
  errors: string[]
  /** Categories the import met that did not exist yet (created by the import). */
  createdCategories?: string[]
  /** Every row and what will happen to it — set for a dry run (review pop-up). */
  preview?: ImportPreviewRow[]
}

/** --- Stock Take --- */

export interface ImportPreviewRow {
  rowNo: number
  code: string
  type: string
  category: string
  cost: number
  action: 'insert' | 'update' | 'skip'
  reason: string
}

/** Import items from a parsed CSV table. A row whose code already
 * exists updates that item with the file's values (only the columns
 * the file has — the rest of the item is left alone); a new code is
 * inserted. With dryRun set, nothing is written — the result carries
 * a preview of every row instead, for the review pop-up. */
export async function importItems(
  rows: Record<string, string>[],
  headers: string[],
  existing: Item[],
  displayName: string,
  dryRun = false,
): Promise<ImportResult> {
  const result: ImportResult = {
    inserted: 0,
    updated: 0,
    skipped: 0,
    errors: [],
    createdCategories: [],
    preview: [],
  }
  // Categories the file uses that do not exist yet (created by this import).
  const createdCategories = new Set<string>()
  // The code is the only identifier — there is no SKU. Lookups are
  // kept in step with the file, so a row can update an item an
  // earlier row inserted.
  const byName = new Map(
    existing.map((i) => [i.name.trim().toUpperCase(), i]),
  )
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const toInsert: Record<string, unknown>[] = []
  // code -> index in toInsert, for a code this file already introduced.
  const pendingByCode = new Map<string, number>()
  // id -> patch, for a code that already exists in the database.
  const toUpdate = new Map<string, Record<string, unknown>>()
  // Whether the file has a column (headers are lowercased by toTable).
  const has = (col: string) => headers.includes(col)
  const typeLabelFor = (t: ItemType): string =>
    t === 'raw' ? 'Raw' : t === 'semi' ? 'Semi' : 'Finished goods'
  // code -> index in the preview, so a code that appears twice in
  // one file is reviewed once, with the latest row's values.
  const previewByCode = new Map<string, number>()
  rows.forEach((r, idx) => {
    const rowNo = idx + 2
    // Values shown in the review pop-up; filled in as they are worked out.
    let code = ''
    let typeLabel = ''
    let categoryLabel = ''
    let costShown = 0
    const pushPreview = (
      action: 'insert' | 'update' | 'skip',
      reason = '',
    ) => {
      result.preview?.push({
        rowNo,
        code,
        type: typeLabel,
        category: categoryLabel,
        cost: costShown,
        action,
        reason,
      })
    }
    // A code that appears twice in one file is reviewed once, with
    // the latest row's values.
    const updatePreview = (action: 'insert' | 'update') => {
      const idx = previewByCode.get(codeKey)
      if (idx !== undefined && result.preview) {
        const row = result.preview[idx]
        row.type = typeLabel
        row.category = categoryLabel
        row.cost = costShown
        row.action = action
        row.reason = ''
      } else {
        pushPreview(action)
        previewByCode.set(codeKey, (result.preview?.length ?? 1) - 1)
      }
    }
    const skip = (reason: string) => {
      result.errors.push(MESSAGES.rowReason(rowNo, reason))
      result.skipped++
      pushPreview('skip', reason)
    }
    // The code column is "code" in files exported now; older files used
    // "name" for the same column, and those still import.
    const name = ((r.code ?? r.name) ?? '').trim()
    code = name
    // The unit is always kg now — the CSV unit column, if present, is ignored.
    // Category is optional. A category the file uses that does not
    // exist yet is created by the import (it just needs the right
    // format: 1–3 capital letters or numbers), so the row is not
    // rejected for an unknown code.
    const categoryRaw = (r.category ?? '').trim().toUpperCase()
    const category = categoryRaw === '' ? null : categoryRaw
    categoryLabel = category ?? ''
    if (category !== null && !isValidCategoryCode(category)) {
      skip(MESSAGES.importCategoryFormat)
      return
    }
    // The type comes from the type column only — it is never
    // inferred from the category, because the same code can belong
    // to more than one type (e.g. MC is both raw and finished
    // goods). The type column is forgiving about wording — "FG",
    // "finished goods", "finished_goods" and "finished" all mean
    // finished goods; "SF" and "semi-finished" mean semi; "RM" and
    // "raw material" mean raw — case and spaces/hyphens/underscores
    // do not matter.
    const normalizeType = (v: string): ItemType | null => {
      const key = v.trim().toLowerCase().replace(/[\s_-]+/g, '')
      if (['raw', 'rawmaterial', 'rawmaterials', 'rm'].includes(key))
        return 'raw'
      if (
        ['semi', 'semifinished', 'semifinishedgood', 'semifinishedgoods', 'sf'].includes(key)
      )
        return 'semi'
      if (['finished', 'finishedgood', 'finishedgoods', 'fg'].includes(key))
        return 'finished_goods'
      return null
    }
    const type = normalizeType(r.type ?? '')
    if (type === null) {
      skip(
        MESSAGES.importTypeRequired,
      )
      return
    }
    typeLabel = typeLabelFor(type)
    if (!name) {
      skip(MESSAGES.importCodeRequired)
      return
    }
    // The code is the match key: an existing code updates that item,
    // a new code is inserted. A code this file already introduced is
    // merged into its pending insert (the latest row wins). An sku
    // column in the file, if present, is ignored — there is no SKU.
    const codeKey = name.toUpperCase()
    const existingItem = byName.get(codeKey)
    const pendingIdx = pendingByCode.get(codeKey)
    if (
      category !== null &&
      !TYPE_CATEGORIES[type].includes(category) &&
      !existing.some((i) => i.type === type && i.category === category)
    ) {
      createdCategories.add(category)
    }
    // Cost is only entered for raw materials; semi-finished goods and finished
    // goods get theirs from the formula, so a blank cost means 0.
    const cost = type === 'raw' ? Number(r.cost ?? 0) : 0
    // Production and packaging costs are optional for semi-finished goods
    // and finished goods (blank means 0); raw materials do not use them.
    // An old CSV's additional_cost column, when present, counts as
    // production cost.
    const productionRaw = (r.production_cost ?? '').trim()
    const productionCost =
      type === 'raw'
        ? 0
        : productionRaw === ''
          ? Number((r.additional_cost ?? '').trim() || 0)
          : Number(productionRaw)
    const packagingCost =
      type === 'raw' ? 0 : Number((r.packaging_cost ?? '').trim() || 0)
    const adjustmentPct =
      type === 'raw' ? 0 : Number((r.adjustment_pct ?? '').trim() || 0)
    const stock = Number(r.stock_qty ?? 0)
    costShown = cost
    if (
      !Number.isFinite(cost) ||
      cost < 0 ||
      !Number.isFinite(productionCost) ||
      productionCost < 0 ||
      !Number.isFinite(packagingCost) ||
      packagingCost < 0 ||
      !Number.isFinite(adjustmentPct) ||
      !Number.isFinite(stock) ||
      stock < 0
    ) {
      skip(
        MESSAGES.importCostsInvalid,
      )
      return
    }
    // The values this row carries, only for the columns the file
    // has — anything the file does not say is left as it is.
    const patch: Record<string, unknown> = {
      type,
      ...(has('description')
        ? { description: (r.description ?? '').trim() }
        : {}),
      ...(has('category') ? { category } : {}),
      ...(has('cost') ? { cost } : {}),
      ...(has('production_cost') || has('additional_cost')
        ? { production_cost: productionCost }
        : {}),
      ...(has('packaging_cost')
        ? { packaging_cost: packagingCost }
        : {}),
      ...(has('adjustment_pct')
        ? { adjustment_pct: adjustmentPct }
        : {}),
      ...(has('stock_qty') ? { stock_qty: stock } : {}),
    }
    if (existingItem) {
      // The code already exists: the file's values replace the
      // item's, for the columns the file has.
      const prev = toUpdate.get(existingItem.id) ?? {}
      toUpdate.set(existingItem.id, {
        ...prev,
        ...patch,
        modified_by: by,
        modified_on: now,
      })
      updatePreview('update')
    } else if (pendingIdx !== undefined) {
      // The code was introduced earlier in this file: the latest
      // row wins, merged into the pending insert.
      const pending = toInsert[pendingIdx]
      Object.assign(pending, patch, {
        modified_by: by,
        modified_on: now,
      })
      updatePreview('insert')
    } else {
      // A new code: insert, with defaults for the columns the file
      // does not have.
      const rec: Record<string, unknown> = {
        id: crypto.randomUUID(),
        name,
        description: (r.description ?? '').trim(),
        type,
        unit: 'kg',
        category,
        cost,
        production_cost: productionCost,
        packaging_cost: packagingCost,
        adjustment_pct: adjustmentPct,
        stock_qty: stock,
        created_by: by,
        created_on: now,
        modified_by: by,
        modified_on: now,
      }
      pendingByCode.set(codeKey, toInsert.length)
      toInsert.push(rec)
      byName.set(codeKey, rec as unknown as Item)
      updatePreview('insert')
    }
  })
  result.inserted = toInsert.length
  result.updated = toUpdate.size
  result.createdCategories = [...createdCategories].sort()
  // A dry run only previews — nothing is written to the database.
  if (dryRun) return result
  if (toInsert.length > 0) {
    const { error } = await supabase.from('items').insert(toInsert)
    if (error) throw new Error(error.message)
  }
  for (const [id, patch] of toUpdate) {
    const { error } = await supabase.from('items').update(patch).eq('id', id)
    if (error) throw new Error(error.message)
  }
  return result
}

/** Import formula lines from a parsed CSV table (parent_code, component_code, qty).
 * The older parent_sku / component_sku column names are still accepted, but
 * the value is read as a code — there is no SKU. */
export async function importLines(
  rows: Record<string, string>[],
  items: Item[],
  lines: BomLine[],
  displayName: string,
): Promise<ImportResult> {
  const result: ImportResult = { inserted: 0, skipped: 0, errors: [] }
  const byCode = new Map(items.map((i) => [i.name.trim().toUpperCase(), i]))
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  // Work on a growing copy so cycle checks see lines imported in this batch.
  const workingLines: BomLine[] = [...lines]
  const toInsert: Record<string, unknown>[] = []
  rows.forEach((r, idx) => {
    const rowNo = idx + 2
    const parent = byCode.get(
      ((r.parent_code ?? r.parent_sku) ?? '').trim().toUpperCase(),
    )
    const comp = byCode.get(
      ((r.component_code ?? r.component_sku) ?? '').trim().toUpperCase(),
    )
    const qty = Number(r.qty ?? 0)
    if (!parent || !comp) {
      result.errors.push(MESSAGES.rowUnknownCode(rowNo))
      result.skipped++
      return
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      result.errors.push(MESSAGES.rowQtyAboveZero(rowNo))
      result.skipped++
      return
    }
    if (parent.type === 'raw') {
      result.errors.push(MESSAGES.rowRawMaterialsHaveNoFormula(rowNo))
      result.skipped++
      return
    }
    const allowed = allowedComponentTypes(parent.type)
    if (!allowed.includes(comp.type)) {
      result.errors.push(
        MESSAGES.rowWrongItemType(rowNo, parent.name, comp.name),
      )
      result.skipped++
      return
    }
    if (
      workingLines.some(
        (l) => l.item_id === parent.id && l.component_id === comp.id,
      )
    ) {
      result.errors.push(
        MESSAGES.rowAlreadyInFormula(rowNo, comp.name, parent.name),
      )
      result.skipped++
      return
    }
    if (wouldCreateCycle(parent.id, [{ component_id: comp.id, qty }], workingLines)) {
      result.errors.push(
        MESSAGES.rowCircularFormula(rowNo, comp.name, parent.name),
      )
      result.skipped++
      return
    }
    const rec: Record<string, unknown> = {
      id: crypto.randomUUID(),
      item_id: parent.id,
      component_id: comp.id,
      qty,
      created_by: by,
      created_on: now,
      modified_by: by,
      modified_on: now,
    }
    toInsert.push(rec)
    workingLines.push(toLine(rec))
  })
  if (toInsert.length > 0) {
    const { error } = await supabase.from('bom_lines').insert(toInsert)
    if (error) throw new Error(error.message)
    result.inserted = toInsert.length
  }
  return result
}

export interface BackupData {
  exported_on: string
  items: Item[]
  bom_lines: BomLine[]
  // Job sheets. Optional so backups taken before this was added
  // (items and formulas only) still restore.
  job_steps?: JobStep[]
  job_step_lines?: JobStepLine[]
}

/** Guarded restore: replaces ALL data with the backup contents. */
export async function restoreBackup(
  data: BackupData,
  displayName: string,
): Promise<void> {
  const by = displayName || 'admin'
  const now = new Date().toISOString()
  const jobSteps = data.job_steps ?? []
  const jobStepLines = data.job_step_lines ?? []
  // Delete child rows first: job sheet lines reference steps, and
  // steps and formula lines reference items.
  const { error: delStepLines } = await supabase
    .from('job_step_lines')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')
  if (delStepLines) throw new Error(delStepLines.message)
  const { error: delSteps } = await supabase
    .from('job_steps')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')
  if (delSteps) throw new Error(delSteps.message)
  const { error: delLines } = await supabase
    .from('bom_lines')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')
  if (delLines) throw new Error(delLines.message)
  const { error: delItems } = await supabase
    .from('items')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000')
  if (delItems) throw new Error(delItems.message)
  if (data.items.length > 0) {
    const { error } = await supabase.from('items').insert(
      data.items.map((i) => {
        const raw = i as unknown as Record<string, unknown>
        // Old backups carry a single additional_cost column and a
        // selling_price column, which no longer exist; drop them so the
        // insert does not fail.
        const {
          additional_cost: _legacyAdditional,
          selling_price: _legacyPrice,
          ...rest
        } = raw
        void _legacyAdditional
        void _legacyPrice
        return {
          ...rest,
          // Legacy value 'finished' (from backups taken before the rename
          // to 'finished goods') is stored as 'finished_goods'.
          type:
            (raw.type as string) === 'finished' ? 'finished_goods' : raw.type,
          // The unit is always kg now; older backups may carry Litre/pcs.
          unit: 'kg',
          // An old backup's additional_cost counts as production cost, so
          // restored totals do not change.
          production_cost: Number(
            raw.production_cost ?? raw.additional_cost ?? 0,
          ),
          packaging_cost: Number(raw.packaging_cost ?? 0),
          adjustment_pct: Number(raw.adjustment_pct ?? 0),
          modified_by: by,
          modified_on: now,
        }
      }),
    )
    if (error) throw new Error(error.message)
  }
  if (data.bom_lines.length > 0) {
    const { error } = await supabase.from('bom_lines').insert(
      data.bom_lines.map((l) => ({
        ...l,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (error) throw new Error(error.message)
  }
  // Job sheets are restored after the items they belong to (steps
  // reference items, lines reference steps and items).
  if (jobSteps.length > 0) {
    const { error } = await supabase.from('job_steps').insert(
      jobSteps.map((s) => ({
        ...s,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (error) throw new Error(error.message)
  }
  if (jobStepLines.length > 0) {
    const { error } = await supabase.from('job_step_lines').insert(
      jobStepLines.map((l) => ({
        ...l,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (error) throw new Error(error.message)
  }
}
