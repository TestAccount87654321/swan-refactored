import { useMemo, useState } from 'react'
import type { Item } from '../lib/types'
import {
  emptyJobSheetLine,
  type JobSheetStepDraft,
} from '../lib/jobsheet'
import { slug } from '../lib/testids'
import { OutlineButton, TrashIcon } from './ui'
import JobSheetReadOnlyTable from './job-sheet/JobSheetReadOnlyTable'
import SearchSelect from './SearchSelect'
import { MESSAGES } from '../lib/messages'

/**
 * The step boxes of one job sheet, shared by the Job Sheet tab and the
 * create/edit form. The parent owns the steps (a controlled component):
 * line edits, adding a line and removing a line come back through
 * onChange, and deleting a step through onDeleteStep. In read-only mode
 * the steps show as plain text, steps with no saved lines are hidden,
 * and nothing can be edited.
 *
 * Each line's Component cell is the shared SearchSelect picker (type
 * to filter, click to select, × to clear).
 *
 * In read-only mode the whole sheet is one table (not a box per step),
 * with a thicker top border dividing the steps (no step header row).
 */
export default function JobSheetEditor({
  steps,
  onChange,
  onDeleteStep,
  components,
  readOnly = false,
  disabled = false,
  testidPrefix,
  onOpenItem,
  calculatorMode = false,
}: {
  steps: JobSheetStepDraft[]
  onChange: (steps: JobSheetStepDraft[]) => void
  onDeleteStep: (stepKey: string) => void
  components: { raw: Item[]; semi: Item[] }
  readOnly?: boolean
  disabled?: boolean
  testidPrefix: string
  // Open an item's detail. Only used by the read-only table's rows;
  // the form never passes it (it never renders read-only).
  onOpenItem?: (id: string) => void
  // Job-sheet calculator preview: dotted border + slight tint.
  calculatorMode?: boolean
}) {
  // Search text and open state for each line's component picker, keyed
  // by the line's client key. A line with no search text yet shows its
  // selected component's name.
  const [searchByLine, setSearchByLine] = useState<Record<string, string>>(
    {},
  )
  const [openLine, setOpenLine] = useState<string | null>(null)

  const byId = useMemo(() => {
    const map = new Map<string, Item>()
    for (const c of [...components.raw, ...components.semi]) map.set(c.id, c)
    return map
  }, [components])

  const updateLine = (
    stepKey: string,
    lineKey: string,
    patch: Partial<{
      component_id: string
      weight: string
      remarks: string
    }>,
  ) => {
    onChange(
      steps.map((s) =>
        s.key === stepKey
          ? {
              ...s,
              lines: s.lines.map((d) =>
                d.key === lineKey ? { ...d, ...patch } : d,
              ),
            }
          : s,
      ),
    )
  }

  const addLine = (stepKey: string) => {
    onChange(
      steps.map((s) =>
        s.key === stepKey
          ? { ...s, lines: [...s.lines, emptyJobSheetLine()] }
          : s,
      ),
    )
  }

  const removeLine = (stepKey: string, lineKey: string) => {
    onChange(
      steps.map((s) =>
        s.key === stepKey
          ? { ...s, lines: s.lines.filter((d) => d.key !== lineKey) }
          : s,
      ),
    )
  }

  const displayValue = (lineKey: string, componentId: string) => {
    const typed = searchByLine[lineKey]
    if (typed !== undefined) return typed
    return byId.get(componentId)?.name ?? ''
  }

  const pickerMatches = (q: string) => {
    const query = q.trim().toLowerCase()
    const match = (c: Item) =>
      query === '' || c.name.toLowerCase().includes(query)
    return {
      raw: components.raw.filter(match),
      semi: components.semi.filter(match),
    }
  }

  const selectComponent = (
    stepKey: string,
    lineKey: string,
    component: Item,
  ) => {
    setSearchByLine((prev) => ({ ...prev, [lineKey]: component.name }))
    setOpenLine(null)
    updateLine(stepKey, lineKey, { component_id: component.id })
  }

  const clearComponent = (stepKey: string, lineKey: string) => {
    setSearchByLine((prev) => ({ ...prev, [lineKey]: '' }))
    setOpenLine(null)
    updateLine(stepKey, lineKey, { component_id: '' })
  }

  if (readOnly) {
    return (
      <JobSheetReadOnlyTable
        steps={steps}
        byId={byId}
        testidPrefix={testidPrefix}
        onOpenItem={onOpenItem}
        calculatorMode={calculatorMode}
      />
    )
  }

  return (
    <>
      {steps.map((step, idx) => {
        const stepNo = idx + 1
        // In read-only mode a step with no saved lines is not part of
        // the saved job sheet, so it is hidden (its number is kept: the
        // next step still shows its own number).
        if (readOnly && step.lines.length === 0) return null
        return (
          <div
            key={step.key}
            data-testid={`${testidPrefix}-step-${stepNo}`}
            className="rounded-xl border p-3 sm:p-4"
            style={{
              background: 'var(--surface)',
              borderColor: 'var(--border)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold">Step {stepNo}</h3>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => onDeleteStep(step.key)}
                  disabled={disabled}
                  data-testid={`${testidPrefix}-delete-step-${stepNo}`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
                  style={{
                    borderColor: 'var(--danger)',
                    color: 'var(--danger)',
                    background: 'transparent',
                  }}
                >
                  <TrashIcon /> Delete step
                </button>
              )}
            </div>

            <div className="mt-2">
              <table className="w-full table-fixed text-sm">
                <colgroup>
                  <col style={{ width: '28%' }} />
                  <col style={{ width: '104px' }} />
                  <col />
                  {!readOnly && <col style={{ width: '96px' }} />}
                </colgroup>
                <thead>
                  <tr
                    className="text-left text-xs"
                    style={{ color: 'var(--dim)' }}
                  >
                    <th className="py-1.5 pr-2 font-medium">Component</th>
                    <th className="py-1.5 pr-2 font-medium">Weight (kg)</th>
                    <th className="py-1.5 pr-2 font-medium">Remarks</th>
                    {!readOnly && (
                      <th className="py-1.5 font-medium">
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {step.lines.map((d, lineIdx) => {
                    const comp = byId.get(d.component_id)
                    const value = displayValue(d.key, d.component_id)
                    const matches = pickerMatches(value)
                    const hasMatches =
                      matches.raw.length > 0 || matches.semi.length > 0
                    return (
                      <tr
                        key={d.key}
                        className="border-t"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        {readOnly ? (
                          <>
                            <td className="py-1.5 pr-2">{comp?.name ?? '—'}</td>
                            <td className="py-1.5 pr-2">{d.weight}</td>
                          </>
                        ) : (
                          <>
                            <td className="py-1.5 pr-2">
                              <SearchSelect
                                value={value}
                                onChange={(v) => {
                                  setSearchByLine((prev) => ({
                                    ...prev,
                                    [d.key]: v,
                                  }))
                                  setOpenLine(d.key)
                                }}
                                selected={d.component_id !== ''}
                                open={openLine === d.key}
                                onFocus={() => setOpenLine(d.key)}
                                onBlur={() => {
                                  // Give the list's mouse-down select a
                                  // moment to land first.
                                  window.setTimeout(
                                    () => setOpenLine(null),
                                    150,
                                  )
                                }}
                                placeholder="Select component"
                                ariaLabel="Search and select a component"
                                testid={`${testidPrefix}-component-${stepNo}-${lineIdx + 1}`}
                                disabled={disabled}
                                clearLabel="Clear selected component"
                                onClear={() =>
                                  clearComponent(step.key, d.key)
                                }
                              >
                                {!hasMatches ? (
                                  <p
                                    className="px-3 py-2 text-sm"
                                    style={{ color: 'var(--dim)' }}
                                  >
                                    {MESSAGES.noItemsMatchSearch}
                                  </p>
                                ) : (
                                  <>
                                    {matches.raw.length > 0 && (
                                      <>
                                        <p
                                          className="px-3 pt-2 text-xs font-medium"
                                          style={{ color: 'var(--dim)' }}
                                        >
                                          Raw materials
                                        </p>
                                        {matches.raw.map((c) => (
                                          <button
                                            key={c.id}
                                            type="button"
                                            data-testid={`${testidPrefix}-component-option-${slug(c.name)}`}
                                            onMouseDown={(e) => {
                                              e.preventDefault()
                                              selectComponent(
                                                step.key,
                                                d.key,
                                                c,
                                              )
                                            }}
                                            className="flex w-full cursor-pointer px-3 py-2 text-left text-sm hover:opacity-80"
                                            style={{
                                              background:
                                                d.component_id === c.id
                                                  ? 'var(--surface-muted)'
                                                  : 'transparent',
                                            }}
                                          >
                                            <span className="font-medium">
                                              {c.name}
                                            </span>
                                          </button>
                                        ))}
                                      </>
                                    )}
                                    {matches.semi.length > 0 && (
                                      <>
                                        <p
                                          className="px-3 pt-2 text-xs font-medium"
                                          style={{ color: 'var(--dim)' }}
                                        >
                                          Semi-finished goods
                                        </p>
                                        {matches.semi.map((c) => (
                                          <button
                                            key={c.id}
                                            type="button"
                                            data-testid={`${testidPrefix}-component-option-${slug(c.name)}`}
                                            onMouseDown={(e) => {
                                              e.preventDefault()
                                              selectComponent(
                                                step.key,
                                                d.key,
                                                c,
                                              )
                                            }}
                                            className="flex w-full cursor-pointer px-3 py-2 text-left text-sm hover:opacity-80"
                                            style={{
                                              background:
                                                d.component_id === c.id
                                                  ? 'var(--surface-muted)'
                                                  : 'transparent',
                                            }}
                                          >
                                            <span className="font-medium">
                                              {c.name}
                                            </span>
                                          </button>
                                        ))}
                                      </>
                                    )}
                                  </>
                                )}
                              </SearchSelect>
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="number"
                                min="0"
                                step="1"
                                inputMode="decimal"
                                value={d.weight}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateLine(step.key, d.key, {
                                    weight: e.target.value,
                                  })
                                }
                                placeholder="0.000"
                                aria-label="Weight in kg"
                                data-testid={`${testidPrefix}-weight-${stepNo}-${lineIdx + 1}`}
                                className="w-24"
                              />
                            </td>
                            <td className="py-1.5 pr-2">
                              <input
                                type="text"
                                value={d.remarks}
                                disabled={disabled}
                                onChange={(e) =>
                                  updateLine(step.key, d.key, {
                                    remarks: e.target.value,
                                  })
                                }
                                placeholder="Remarks"
                                aria-label="Remarks"
                                data-testid={`${testidPrefix}-remarks-${stepNo}-${lineIdx + 1}`}
                                className="w-full"
                              />
                            </td>
                            <td className="py-1.5 text-right">
                              <button
                                type="button"
                                onClick={() => removeLine(step.key, d.key)}
                                data-testid={`${testidPrefix}-remove-line-${stepNo}-${lineIdx + 1}`}
                                disabled={disabled}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-xs font-medium hover:opacity-80 disabled:opacity-50"
                                style={{
                                  borderColor: 'var(--danger)',
                                  color: 'var(--danger)',
                                  background: 'transparent',
                                }}
                              >
                                <TrashIcon /> Remove
                              </button>
                            </td>
                          </>
                        )}
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {!readOnly && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <OutlineButton
                  tone="job"
                  onClick={() => addLine(step.key)}
                  disabled={disabled}
                  data-testid={`${testidPrefix}-add-line-${stepNo}`}
                >
                  Add component
                </OutlineButton>
              </div>
            )}
          </div>
        )
      })}
    </>
  )
}
