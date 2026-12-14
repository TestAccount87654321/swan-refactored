import { useEffect, useMemo, useState } from 'react'
import { round3, type JobSheetStepDraft } from '../../lib/jobsheet'

/**
 * Job-sheet calculator: total weight becomes an input and each line's
 * weight scales by its share. Viewing only — scaled weights are
 * derived for display and never saved. Leaves on item change/editing.
 */
export function useJobSheetCalculator({
  selectedItemId,
  editing,
  originalTotal,
  editorSteps,
}: {
  selectedItemId: string
  editing: boolean
  originalTotal: number
  editorSteps: JobSheetStepDraft[]
}) {
  const [active, setActive] = useState(false)
  const [calcTotal, setCalcTotal] = useState('')

  useEffect(() => {
    setActive(false)
    setCalcTotal('')
  }, [selectedItemId, editing])

  const calcTarget = useMemo(() => {
    const n = Number(calcTotal)
    return Number.isFinite(n) && n > 0 ? n : null
  }, [calcTotal])

  const displaySteps: JobSheetStepDraft[] = useMemo(() => {
    if (!active || editing || calcTarget === null || originalTotal <= 0)
      return editorSteps
    const scale = calcTarget / originalTotal
    return editorSteps.map((s) => ({
      ...s,
      lines: s.lines.map((l) => ({
        ...l,
        weight: String(round3((Number(l.weight) || 0) * scale)),
      })),
    }))
  }, [active, editing, calcTarget, originalTotal, editorSteps])

  const toggle = () => {
    if (!active) {
      setCalcTotal(String(originalTotal))
      setActive(true)
    } else {
      setActive(false)
      setCalcTotal('')
    }
  }

  return { active, calcTotal, setCalcTotal, displaySteps, toggle }
}
