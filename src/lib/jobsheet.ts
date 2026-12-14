import type { FormulaInput, JobStepLine } from './types'
import { MESSAGES } from './messages'

/** One editable row in a job-sheet step: a component to weigh and its
 * weight in kg, plus an optional free-text remark. `id` is the DB id
 * when saved, null for a line added locally and not yet saved. */
export interface JobSheetLineDraft {
  key: string
  id: string | null
  component_id: string
  weight: string
  remarks: string
}

/** One editable step box in a job sheet: `id` is the DB step id when
 * saved, null for a step created locally and not yet saved. */
export interface JobSheetStepDraft {
  key: string
  id: string | null
  lines: JobSheetLineDraft[]
}

export const round3 = (n: number) => Math.round(n * 1000) / 1000

export function emptyJobSheetLine(): JobSheetLineDraft {
  return {
    key: crypto.randomUUID(),
    id: null,
    component_id: '',
    weight: '',
    remarks: '',
  }
}

export function emptyJobSheetStep(): JobSheetStepDraft {
  return { key: crypto.randomUUID(), id: null, lines: [emptyJobSheetLine()] }
}

/** Lines that carry something (a component, a weight, or a remark).
 * Fully empty lines are dropped on save instead of being stored. A
 * line with only a remark is kept, so saving it reports that it still
 * needs a component instead of silently losing the remark. */
export function keptJobSheetLines(
  ds: JobSheetLineDraft[],
): JobSheetLineDraft[] {
  return ds.filter(
    (d) => d.component_id !== '' || d.weight !== '' || d.remarks !== '',
  )
}

/** A saved job-sheet line as an editable draft row. */
export function jobSheetLineToDraft(l: JobStepLine): JobSheetLineDraft {
  return {
    key: l.id,
    id: l.id,
    component_id: l.component_id,
    weight: String(l.weight),
    remarks: l.remarks ?? '',
  }
}

/**
 * The job sheet sets the formula: flatten every step's lines into one
 * formula, adding up the weight when the same component appears in
 * more than one step. Lines are rounded to 3 decimal places each (as
 * they are stored), then the per-component totals are rounded again.
 */
export function flattenJobSheetToFormula(
  steps: JobSheetStepDraft[],
): FormulaInput[] {
  const byComponent = new Map<string, number>()
  for (const step of steps) {
    for (const line of keptJobSheetLines(step.lines)) {
      const w = Number(line.weight)
      if (line.component_id === '' || !Number.isFinite(w) || w <= 0) continue
      byComponent.set(
        line.component_id,
        (byComponent.get(line.component_id) ?? 0) + round3(w),
      )
    }
  }
  return [...byComponent.entries()].map(([component_id, qty]) => ({
    component_id,
    qty: round3(qty),
  }))
}

/**
 * Job-sheet entry rules, checked before the formula rules: the sheet
 * must have at least one line, every kept line needs a component, and
 * every weight must be a number of zero or more (a zero weight is
 * allowed — the line is recorded in the sheet, it just adds nothing
 * to the formula). Returns the first problem, or null when the sheet
 * is usable.
 */
export function validateJobSheet(
  steps: JobSheetStepDraft[],
): string | null {
  let anyLine = false
  for (const step of steps) {
    for (const d of keptJobSheetLines(step.lines)) {
      anyLine = true
      if (d.component_id === '')
        return MESSAGES.componentCannotBeEmpty
      const w = Number(d.weight)
      if (!Number.isFinite(w) || w < 0)
        return MESSAGES.everyJobSheetWeightZeroOrMore
    }
  }
  if (!anyLine) return MESSAGES.addAtLeastOneJobSheetLine
  return null
}
