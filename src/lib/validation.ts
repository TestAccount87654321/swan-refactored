import { allowedComponentTypes, wouldCreateCycle } from './bom'
import {
  isValidCategoryCode,
  type BomLine,
  type Item,
  type ItemInput,
} from './types'
import { MESSAGES } from './messages'

/**
 * Shared validation for create, edit and CSV import. Returns an error
 * message, or null when the input is valid.
 */
export function validateItem(
  input: ItemInput,
  items: Item[],
  lines: BomLine[],
  excludeId: string | null,
): string | null {
  if (!input.name.trim()) return MESSAGES.codeRequired
  if (!/^[A-Z0-9]+$/.test(input.name.trim()))
    return MESSAGES.codeCapitalLettersNumbers
  // A code identifies the material, so it cannot be used twice. The check
  // is case-insensitive, so an existing "Red" also blocks a new "RED", and
  // the item being edited is excluded, so keeping its own code still saves.
  const code = input.name.trim().toUpperCase()
  if (
    items.some(
      (i) => i.id !== excludeId && i.name.trim().toUpperCase() === code,
    )
  )
    return MESSAGES.codeAlreadyInUse(code)
  // On create, a category is required; on edit, an existing item keeps
  // its category as-is (it may have none). excludeId is null when
  // creating, the item's id when editing.
  if (
    excludeId === null &&
    (input.category === null ||
      input.category === undefined ||
      input.category === '')
  )
    return MESSAGES.categoryRequired
  if (
    input.category !== null &&
    input.category !== undefined &&
    input.category !== ''
  ) {
    // Categories are not a fixed list: any code in the right format
    // (1–3 capital letters or numbers) is accepted, so a category
    // created by a CSV import can still be edited and saved here.
    if (!isValidCategoryCode(input.category.toUpperCase()))
      return MESSAGES.categoryFormat
  }
  // Only raw materials have a unit cost to enter; semi-finished goods and
  // finished goods get theirs from the formula.
  if (
    input.type === 'raw' &&
    (!Number.isFinite(input.cost) || input.cost < 0)
  )
    return MESSAGES.unitCostZeroOrMore
  // Production and packaging costs are optional (blank means 0) but must
  // never be negative. The adjustment % may be positive or negative.
  if (
    input.type !== 'raw' &&
    (!Number.isFinite(input.production_cost) || input.production_cost < 0)
  )
    return MESSAGES.productionCostZeroOrMore
  if (
    input.type !== 'raw' &&
    (!Number.isFinite(input.packaging_cost) || input.packaging_cost < 0)
  )
    return MESSAGES.packagingCostZeroOrMore
  if (input.type !== 'raw' && !Number.isFinite(input.adjustment_pct))
    return MESSAGES.adjustmentCostMustBeNumber
  if (!Number.isFinite(input.stock_qty) || input.stock_qty < 0)
    return MESSAGES.stockOnHandZeroOrMore
  const allowed = allowedComponentTypes(input.type)
  if (input.type === 'raw') {
    if (input.formula.length > 0) return MESSAGES.rawMaterialsHaveNoFormula
    return null
  }
  if (input.formula.length === 0) {
    return input.type === 'semi'
      ? MESSAGES.semiFormulaRequired
      : MESSAGES.finishedFormulaRequired
  }
  const seen = new Set<string>()
  for (const f of input.formula) {
    if (!f.component_id) return MESSAGES.everyFormulaLineNeedsItem
    if (seen.has(f.component_id)) return MESSAGES.sameItemOnceInFormula
    seen.add(f.component_id)
    if (!Number.isFinite(f.qty) || f.qty <= 0)
      return MESSAGES.everyFormulaQuantityAboveZero
    const comp = items.find((i) => i.id === f.component_id)
    if (!comp) return MESSAGES.selectedItemNoLongerExists
    if (!allowed.includes(comp.type)) {
      return input.type === 'semi'
        ? MESSAGES.semiMadeFrom
        : MESSAGES.finishedMadeFrom
    }
  }
  if (wouldCreateCycle(excludeId, input.formula, lines))
    return MESSAGES.formulaCircular
  return null
}

