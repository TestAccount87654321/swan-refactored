import { useState } from 'react'
import { additionalCosts } from '../../lib/bom'
import { updateCosting } from '../../lib/db'
import { MESSAGES } from '../../lib/messages'
import type { Item } from '../../lib/types'

/** Additional-cost (production/packaging/adjustment) editor state. */
export function useCostingEditor({
  item,
  formulaCost,
  displayName,
  onChanged,
  setBusy,
}: {
  item: Item
  formulaCost: number
  displayName: string
  onChanged: () => void
  setBusy: (busy: boolean) => void
}) {
  const [editing, setEditing] = useState(false)
  const [production, setProduction] = useState('')
  const [packaging, setPackaging] = useState('')
  const [adjustment, setAdjustment] = useState('')
  const [alert, setAlert] = useState<string | null>(null)

  const open = () => {
    setProduction(item.production_cost > 0 ? String(item.production_cost) : '')
    setPackaging(item.packaging_cost > 0 ? String(item.packaging_cost) : '')
    setAdjustment(item.adjustment_pct !== 0 ? String(item.adjustment_pct) : '')
    setAlert(null)
    setEditing(true)
  }

  const save = async () => {
    const productionValue = production.trim() === '' ? 0 : Number(production)
    const packagingValue = packaging.trim() === '' ? 0 : Number(packaging)
    const adjustmentValue = adjustment.trim() === '' ? 0 : Number(adjustment)
    if (!Number.isFinite(productionValue) || productionValue < 0) {
      setAlert(MESSAGES.productionCostZeroOrMore)
      return
    }
    if (!Number.isFinite(packagingValue) || packagingValue < 0) {
      setAlert(MESSAGES.packagingCostZeroOrMore)
      return
    }
    if (!Number.isFinite(adjustmentValue)) {
      setAlert(MESSAGES.adjustmentCostMustBeNumber)
      return
    }
    setBusy(true)
    setAlert(null)
    try {
      await updateCosting(
        item.id,
        {
          production_cost: productionValue,
          packaging_cost: packagingValue,
          adjustment_pct: adjustmentValue,
        },
        displayName,
      )
      setEditing(false)
      onChanged()
    } catch (e) {
      setAlert(e instanceof Error ? e.message : MESSAGES.couldNotSaveCosting)
    } finally {
      setBusy(false)
    }
  }

  const preview = additionalCosts(
    {
      production_cost: Number(production) || 0,
      packaging_cost: Number(packaging) || 0,
      adjustment_pct: Number(adjustment) || 0,
    },
    formulaCost,
  )

  return {
    editing,
    setEditing,
    production,
    setProduction,
    packaging,
    setPackaging,
    adjustment,
    setAdjustment,
    alert,
    setAlert,
    open,
    save,
    preview,
  }
}
