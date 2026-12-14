import type { Ref } from 'react'
import { additionalCosts, formatMoney } from '../../lib/bom'
import { MESSAGES } from '../../lib/messages'
import {
  changeLabel,
  changeStyle,
  isInvalidPreview,
  previewInputValue as inputValue,
} from '../../lib/preview'
import { slug } from '../../lib/testids'
import type { BomLine, Item } from '../../lib/types'
import {
  CalculatorBanner,
  CalculatorIcon,
  EmptyState,
  FilledButton,
  JobSheetIcon,
  NumberField,
  OutlineButton,
  PencilIcon,
  SectionCard,
  tabVars,
} from '../ui'
import CostingEditor from './CostingEditor'
import type { useCostingEditor } from './useCostingEditor'
import type { useFormulaCalculator } from './useFormulaCalculator'

type AdditionalCosts = ReturnType<typeof additionalCosts>

export default function FormulaSection({
  item,
  ownLines,
  byId,
  rolledCosts,
  totalWeight,
  formulaCost,
  extra,
  busy,
  sectionRef,
  calculator,
  costing,
  onOpenItem,
  onOpenJobSheet,
}: {
  item: Item
  ownLines: BomLine[]
  byId: Map<string, Item>
  rolledCosts: Map<string, number>
  totalWeight: number
  formulaCost: number
  extra: AdditionalCosts
  busy: boolean
  sectionRef: Ref<HTMLDivElement>
  calculator: ReturnType<typeof useFormulaCalculator>
  costing: ReturnType<typeof useCostingEditor>
  onOpenItem: (item: Item) => void
  onOpenJobSheet: () => void
}) {
  const formulaCalcMode = calculator.active
  const formulaPreviewCosts = calculator.previewCosts
  const setFormulaPreviewCosts = calculator.setPreviewCosts
  const formulaPreviewProduction = calculator.previewProduction
  const setFormulaPreviewProduction = calculator.setPreviewProduction
  const formulaPreviewPackaging = calculator.previewPackaging
  const setFormulaPreviewPackaging = calculator.setPreviewPackaging
  const formulaPreviewAdjustment = calculator.previewAdjustment
  const setFormulaPreviewAdjustment = calculator.setPreviewAdjustment
  const enterFormulaCalculator = calculator.enter
  const exitFormulaCalculator = calculator.exit
  const resetFormulaCalculator = calculator.reset
  const previewUnitCost = calculator.previewUnitCost
  const formulaPreviewCost = calculator.previewFormulaCost
  const formulaPreviewExtra = calculator.previewExtra
  const editingCosting = costing.editing
  const openCostingEditor = costing.open

  return (
  <SectionCard
    sectionRef={sectionRef}
    testId="formula-section"
    tone={item.type}
    calculatorMode={formulaCalcMode}
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-base font-bold">Formula</h3>
      <div className="flex flex-wrap gap-2">
        {ownLines.length > 0 && !formulaCalcMode && (
          <OutlineButton
            tone={item.type}
            onClick={enterFormulaCalculator}
            data-testid="formula-calculator-button"
            className="no-print"
          >
            <CalculatorIcon /> {MESSAGES.calculator}
          </OutlineButton>
        )}
        {formulaCalcMode && (
          <>
            <OutlineButton
              tone={item.type}
              onClick={resetFormulaCalculator}
              data-testid="formula-calculator-reset-button"
              className="no-print"
            >
              Reset
            </OutlineButton>
            <FilledButton
              tone={item.type}
              onClick={exitFormulaCalculator}
              data-testid="formula-calculator-exit-button"
              className="no-print"
            >
              <CalculatorIcon /> {MESSAGES.exitCalculatorMode}
            </FilledButton>
          </>
        )}
        {!editingCosting && !formulaCalcMode && ownLines.length > 0 && (
          <OutlineButton
            tone={item.type}
            onClick={openCostingEditor}
            data-testid="detail-edit-costing-button"
            className="no-print"
          >
            <PencilIcon /> Edit costing
          </OutlineButton>
        )}
        {!formulaCalcMode && (
          <FilledButton
            tone={item.type}
            onClick={onOpenJobSheet}
            data-testid="detail-view-job-sheet-button"
            className="no-print"
          >
            <JobSheetIcon />{' '}
            {ownLines.length === 0 ? 'Create job sheet' : 'View job sheet'}
          </FilledButton>
        )}
      </div>
    </div>
    {formulaCalcMode && (
      <CalculatorBanner
        tone={item.type}
        testId="formula-calculator-banner"
        className="mt-3"
      />
    )}
    {ownLines.length === 0 ? (
      <EmptyState className="mt-2 text-sm">
        {MESSAGES.noFormulaYet}
      </EmptyState>
    ) : (
      <div className="mt-2 flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
        <div className="overflow-x-auto">
          <table data-testid="formula-table" className="w-full text-sm">
            <thead>
              <tr
                className="text-left text-xs"
                style={{ color: 'var(--dim)' }}
              >
                <th className="py-1.5 pr-2 font-medium">Component</th>
                <th className="py-1.5 pr-2 font-medium">Weight (kg)</th>
                <th className="py-1.5 pr-2 font-medium">Composition %</th>
                <th className="py-1.5 pr-2 font-medium">
                  {formulaCalcMode ? 'Preview unit cost' : 'Unit cost'}
                </th>
                <th className="py-1.5 pr-2 text-right font-medium">
                  Standard cost
                </th>
              </tr>
            </thead>
            <tbody>
              {ownLines.map((l) => {
                const comp = byId.get(l.component_id)
                if (!comp) return null
                const unitCost = rolledCosts.get(comp.id) ?? comp.cost
                const previewCost = previewUnitCost(comp.id, unitCost)
                const changed =
                  formulaCalcMode &&
                  Math.abs(previewCost - unitCost) > 0.000000001
                const previewValue =
                  formulaPreviewCosts[comp.id] ?? inputValue(unitCost)
                const invalid = isInvalidPreview(previewValue, 0)
                return (
                  <tr
                    key={l.id}
                    onClick={
                      formulaCalcMode
                        ? undefined
                        : () => onOpenItem(comp)
                    }
                    onKeyDown={
                      formulaCalcMode
                        ? undefined
                        : (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              onOpenItem(comp)
                            }
                          }
                    }
                    tabIndex={formulaCalcMode ? undefined : 0}
                    className={`border-t ${
                      formulaCalcMode
                        ? ''
                        : 'cursor-pointer hover:bg-[var(--surface-muted)]'
                    }`}
                    style={{
                      borderColor: 'var(--border)',
                      background: changed
                        ? 'var(--surface-muted)'
                        : undefined,
                    }}
                  >
                    <td className="py-1.5 pr-2">
                      <span className="font-medium">{comp.name}</span>
                    </td>
                    <td className="py-1.5 pr-2">{l.qty}</td>
                    <td className="py-1.5 pr-2">
                      {totalWeight > 0
                        ? `${((l.qty / totalWeight) * 100).toFixed(2)}%`
                        : '—'}
                    </td>
                    {!formulaCalcMode && (
                      <td
                        className="py-1.5 pr-2"
                        style={
                          unitCost === 0
                            ? { color: 'var(--danger)' }
                            : undefined
                        }
                      >
                        {formatMoney(unitCost)} / {comp.unit}
                      </td>
                    )}
                    {formulaCalcMode && (
                      <td className="py-1.5 pr-2">
                        <div className="flex items-center gap-1">
                          <span>$</span>
                          <NumberField
                            compact
                            invalid={invalid}
                            changed={changed}
                            changedBorderColor={tabVars(item.type).text}
                            min="0"
                            value={previewValue}
                            onChange={(e) =>
                              setFormulaPreviewCosts((prev) => ({
                                ...prev,
                                [comp.id]: e.target.value,
                              }))
                            }
                            aria-label={`Preview unit cost for ${comp.name}`}
                            data-testid={`formula-calculator-cost-${slug(comp.name)}`}
                            className="w-28"
                          />
                          <span>/ {comp.unit}</span>
                        </div>
                      </td>
                    )}
                    <td
                      className="py-1.5 pr-2 text-right font-semibold"
                      style={
                        (formulaCalcMode ? previewCost : unitCost) === 0
                          ? { color: 'var(--danger)' }
                          : undefined
                      }
                    >
                      {formatMoney(
                        totalWeight > 0
                          ? (formulaCalcMode ? previewCost : unitCost) *
                              (l.qty / totalWeight)
                          : 0,
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
            <tfoot>
              <tr
                className="border-t font-semibold"
                style={{ borderColor: 'var(--border)' }}
              >
                <td className="py-1.5 pr-2">Total</td>
                <td className="py-1.5 pr-2">{totalWeight} kg</td>
                <td className="py-1.5 pr-2">
                  {totalWeight > 0 ? '100%' : '—'}
                </td>
                <td className="py-1.5 pr-2"></td>
                <td className="py-1.5 pr-2 text-right">
                  {formatMoney(
                    formulaCalcMode ? formulaPreviewCost : formulaCost,
                  )}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
        {formulaCalcMode && (
          <div
            data-testid="formula-calculator-additional-cost"
            className="no-print grid grid-cols-1 gap-3 py-3 sm:grid-cols-3"
          >
            <label className="flex flex-col gap-1 text-sm font-medium">
              Production cost
              <input
                type="number"
                min="0"
                step="any"
                value={formulaPreviewProduction}
                onChange={(e) =>
                  setFormulaPreviewProduction(e.target.value)
                }
                data-testid="formula-calculator-production-cost"
                style={
                  isInvalidPreview(formulaPreviewProduction, 0)
                    ? { borderColor: 'var(--danger)' }
                    : undefined
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Packaging cost
              <input
                type="number"
                min="0"
                step="any"
                value={formulaPreviewPackaging}
                onChange={(e) =>
                  setFormulaPreviewPackaging(e.target.value)
                }
                data-testid="formula-calculator-packaging-cost"
                style={
                  isInvalidPreview(formulaPreviewPackaging, 0)
                    ? { borderColor: 'var(--danger)' }
                    : undefined
                }
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              Adjustment cost %
              <input
                type="number"
                step="any"
                value={formulaPreviewAdjustment}
                onChange={(e) =>
                  setFormulaPreviewAdjustment(e.target.value)
                }
                data-testid="formula-calculator-adjustment-pct"
                style={
                  isInvalidPreview(formulaPreviewAdjustment)
                    ? { borderColor: 'var(--danger)' }
                    : undefined
                }
              />
              <span
                className="text-xs font-normal"
                style={{ color: 'var(--dim)' }}
              >
                Adjustment:{' '}
                {formatMoney(formulaPreviewExtra.adjustment)} /{' '}
                {item.unit}
              </span>
            </label>
          </div>
        )}
        {!formulaCalcMode &&
          (extra.production > 0 ||
            extra.packaging > 0 ||
            extra.adjustment !== 0) && (
          <div>
            {extra.production > 0 && (
              <div
                className="flex justify-end py-2 text-sm"
                style={{ color: 'var(--dim)' }}
              >
                Production cost: {formatMoney(extra.production)} /{' '}
                {item.unit}
              </div>
            )}
            {extra.packaging > 0 && (
              <div
                className="flex justify-end py-2 text-sm"
                style={{ color: 'var(--dim)' }}
              >
                Packaging cost: {formatMoney(extra.packaging)} /{' '}
                {item.unit}
              </div>
            )}
            {extra.adjustment !== 0 && (
              <div
                className="flex justify-end py-2 text-sm"
                style={{ color: 'var(--dim)' }}
              >
                Adjustment ({item.adjustment_pct}%):{' '}
                {formatMoney(extra.adjustment)} / {item.unit}
              </div>
            )}
          </div>
        )}
        {formulaCalcMode ? (
          <div
            data-testid="formula-calculator-summary"
            className="flex flex-wrap items-baseline justify-end gap-x-3 py-2 text-sm"
          >
            <span style={{ color: 'var(--dim)' }}>
              Current {formatMoney(extra.total)} / {item.unit}
            </span>
            <span aria-hidden="true">→</span>
            <span className="font-semibold">
              Preview {formatMoney(formulaPreviewExtra.total)} /{' '}
              {item.unit}
            </span>
            <span
              style={changeStyle(
                formulaPreviewExtra.total - extra.total,
              )}
            >
              ({changeLabel(extra.total, formulaPreviewExtra.total)})
            </span>
          </div>
        ) : (
          <div className="flex justify-end py-2 text-sm font-semibold">
            Total cost: {formatMoney(extra.total)} / {item.unit}
          </div>
        )}
      </div>
    )}
    <CostingEditor item={item} busy={busy} costing={costing} />
    </SectionCard>
  )
}
