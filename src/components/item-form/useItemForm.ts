import { useEffect, useMemo, useState } from 'react'
import {
  additionalCosts,
  allowedComponentTypes,
  wouldCreateCycle,
} from '../../lib/bom'
import {
  createItem,
  createJobStep,
  deleteItem,
  deleteJobStep,
  fetchJobSheet,
  saveJobStepLines,
  updateItem,
  validateItem,
} from '../../lib/db'
import {
  emptyJobSheetStep,
  flattenJobSheetToFormula,
  jobSheetLineToDraft,
  keptJobSheetLines,
  round3,
  validateJobSheet,
  type JobSheetStepDraft,
} from '../../lib/jobsheet'
import { MESSAGES } from '../../lib/messages'
import {
  TYPE_CATEGORIES,
  type BomLine,
  type FormulaInput,
  type Item,
  type ItemInput,
  type ItemType,
} from '../../lib/types'

/**
 * Item form state and save: code uniqueness on blur, job-sheet drafts
 * (loaded on edit, seeded from formula when no sheet), cost preview,
 * create with rollback, edit with step sync.
 */
export function useItemForm({
  type,
  item,
  items,
  lines,
  rolledCosts,
  displayName,
  onSaved,
}: {
  type: ItemType
  item?: Item
  items: Item[]
  lines: BomLine[]
  rolledCosts: Map<string, number>
  displayName: string
  onSaved: () => void
}) {
  const editing = Boolean(item)
  // Category choices: the standard codes for this type, plus any
  // category already in use by items of this type — so a category
  // created by a CSV import is offered here too, and an item carrying
  // one can still be edited (its code is always among the options).
  const categoryOptions = useMemo(() => {
    const inUse = items
      .filter((i) => i.type === type && i.category)
      .map((i) => i.category as string)
    return Array.from(new Set([...TYPE_CATEGORIES[type], ...inUse])).sort()
  }, [items, type])
  const [name, setName] = useState(item?.name ?? '')
  const [description, setDescription] = useState(item?.description ?? '')
  const [category, setCategory] = useState(item?.category ?? '')
  const [cost, setCost] = useState(item ? String(item.cost) : '')
  // The job sheet for this item: it replaces the formula section in
  // the form. Held as drafts; saved after the item is created, or
  // synced with it when editing. Its lines, flattened across the
  // steps, also become the item's formula (so costs still roll up).
  // In create mode, Step 1 is already there: "Add new step" adds
  // Step 2 and onwards. (In edit mode the sheet is loaded instead.)
  const [sheetSteps, setSheetSteps] = useState<JobSheetStepDraft[]>(() =>
    editing ? [] : [emptyJobSheetStep()],
  )
  const [sheetLoaded, setSheetLoaded] = useState(!editing)
  // Step ids the item had when the form opened: steps missing from
  // the drafts at save time are deleted from the database.
  const [originalStepIds, setOriginalStepIds] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  // The code that could not be created because it already exists: shown
  // in a pop-up (not the inline error) so the user has to acknowledge it.
  const [duplicateCode, setDuplicateCode] = useState<string | null>(null)
  // The code last verified as unique when the user left the Code field,
  // so the check only runs when the code actually changed. In edit mode
  // the item's own code starts out verified — keeping it needs no check.
  // `codeDuplicate` is the code that failed that check.
  const [verifiedCode, setVerifiedCode] = useState<string | null>(
    item ? item.name.trim().toUpperCase() : null,
  )
  const [codeDuplicate, setCodeDuplicate] = useState<string | null>(null)
  // Whether the code as typed is verified: it matches the code that
  // was last checked (or the item's own code, in edit mode).
  const isCodeVerified =
    name.trim() !== '' && name.trim().toUpperCase() === verifiedCode

  // Check the code when the user moves away from the Code field — not
  // only on save. It only runs when the code changed since it was last
  // verified; an unchanged code is already verified, so it is left
  // alone. A duplicate shows an inline error under the field; a unique
  // code is marked verified.
  const onCodeBlur = () => {
    const code = name.trim().toUpperCase()
    if (code === '' || code === verifiedCode) return
    const duplicate = items.some(
      (i) =>
        i.id !== (item?.id ?? null) &&
        i.name.trim().toUpperCase() === code,
    )
    if (duplicate) {
      setCodeDuplicate(code)
    } else {
      setCodeDuplicate(null)
      setVerifiedCode(code)
    }
  }
  // A save validation failure: shown in a pop-up, not inline.
  const [saveError, setSaveError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // When editing, load the item's saved job sheet. An item with a
  // formula but no saved job sheet yet starts from one step holding
  // its formula lines, so its composition is not lost.
  useEffect(() => {
    if (!editing || !item) return
    fetchJobSheet()
      .then(({ steps, lines: sheetLines }) => {
        const own = steps.filter((s) => s.item_id === item.id)
        if (own.length > 0) {
          setSheetSteps(
            own.map((s) => ({
              key: s.id,
              id: s.id,
              lines: sheetLines
                .filter((l) => l.step_id === s.id)
                .map(jobSheetLineToDraft),
            })),
          )
          setOriginalStepIds(own.map((s) => s.id))
        } else {
          const formulaLines = lines.filter((l) => l.item_id === item.id)
          setSheetSteps(
            formulaLines.length > 0
              ? [
                  {
                    key: crypto.randomUUID(),
                    id: null,
                    lines: formulaLines.map((l) => ({
                      key: crypto.randomUUID(),
                      id: null,
                      component_id: l.component_id,
                      weight: String(l.qty),
                      remarks: '',
                    })),
                  },
                ]
              : [],
          )
        }
        setSheetLoaded(true)
      })
      .catch((e) => {
        setError(
          e instanceof Error ? e.message : MESSAGES.couldNotLoadJobSheet,
        )
      })
    // Runs once, for the item the form opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  /** Items this item may use in its formula: right types, not itself, no cycles. */
  const eligible = useMemo(() => {
    const allowedTypes = allowedComponentTypes(type)
    return items.filter((c) => {
      if (!allowedTypes.includes(c.type)) return false
      if (c.id === item?.id) return false
      if (
        wouldCreateCycle(item?.id ?? null, [{ component_id: c.id, qty: 1 }], lines)
      )
        return false
      return true
    })
  }, [items, type, item, lines])

  // Eligible components, grouped for the job-sheet editor's picker.
  const editorComponents = useMemo(
    () => ({
      raw: eligible.filter((c) => c.type === 'raw'),
      semi: eligible.filter((c) => c.type === 'semi'),
    }),
    [eligible],
  )

  /** Rolled cost from the form's current state. Semi-finished goods and finished
   * goods have no separate unit cost — theirs is the formula cost plus
   * the optional additional cost. The formula cost now comes from the
   * job sheet's lines, flattened across its steps. */
  const formFormulaCost = useMemo(() => {
    // Per kg: each component's unit cost × its composition (its
    // weight as a share of the total formula weight) — not cost ×
    // weight, which would give the cost of the whole batch.
    let total = 0
    let weight = 0
    for (const f of flattenJobSheetToFormula(sheetSteps)) {
      total += (rolledCosts.get(f.component_id) ?? 0) * f.qty
      weight += f.qty
    }
    return weight > 0 ? total / weight : 0
  }, [sheetSteps, rolledCosts])
  // Total weight of the formula (the job sheet's lines, flattened
  // across its steps), shown beside the total cost.
  const formTotalWeight = useMemo(() => {
    let weight = 0
    for (const f of flattenJobSheetToFormula(sheetSteps)) {
      weight += f.qty
    }
    return round3(weight)
  }, [sheetSteps])
  // Costing is edited from the detail view (Edit costing), not here:
  // editing keeps the item's current costing, creating starts at zero.
  const formAdditional = useMemo(
    () =>
      additionalCosts(
        {
          production_cost: item?.production_cost ?? 0,
          packaging_cost: item?.packaging_cost ?? 0,
          adjustment_pct: item?.adjustment_pct ?? 0,
        },
        formFormulaCost,
      ),
    [
      item?.production_cost,
      item?.packaging_cost,
      item?.adjustment_pct,
      formFormulaCost,
    ],
  )
  const formRolledCost = useMemo(() => {
    if (type === 'raw') return Number(cost) || 0
    return formAdditional.total
  }, [cost, formAdditional, type])

  /** The kept lines of one draft step, as database rows. */
  const sheetStepLines = (step: JobSheetStepDraft) =>
    keptJobSheetLines(step.lines).map((d) => ({
      component_id: d.component_id,
      weight: round3(Number(d.weight)),
      remarks: d.remarks.trim() === '' ? null : d.remarks.trim(),
    }))

  /** Write every draft step's lines for a fresh item: create the step,
   * then save its lines. */
  const saveSheetSteps = async (itemId: string) => {
    for (const step of sheetSteps) {
      const created = await createJobStep(itemId, displayName)
      await saveJobStepLines(created.id, sheetStepLines(step), displayName)
    }
  }

  /** Sync the drafts with the database for the item being edited: save
   * each step's lines (creating steps that are new), and delete steps
   * that were removed in the form. */
  const syncJobSheet = async (itemId: string) => {
    const currentIds: string[] = []
    for (const step of sheetSteps) {
      let stepId = step.id
      if (stepId === null) {
        const created = await createJobStep(itemId, displayName)
        stepId = created.id
        // Remember the new id, so a retried save does not create the
        // step twice.
        setSheetSteps((prev) =>
          prev.map((s) => (s.key === step.key ? { ...s, id: stepId } : s)),
        )
      }
      currentIds.push(stepId)
      await saveJobStepLines(stepId, sheetStepLines(step), displayName)
    }
    for (const id of originalStepIds) {
      if (!currentIds.includes(id)) await deleteJobStep(id)
    }
  }

  // A shown error is stale once the user starts fixing the form: clear
  // it on any edit, so it does not linger after the problem is fixed.
  // The next save re-validates and shows the error again if it is
  // still wrong.
  useEffect(() => {
    setError(null)
  }, [name, description, category, cost, sheetSteps])

  const save = async () => {
    // Creating with a code that already exists shows its pop-up straight
    // away, even when the job sheet is not filled in yet. (This mirrors
    // the duplicate check in validateItem, which runs later and would
    // otherwise only fire once the rest of the form is valid.)
    if (!editing) {
      const code = name.trim().toUpperCase()
      if (
        code !== '' &&
        /^[A-Z0-9]+$/.test(code) &&
        items.some((i) => i.name.trim().toUpperCase() === code)
      ) {
        setDuplicateCode(code)
        return
      }
    }
    // The job sheet replaces the formula: its lines, flattened across
    // the steps, become the item's formula (so costs still roll up).
    let formula: FormulaInput[] = []
    if (type !== 'raw') {
      if (editing && !sheetLoaded) {
        setSaveError(MESSAGES.jobSheetStillLoading)
        return
      }
      const sheetProblem = validateJobSheet(sheetSteps)
      if (sheetProblem) {
        setSaveError(sheetProblem)
        return
      }
      formula = flattenJobSheetToFormula(sheetSteps)
    }
    const input: ItemInput = {
      name,
      description,
      type,
      unit: 'kg',
      category: category === '' ? null : category,
      cost: type === 'raw' ? Number(cost) : 0,
      // Costing is edited from the detail view (Edit costing), not
      // here: editing keeps the item's current costing, creating
      // starts at zero.
      production_cost: type === 'raw' ? 0 : (item?.production_cost ?? 0),
      packaging_cost: type === 'raw' ? 0 : (item?.packaging_cost ?? 0),
      adjustment_pct: type === 'raw' ? 0 : (item?.adjustment_pct ?? 0),
      // Stock is managed from the detail view (Update stock), not here:
      // editing keeps the item's current stock, creating starts at 0.
      stock_qty: item?.stock_qty ?? 0,
      formula,
    }
    const problem = validateItem(input, items, lines, item?.id ?? null)
    if (problem) {
      // Creating with a code that already exists is a pop-up, not the
      // inline error: the user acknowledges it with OK.
      if (
        !editing &&
        problem === MESSAGES.codeAlreadyInUse(name.trim().toUpperCase())
      ) {
        setDuplicateCode(name.trim().toUpperCase())
        return
      }
      setSaveError(problem)
      return
    }
    setBusy(true)
    setError(null)
    setSaveError(null)
    try {
      if (editing && item) {
        await updateItem(item.id, input, displayName)
        await syncJobSheet(item.id)
      } else {
        const created = await createItem(input, displayName)
        try {
          await saveSheetSteps(created.id)
        } catch (e) {
          // Roll back: the item must not be left without its job sheet.
          // (Deleting the item also removes the steps created so far.)
          await deleteItem(created, lines).catch(() => {})
          throw e
        }
      }
      onSaved()
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : MESSAGES.couldNotSaveItem)
    } finally {
      setBusy(false)
    }
  }

  return {
    editing,
    categoryOptions,
    name,
    setName,
    description,
    setDescription,
    category,
    setCategory,
    cost,
    setCost,
    sheetSteps,
    setSheetSteps,
    sheetLoaded,
    error,
    duplicateCode,
    setDuplicateCode,
    codeDuplicate,
    isCodeVerified,
    onCodeBlur,
    saveError,
    setSaveError,
    busy,
    editorComponents,
    formFormulaCost,
    formTotalWeight,
    formAdditional,
    formRolledCost,
    save,
  }
}
