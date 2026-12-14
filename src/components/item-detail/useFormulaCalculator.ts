import { useEffect, useMemo, useState } from 'react'
import { additionalCosts } from '../../lib/bom'
import { parsePreview, previewInputValue } from '../../lib/preview'
import type { BomLine, Item } from '../../lib/types'

/**
 * Formula calculator: temporary preview unit costs per component plus
 * preview production/packaging/adjustment. Never saved; discarded on
 * exit or item change.
 */
export function useFormulaCalculator({
  item,
  ownLines,
  byId,
  rolledCosts,
  totalWeight,
  onEnter,
}: {
  item: Item
  ownLines: BomLine[]
  byId: Map<string, Item>
  rolledCosts: Map<string, number>
  totalWeight: number
  onEnter?: () => void
}) {
  const [active, setActive] = useState(false)
  const [previewCosts, setPreviewCosts] = useState<Record<string, string>>({})
  const [previewProduction, setPreviewProduction] = useState('')
  const [previewPackaging, setPreviewPackaging] = useState('')
  const [previewAdjustment, setPreviewAdjustment] = useState('')

  useEffect(() => {
    setActive(false)
    setPreviewCosts({})
    setPreviewProduction('')
    setPreviewPackaging('')
    setPreviewAdjustment('')
  }, [item.id])

  const reset = () => {
    const costs: Record<string, string> = {}
    for (const l of ownLines) {
      const comp = byId.get(l.component_id)
      costs[l.component_id] = previewInputValue(
        rolledCosts.get(l.component_id) ?? comp?.cost ?? 0,
      )
    }
    setPreviewCosts(costs)
    setPreviewProduction(previewInputValue(item.production_cost ?? 0))
    setPreviewPackaging(previewInputValue(item.packaging_cost ?? 0))
    setPreviewAdjustment(previewInputValue(item.adjustment_pct ?? 0))
  }

  const enter = () => {
    onEnter?.()
    reset()
    setActive(true)
  }

  const exit = () => {
    setActive(false)
    setPreviewCosts({})
    setPreviewProduction('')
    setPreviewPackaging('')
    setPreviewAdjustment('')
  }

  const previewUnitCost = (componentId: string, current: number) =>
    parsePreview(previewCosts[componentId] ?? '', current, 0)

  const previewFormulaCost = useMemo(() => {
    let sum = 0
    for (const l of ownLines) {
      const comp = byId.get(l.component_id)
      const current = rolledCosts.get(l.component_id) ?? comp?.cost ?? 0
      sum += previewUnitCost(l.component_id, current) * l.qty
    }
    return totalWeight > 0 ? sum / totalWeight : 0
    // previewUnitCost reads previewCosts, listed explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ownLines, byId, rolledCosts, totalWeight, previewCosts])

  const previewExtra = additionalCosts(
    {
      production_cost: parsePreview(
        previewProduction,
        item.production_cost ?? 0,
        0,
      ),
      packaging_cost: parsePreview(
        previewPackaging,
        item.packaging_cost ?? 0,
        0,
      ),
      adjustment_pct: parsePreview(
        previewAdjustment,
        item.adjustment_pct ?? 0,
      ),
    },
    previewFormulaCost,
  )

  return {
    active,
    previewCosts,
    setPreviewCosts,
    previewProduction,
    setPreviewProduction,
    previewPackaging,
    setPreviewPackaging,
    previewAdjustment,
    setPreviewAdjustment,
    reset,
    enter,
    exit,
    previewUnitCost,
    previewFormulaCost,
    previewExtra,
  }
}
