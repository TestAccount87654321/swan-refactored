export type ItemType = 'raw' | 'semi' | 'finished_goods'

export interface Item {
  id: string
  /** The code is the item's only identifier — there is no SKU. */
  name: string
  description: string
  type: ItemType
  /** The unit is always kg. */
  unit: 'kg'
  /** Category code for this item's type, or null when not set. See TYPE_CATEGORIES. */
  category: string | null
  /** Unit cost entered for raw materials; always 0 for semi-finished goods
   * and finished goods, whose cost comes from their formula. Rolled cost is
   * computed. */
  cost: number
  /** Additional-cost breakdown for semi-finished goods and finished goods.
   * All three are per kg and always 0 for raw materials. Blank in the form
   * means 0. The total (rolled) cost is the formula cost plus production
   * and packaging, plus the adjustment % of the formula cost. */
  production_cost: number
  packaging_cost: number
  /** Adjustment % of the subtotal (formula + production + packaging). May be
   * negative. */
  adjustment_pct: number
  stock_qty: number
  created_by: string
  created_on: string
  modified_by: string
  modified_on: string
}

export interface BomLine {
  id: string
  item_id: string
  component_id: string
  qty: number
  created_by: string
  created_on: string
  modified_by: string
  modified_on: string
}

/** One formula line as edited in the create/edit form. */
export interface FormulaInput {
  component_id: string
  qty: number
}

/** One box on a job sheet: a production step with a table of components
 * to weigh. A step belongs to one semi-finished or finished good
 * (`item_id`); steps are ordered by creation and the label ("Step 1",
 * "Step 2", ...) is derived from that order within the item. */
export interface JobStep {
  id: string
  item_id: string
  created_by: string
  created_on: string
  modified_by: string
  modified_on: string
}

/** One row in a job step's table: a component to weigh (a raw material or
 * a semi-finished good) and its weight in kg, up to 3 decimal places,
 * plus an optional free-text remark. */
export interface JobStepLine {
  id: string
  step_id: string
  component_id: string
  weight: number
  remarks: string | null
  created_by: string
  created_on: string
  modified_by: string
  modified_on: string
}

export interface ItemInput {
  name: string
  description: string
  type: ItemType
  unit: 'kg'
  category: string | null
  cost: number
  production_cost: number
  packaging_cost: number
  adjustment_pct: number
  stock_qty: number
  formula: FormulaInput[]
}

export const TYPE_LABEL: Record<ItemType, string> = {
  raw: 'Raw material',
  semi: 'Semi-finished good',
  finished_goods: 'Finished good',
}

export const TYPE_LABEL_PLURAL: Record<ItemType, string> = {
  raw: 'Raw materials',
  semi: 'Semi-finished goods',
  finished_goods: 'Finished goods',
}

/** Category codes each item type may use. Category is optional; blank means unset. */
export const TYPE_CATEGORIES: Record<ItemType, string[]> = {
  raw: ['A', 'R', 'S', 'P'],
  semi: ['WC', 'WV', 'D', 'HC', 'HD', 'HB'],
  finished_goods: ['AGO', 'WBW', 'AQT', 'DS', 'BP', 'DP'],
}

/**
 * A category code is 1–3 capital letters or numbers, so it fits the
 * badge. Categories are not a fixed list any more: the CSV import
 * creates one when it meets a code that does not exist yet, and the
 * form offers the standard codes plus any already in use.
 */
export function isValidCategoryCode(code: string): boolean {
  return /^[A-Z0-9]{1,3}$/.test(code)
}
