import type { BomLine, FormulaInput, Item, ItemType } from './types'

/**
 * Additional-cost breakdown for a semi-finished or finished good, given its
 * formula cost (per kg). The adjustment % applies to the formula cost only
 * (production and packaging are not included); the total is the formula
 * cost plus production, packaging and the adjustment.
 */
export function additionalCosts(
  item: Pick<Item, 'production_cost' | 'packaging_cost' | 'adjustment_pct'>,
  formulaCost: number,
): {
  production: number
  packaging: number
  formulaCost: number
  adjustment: number
  total: number
} {
  const production = item.production_cost ?? 0
  const packaging = item.packaging_cost ?? 0
  const adjustment = formulaCost * ((item.adjustment_pct ?? 0) / 100)
  return {
    production,
    packaging,
    formulaCost,
    adjustment,
    total: formulaCost + production + packaging + adjustment,
  }
}

/**
 * Rolled unit cost (per kg) for every item. Raw materials have no formula,
 * so their rolled cost is the unit cost entered for them. Semi-finished
 * goods and finished goods have no separate unit cost — their rolled cost
 * is the formula cost per kg plus their additional costs (production +
 * packaging + the adjustment % of the formula cost). The formula cost per
 * kg is the sum over the formula lines of each component's rolled cost ×
 * its composition (its weight as a share of the total formula weight) —
 * not cost × weight, which would give the cost of the whole batch instead
 * of the cost of one kg. Computed recursively with memoisation; cycles
 * cannot exist because the form blocks them, but a visited set guards
 * the computation anyway.
 */
export function computeRolledCosts(
  items: Item[],
  lines: BomLine[],
): Map<string, number> {
  const byId = new Map(items.map((i) => [i.id, i]))
  const linesByItem = new Map<string, BomLine[]>()
  for (const l of lines) {
    const arr = linesByItem.get(l.item_id) ?? []
    arr.push(l)
    linesByItem.set(l.item_id, arr)
  }
  const memo = new Map<string, number>()
  const visit = (id: string, seen: Set<string>): number => {
    if (memo.has(id)) return memo.get(id)!
    if (seen.has(id)) return 0 // cycle guard; should never happen
    const item = byId.get(id)
    if (!item) return 0
    seen.add(id)
    let total = item.type === 'raw' ? item.cost : 0
    if (item.type !== 'raw') {
      const ls = linesByItem.get(id) ?? []
      const totalWeight = ls.reduce((s, l) => s + l.qty, 0)
      let formula = 0
      for (const l of ls) {
        formula += visit(l.component_id, seen) * l.qty
      }
      // Per kg: each component's unit cost × its composition (its
      // share of the total formula weight).
      const formulaPerKg = totalWeight > 0 ? formula / totalWeight : 0
      total = additionalCosts(item, formulaPerKg).total
    }
    seen.delete(id)
    memo.set(id, total)
    return total
  }
  for (const item of items) visit(item.id, new Set())
  return memo
}

/**
 * Would adding `formula` to `itemId` create a circular formula? A cycle
 * exists if any component (transitively) already contains `itemId`.
 */
export function wouldCreateCycle(
  itemId: string | null,
  formula: FormulaInput[],
  lines: BomLine[],
): boolean {
  if (itemId === null) return false // brand-new item has no dependents yet
  const childrenByItem = new Map<string, string[]>()
  for (const l of lines) {
    const arr = childrenByItem.get(l.item_id) ?? []
    arr.push(l.component_id)
    childrenByItem.set(l.item_id, arr)
  }
  const reaches = (from: string): boolean => {
    const seen = new Set<string>()
    const stack = [...(childrenByItem.get(from) ?? [])]
    while (stack.length > 0) {
      const cur = stack.pop()!
      if (cur === itemId) return true
      if (seen.has(cur)) continue
      seen.add(cur)
      stack.push(...(childrenByItem.get(cur) ?? []))
    }
    return false
  }
  return formula.some((f) => f.component_id === itemId || reaches(f.component_id))
}

/** Components an item of `type` may use in its formula. A
 * semi-finished good may be made from raw materials and from other
 * semi-finished goods (never itself, and never anything that would
 * create a cycle — the cycle check guards that separately). */
export function allowedComponentTypes(type: ItemType): ItemType[] {
  if (type === 'semi') return ['raw', 'semi']
  if (type === 'finished_goods') return ['raw', 'semi']
  return []
}

/** Number of formulas each item is used in. */
export function usedInCounts(lines: BomLine[]): Map<string, number> {
  const counts = new Map<string, number>()
  const seenParents = new Map<string, Set<string>>()
  for (const l of lines) {
    const parents = seenParents.get(l.component_id) ?? new Set<string>()
    if (!parents.has(l.item_id)) {
      parents.add(l.item_id)
      seenParents.set(l.component_id, parents)
      counts.set(l.component_id, (counts.get(l.component_id) ?? 0) + 1)
    }
  }
  return counts
}

/** Number of components in each item's formula. */
export function componentCounts(lines: BomLine[]): Map<string, number> {
  const counts = new Map<string, number>()
  for (const l of lines) {
    counts.set(l.item_id, (counts.get(l.item_id) ?? 0) + 1)
  }
  return counts
}

export function formatMoney(n: number): string {
  return `$${n.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

export function formatPercent(n: number): string {
  return `${n.toFixed(1)}%`
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-SG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
