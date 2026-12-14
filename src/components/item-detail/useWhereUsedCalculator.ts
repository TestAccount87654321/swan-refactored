import { useEffect, useMemo, useState } from 'react'
import { parsePreview, previewInputValue } from '../../lib/preview'
import type { BomLine, Item } from '../../lib/types'

export interface WhereUsedPreviewRow {
  line: BomLine
  parent: Item
  composition: number
  currentTotal: number
  previewTotal: number
  change: number
}

/**
 * Where Used calculator: one preview unit cost for the item, direct
 * parents only, sorted by biggest change. Never saved; discarded on
 * exit or item change.
 */
export function useWhereUsedCalculator({
  item,
  lines,
  whereUsed,
  byId,
  rolledCosts,
  rolled,
}: {
  item: Item
  lines: BomLine[]
  whereUsed: BomLine[]
  byId: Map<string, Item>
  rolledCosts: Map<string, number>
  rolled: number
}) {
  const [active, setActive] = useState(false)
  const [previewCost, setPreviewCost] = useState('')

  useEffect(() => {
    setActive(false)
    setPreviewCost('')
  }, [item.id])

  const enter = () => {
    setPreviewCost(previewInputValue(rolled))
    setActive(true)
  }

  const exit = () => {
    setActive(false)
    setPreviewCost('')
  }

  const previewUnitCost = parsePreview(previewCost, rolled, 0)

  const previewRows = useMemo<WhereUsedPreviewRow[]>(() => {
    const rows = whereUsed.flatMap((l) => {
      const parent = byId.get(l.item_id)
      if (!parent) return []
      const parentTotalWeight = lines
        .filter((line) => line.item_id === parent.id)
        .reduce((sum, line) => sum + line.qty, 0)
      const composition =
        parentTotalWeight > 0 ? l.qty / parentTotalWeight : 0
      const currentTotal = rolledCosts.get(parent.id) ?? parent.cost
      const change =
        (previewUnitCost - rolled) *
        composition *
        (1 + (parent.adjustment_pct ?? 0) / 100)
      return [
        {
          line: l,
          parent,
          composition,
          currentTotal,
          previewTotal: currentTotal + change,
          change,
        },
      ]
    })
    return rows.sort((a, b) => Math.abs(b.change) - Math.abs(a.change))
  }, [whereUsed, byId, lines, rolledCosts, previewUnitCost, rolled])

  return {
    active,
    previewCost,
    setPreviewCost,
    enter,
    exit,
    previewUnitCost,
    previewRows,
  }
}
