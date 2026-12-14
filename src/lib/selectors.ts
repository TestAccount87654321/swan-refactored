import type { BomLine } from './types'

/** Shared lookups over items and formula lines. */

export function indexById<T extends { id: string }>(
  rows: T[],
): Map<string, T> {
  return new Map(rows.map((r) => [r.id, r]))
}

export function linesByItem(lines: BomLine[]): Map<string, BomLine[]> {
  const map = new Map<string, BomLine[]>()
  for (const l of lines) {
    const arr = map.get(l.item_id) ?? []
    arr.push(l)
    map.set(l.item_id, arr)
  }
  return map
}

export function ownLines(lines: BomLine[], itemId: string): BomLine[] {
  return lines.filter((l) => l.item_id === itemId)
}

export function whereUsedLines(lines: BomLine[], itemId: string): BomLine[] {
  return lines.filter((l) => l.component_id === itemId)
}

export function totalWeight(lines: BomLine[]): number {
  return lines.reduce((sum, l) => sum + l.qty, 0)
}

