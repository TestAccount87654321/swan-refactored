import { useEffect, useMemo, useRef, useState } from 'react'
import { allowedComponentTypes, wouldCreateCycle } from '../../lib/bom'
import {
  createJobStep,
  deleteJobStep,
  fetchJobSheet,
  replaceFormula,
  saveJobStepLines,
} from '../../lib/db'
import {
  emptyJobSheetLine,
  flattenJobSheetToFormula,
  jobSheetLineToDraft,
  keptJobSheetLines,
  round3,
  type JobSheetLineDraft,
  type JobSheetStepDraft,
} from '../../lib/jobsheet'
import { MESSAGES } from '../../lib/messages'
import type { BomLine, Item, JobStep } from '../../lib/types'

/**
 * Job-sheet data: load, saved vs draft lines (unsaved edits survive
 * item switches), create/delete step, save-all (validates first,
 * writes steps then formula), cancel. Editing mode syncs from
 * whether a saved sheet exists.
 */
export function useJobSheetData({
  items,
  lines,
  displayName,
  selectedItemId,
  selectedItem,
  onChanged,
}: {
  items: Item[]
  lines: BomLine[]
  displayName: string
  selectedItemId: string
  selectedItem: Item | undefined
  onChanged?: () => void
}) {
  const [steps, setSteps] = useState<JobStep[]>([])
  const [saved, setSaved] = useState<Record<string, JobSheetLineDraft[]>>({})
  const [drafts, setDrafts] = useState<Record<string, JobSheetLineDraft[]>>({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [savingAll, setSavingAll] = useState(false)
  const [busyStep, setBusyStep] = useState<string | null>(null)
  const [deleteStepId, setDeleteStepId] = useState<string | null>(null)
  const [editing, setEditing] = useState(false)

  const displayedSteps = useMemo(
    () => steps.filter((s) => s.item_id === selectedItemId),
    [steps, selectedItemId],
  )

  const hasSavedSheet = displayedSteps.some(
    (s) => (saved[s.id] ?? []).length > 0,
  )

  const originalTotal = useMemo(() => {
    let sum = 0
    for (const s of displayedSteps) {
      for (const l of saved[s.id] ?? []) sum += Number(l.weight) || 0
    }
    return round3(sum)
  }, [displayedSteps, saved])

  useEffect(() => {
    setEditing(!hasSavedSheet)
    // hasSavedSheet is derived from displayedSteps/saved; syncing on
    // item/loading matches the original behaviour.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedItemId, loading])

  const sheetAudit = useMemo(() => {
    if (displayedSteps.length === 0) return null
    const byCreated = [...displayedSteps].sort((a, b) =>
      a.created_on.localeCompare(b.created_on),
    )
    const byModified = [...displayedSteps].sort((a, b) =>
      b.modified_on.localeCompare(a.modified_on),
    )
    return {
      createdBy: byCreated[0].created_by,
      createdOn: byCreated[0].created_on,
      modifiedBy: byModified[0].modified_by,
      modifiedOn: byModified[0].modified_on,
    }
  }, [displayedSteps])

  const editorSteps: JobSheetStepDraft[] = displayedSteps.map((s) => ({
    key: s.id,
    id: s.id,
    lines: editing ? (drafts[s.id] ?? []) : (saved[s.id] ?? []),
  }))

  const handleEditorChange = (next: JobSheetStepDraft[]) => {
    setDrafts((prev) => {
      const copy = { ...prev }
      for (const st of next) copy[st.key] = st.lines
      return copy
    })
  }

  const load = () => {
    setLoading(true)
    setLoadError(null)
    fetchJobSheet()
      .then(({ steps: s, lines: sheetLines }) => {
        setSteps(s)
        const savedByStep: Record<string, JobSheetLineDraft[]> = {}
        const draftByStep: Record<string, JobSheetLineDraft[]> = {}
        for (const step of s) {
          const ls = sheetLines
            .filter((l) => l.step_id === step.id)
            .map(jobSheetLineToDraft)
          savedByStep[step.id] = ls
          draftByStep[step.id] = ls.length > 0 ? ls : [emptyJobSheetLine()]
        }
        setSaved(savedByStep)
        setDrafts(draftByStep)
        setLoading(false)
      })
      .catch((e) => {
        setLoadError(
          e instanceof Error ? e.message : MESSAGES.couldNotLoadJobSheet,
        )
        setLoading(false)
      })
  }

  useEffect(load, [])

  const signature = (ds: JobSheetLineDraft[]) =>
    JSON.stringify(
      keptJobSheetLines(ds).map((d) => [
        d.component_id,
        round3(Number(d.weight)),
        d.remarks.trim() === '' ? null : d.remarks.trim(),
      ]),
    )

  const isDirty = (stepId: string) =>
    signature(drafts[stepId] ?? []) !== signature(saved[stepId] ?? [])

  const createStep = async () => {
    if (selectedItemId === '') return
    setCreating(true)
    setError(null)
    try {
      const step = await createJobStep(selectedItemId, displayName)
      setSteps((prev) => [...prev, step])
      setSaved((prev) => ({ ...prev, [step.id]: [] }))
      setDrafts((prev) => ({ ...prev, [step.id]: [emptyJobSheetLine()] }))
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotCreateStep)
    } finally {
      setCreating(false)
    }
  }

  // First step is created straight away for an item with no steps,
  // once per item picked.
  const autoCreatedFor = useRef<string | null>(null)
  useEffect(() => {
    if (loading || selectedItemId === '') return
    if (!editing) return
    if (displayedSteps.length > 0) return
    if (autoCreatedFor.current === selectedItemId) return
    autoCreatedFor.current = selectedItemId
    void createStep()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, selectedItemId, editing, displayedSteps.length])

  const deleteStep = async (stepId: string) => {
    setDeleteStepId(null)
    setBusyStep(stepId)
    setError(null)
    try {
      await deleteJobStep(stepId)
      setSteps((prev) => prev.filter((s) => s.id !== stepId))
      setSaved((prev) => {
        const next = { ...prev }
        delete next[stepId]
        return next
      })
      setDrafts((prev) => {
        const next = { ...prev }
        delete next[stepId]
        return next
      })
      try {
        const remaining: JobSheetStepDraft[] = displayedSteps
          .filter((s) => s.id !== stepId)
          .map((s) => ({ key: s.id, id: s.id, lines: saved[s.id] ?? [] }))
        await replaceFormula(
          selectedItemId,
          flattenJobSheetToFormula(remaining),
          displayName,
        )
        onChanged?.()
      } catch {
        setError(MESSAGES.stepDeletedFormulaNotUpdated)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : MESSAGES.couldNotDeleteStep)
    } finally {
      setBusyStep(null)
    }
  }

  const saveAll = async () => {
    const dirtySteps = displayedSteps.filter((s) => isDirty(s.id))
    const toSave: {
      stepId: string
      lines: { component_id: string; weight: number; remarks: string | null }[]
    }[] = []
    for (const step of dirtySteps) {
      const stepLines: {
        component_id: string
        weight: number
        remarks: string | null
      }[] = []
      for (const d of keptJobSheetLines(drafts[step.id] ?? [])) {
        if (d.component_id === '') {
          setSaveError(MESSAGES.componentCannotBeEmpty)
          return
        }
        const w = Number(d.weight)
        if (!Number.isFinite(w) || w < 0) {
          setSaveError(MESSAGES.everyWeightZeroOrMore)
          return
        }
        stepLines.push({
          component_id: d.component_id,
          weight: round3(w),
          remarks: d.remarks.trim() === '' ? null : d.remarks.trim(),
        })
      }
      toSave.push({ stepId: step.id, lines: stepLines })
    }
    if (toSave.length === 0) return
    const sheetSteps: JobSheetStepDraft[] = displayedSteps.map((s) => ({
      key: s.id,
      id: s.id,
      lines: drafts[s.id] ?? [],
    }))
    const flattened = flattenJobSheetToFormula(sheetSteps)
    const allowed = selectedItem ? allowedComponentTypes(selectedItem.type) : []
    for (const f of flattened) {
      const comp = items.find((i) => i.id === f.component_id)
      if (!comp) {
        setSaveError(MESSAGES.selectedItemNoLongerExists)
        return
      }
      if (!allowed.includes(comp.type)) {
        setSaveError(
          selectedItem?.type === 'semi'
            ? MESSAGES.semiMadeFrom
            : MESSAGES.finishedMadeFrom,
        )
        return
      }
    }
    if (
      selectedItemId !== '' &&
      wouldCreateCycle(selectedItemId, flattened, lines)
    ) {
      setSaveError(MESSAGES.jobSheetCircular)
      return
    }
    setSavingAll(true)
    setError(null)
    setSaveError(null)
    try {
      const results: { stepId: string; next: JobSheetLineDraft[] }[] = []
      for (const { stepId, lines: ls } of toSave) {
        const savedLines = await saveJobStepLines(stepId, ls, displayName)
        results.push({ stepId, next: savedLines.map(jobSheetLineToDraft) })
      }
      await replaceFormula(selectedItemId, flattened, displayName)
      onChanged?.()
      setSaved((prev) => {
        const next = { ...prev }
        for (const r of results) next[r.stepId] = r.next
        return next
      })
      setDrafts((prev) => {
        const next = { ...prev }
        for (const r of results)
          next[r.stepId] = r.next.length > 0 ? r.next : [emptyJobSheetLine()]
        return next
      })
      setEditing(!(flattened.length > 0))
    } catch (e) {
      setSaveError(
        e instanceof Error ? e.message : MESSAGES.couldNotSaveJobSheet,
      )
    } finally {
      setSavingAll(false)
    }
  }

  const cancelAll = () => {
    setDrafts((prev) => {
      const next = { ...prev }
      for (const step of displayedSteps) {
        const s = saved[step.id] ?? []
        next[step.id] =
          s.length > 0 ? s.map((d) => ({ ...d })) : [emptyJobSheetLine()]
      }
      return next
    })
    setError(null)
    setEditing(!hasSavedSheet)
  }

  return {
    loading,
    loadError,
    load,
    error,
    setError,
    saveError,
    setSaveError,
    creating,
    savingAll,
    busyStep,
    deleteStepId,
    setDeleteStepId,
    editing,
    setEditing,
    displayedSteps,
    hasSavedSheet,
    originalTotal,
    sheetAudit,
    editorSteps,
    handleEditorChange,
    isDirty,
    createStep,
    deleteStep,
    saveAll,
    cancelAll,
  }
}
