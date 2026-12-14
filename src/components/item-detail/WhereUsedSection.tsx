import type { Ref } from 'react'
import { formatMoney } from '../../lib/bom'
import { MESSAGES } from '../../lib/messages'
import {
  changeLabel,
  changeStyle,
  isInvalidPreview,
  previewInputValue as inputValue,
  signedMoney,
} from '../../lib/preview'
import { slug } from '../../lib/testids'
import { TYPE_LABEL, type BomLine, type Item } from '../../lib/types'
import {
  CalculatorBanner,
  CalculatorIcon,
  EmptyState,
  FilledButton,
  NumberField,
  OutlineButton,
  SectionCard,
} from '../ui'
import type { useWhereUsedCalculator } from './useWhereUsedCalculator'

export default function WhereUsedSection({
  item,
  whereUsed,
  byId,
  rolled,
  sectionRef,
  calculator,
  onOpenItem,
}: {
  item: Item
  whereUsed: BomLine[]
  byId: Map<string, Item>
  rolled: number
  sectionRef: Ref<HTMLDivElement>
  calculator: ReturnType<typeof useWhereUsedCalculator>
  onOpenItem: (item: Item) => void
}) {
  const whereCalcMode = calculator.active
  const wherePreviewCost = calculator.previewCost
  const setWherePreviewCost = calculator.setPreviewCost
  const enterWhereCalculator = calculator.enter
  const exitWhereCalculator = calculator.exit
  const wherePreviewUnitCost = calculator.previewUnitCost
  const wherePreviewRows = calculator.previewRows

  return (
<SectionCard
  sectionRef={sectionRef}
  testId="where-used-section"
  tone={item.type}
  calculatorMode={whereCalcMode}
>
  <div className="flex flex-wrap items-center justify-between gap-2">
    <h3 className="text-base font-bold">Where used</h3>
    {whereUsed.length > 0 &&
      (whereCalcMode ? (
        <div className="flex flex-wrap gap-2">
          <OutlineButton
            tone={item.type}
            onClick={() => setWherePreviewCost(inputValue(rolled))}
            data-testid="where-used-calculator-reset-button"
            className="no-print"
          >
            Reset
          </OutlineButton>
          <FilledButton
            tone={item.type}
            onClick={exitWhereCalculator}
            data-testid="where-used-calculator-exit-button"
            className="no-print"
          >
            <CalculatorIcon /> {MESSAGES.exitCalculatorMode}
          </FilledButton>
        </div>
      ) : (
        <OutlineButton
          tone={item.type}
          onClick={enterWhereCalculator}
          data-testid="where-used-calculator-button"
          className="no-print"
        >
          <CalculatorIcon /> {MESSAGES.calculator}
        </OutlineButton>
      ))}
  </div>
  {whereUsed.length === 0 ? (
    <EmptyState className="mt-2 text-sm">
      {MESSAGES.notUsedInAnyFormulaYet}
    </EmptyState>
  ) : whereCalcMode ? (
    <div data-testid="where-used-calculator">
      <CalculatorBanner
        tone={item.type}
        testId="where-used-calculator-banner"
        className="mt-3"
      />
      <div className="no-print mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        <span style={{ color: 'var(--dim)' }}>
          Current {formatMoney(rolled)} / {item.unit}
        </span>
        <span aria-hidden="true">→</span>
        <label className="flex items-center gap-2 font-medium">
          Preview
          <span className="flex items-center gap-1">
            <span>$</span>
            <NumberField
              invalid={isInvalidPreview(wherePreviewCost, 0)}
              min="0"
              value={wherePreviewCost}
              onChange={(e) => setWherePreviewCost(e.target.value)}
              aria-label={`Preview unit cost for ${item.name}`}
              data-testid="where-used-calculator-cost"
              className="w-32"
            />
            <span>/ {item.unit}</span>
          </span>
        </label>
        <span
          className="font-semibold"
          style={changeStyle(wherePreviewUnitCost - rolled)}
        >
          {changeLabel(rolled, wherePreviewUnitCost)}
        </span>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table
          data-testid="where-used-calculator-table"
          className="w-full text-sm"
        >
          <thead>
            <tr
              className="text-left text-xs"
              style={{ color: 'var(--dim)' }}
            >
              <th className="py-1.5 pr-2 font-medium">Used in</th>
              <th className="py-1.5 pr-2 font-medium">Type</th>
              <th className="py-1.5 pr-2 font-medium">
                Composition %
              </th>
              <th className="py-1.5 pr-2 font-medium">
                Preview total cost
              </th>
              <th className="py-1.5 pr-2 text-right font-medium">
                Change
              </th>
            </tr>
          </thead>
          <tbody>
            {wherePreviewRows.map(
              ({
                line: l,
                parent,
                composition,
                previewTotal,
                change,
              }) => (
                <tr
                  key={l.id}
                  data-testid={`where-used-calculator-${slug(parent.name)}`}
                  className="border-t"
                  style={{
                    borderColor: 'var(--border)',
                    background:
                      Math.abs(change) > 0.000000001
                        ? 'var(--surface-muted)'
                        : undefined,
                  }}
                >
                  <td className="py-1.5 pr-2 font-medium">
                    {parent.name}
                  </td>
                  <td
                    className="py-1.5 pr-2 text-xs"
                    style={{ color: 'var(--dim)' }}
                  >
                    {TYPE_LABEL[parent.type]}
                  </td>
                  <td className="py-1.5 pr-2">
                    {(composition * 100).toFixed(2)}%
                  </td>
                  <td className="py-1.5 pr-2 font-semibold">
                    {formatMoney(previewTotal)} / {parent.unit}
                  </td>
                  <td
                    className="py-1.5 pr-2 text-right font-semibold"
                    style={changeStyle(change)}
                  >
                    {signedMoney(change)}
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs" style={{ color: 'var(--dim)' }}>
        {MESSAGES.directImpactOnly}
      </p>
    </div>
  ) : (
    <div className="mt-2 flex flex-col divide-y">
      {whereUsed.map((l) => {
        const parent = byId.get(l.item_id)
        if (!parent) return null
        return (
          <button
            key={l.id}
            type="button"
            onClick={() => onOpenItem(parent)}
            data-testid={`where-used-${slug(parent.name)}`}
            className="flex cursor-pointer flex-wrap items-center gap-2 py-2 text-left hover:bg-[var(--surface-muted)]"
          >
            <span className="font-medium">{parent.name}</span>
            <span
              className="text-xs"
              style={{ color: 'var(--dim)' }}
            >
              {TYPE_LABEL[parent.type]}
            </span>
            <span className="ml-auto text-sm">
              {l.qty} {item.unit} per unit
            </span>
          </button>
        )
      })}
    </div>
  )}
</SectionCard>

  )
}
