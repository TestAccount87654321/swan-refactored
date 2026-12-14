import { Fragment } from 'react'
import type { JobSheetStepDraft } from '../../lib/jobsheet'
import type { Item } from '../../lib/types'
import { calculatorSectionStyle } from '../ui'

/**
 * Read-only job sheet: one table for the whole sheet, thicker divider
 * between steps, rows open the component detail when clickable.
 */
export default function JobSheetReadOnlyTable({
  steps,
  byId,
  testidPrefix,
  onOpenItem,
  calculatorMode = false,
}: {
  steps: JobSheetStepDraft[]
  byId: Map<string, Item>
  testidPrefix: string
  onOpenItem?: (id: string) => void
  calculatorMode?: boolean
}) {
// Read-only mode: one table for the whole sheet (no step header
// row). The break between steps is a thicker, darker top border on
// the first line of each step after the first. Steps with no saved
// lines are skipped, but their number is kept: the next step still
// shows its own number.
  const visibleSteps = steps
    .map((step, idx) => ({ step, stepNo: idx + 1 }))
    .filter(({ step }) => step.lines.length > 0)
  if (visibleSteps.length === 0) return null
  return (
    <div
      data-testid={`${testidPrefix}-sheet-table`}
      className="rounded-xl border p-3 sm:p-4"
      style={calculatorSectionStyle('job', calculatorMode)}
    >
      <table className="w-full table-fixed text-sm">
        <colgroup>
          <col style={{ width: '25%' }} />
          <col style={{ width: '96px' }} />
          <col />
        </colgroup>
        <thead>
          <tr
            className="text-left text-xs"
            style={{ color: 'var(--dim)' }}
          >
            <th className="py-1.5 pr-2 font-medium">Component</th>
            <th className="py-1.5 pr-2 font-medium">Weight (kg)</th>
            <th className="py-1.5 pr-2 font-medium">Remarks</th>
          </tr>
        </thead>
        <tbody>
          {visibleSteps.map(({ step, stepNo }, stepIdx) => (
            <Fragment key={step.key}>
              {step.lines.map((d, lineIdx) => {
                const comp = byId.get(d.component_id)
                // The first line of a step (after the first step)
                // gets a thicker, darker top border: the divider
                // between steps.
                const isStepStart = lineIdx === 0 && stepIdx > 0
                // The last line of a step (before the next step)
                // gets extra bottom padding, so the steps are
                // separated by more than just the divider.
                const isStepEnd =
                  lineIdx === step.lines.length - 1 &&
                  stepIdx < visibleSteps.length - 1
                // Cell padding: the gap between steps sits before
                // the divider only — the last line of a step gets
                // extra bottom padding (24px, the spacing before
                // the 3x increase), while the first line of the
                // next step keeps the usual tight top padding, so
                // the divider sits right above it.
                const cellPad =
                  'pt-1.5 ' + (isStepEnd ? 'pb-6' : 'pb-1.5')
                // A row opens its component's detail, like a
                // formula-table row does (only when the component
                // exists and a navigation callback was passed).
                const clickable = comp !== undefined && onOpenItem !== undefined
                return (
                  <tr
                    key={d.key}
                    data-testid={
                      lineIdx === 0
                        ? `${testidPrefix}-step-${stepNo}`
                        : undefined
                    }
                    onClick={
                      clickable ? () => onOpenItem(comp.id) : undefined
                    }
                    onKeyDown={
                      clickable
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              onOpenItem(comp.id)
                            }
                          }
                        : undefined
                    }
                    tabIndex={clickable ? 0 : undefined}
                    className={
                      (isStepStart ? 'border-t-2' : 'border-t') +
                      (clickable
                        ? ' cursor-pointer hover:bg-[var(--surface-muted)]'
                        : '')
                    }
                    style={{
                      borderColor: isStepStart
                        ? 'var(--job-text)'
                        : 'var(--border)',
                    }}
                  >
                    <td className={`${cellPad} pr-2`}>
                      <span className="font-medium">{comp?.name ?? '—'}</span>
                    </td>
                    <td className={`${cellPad} pr-2`}>{d.weight}</td>
                    <td className={`${cellPad} pr-2`}>{d.remarks}</td>
                  </tr>
                )
              })}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}
