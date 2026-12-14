import { MESSAGES } from '../../lib/messages'
import { slug } from '../../lib/testids'
import type { Item } from '../../lib/types'
import SearchSelect from '../SearchSelect'
import {
  CalculatorIcon,
  FilledButton,
  NumberField,
  OutlineButton,
  PencilIcon,
  PrintIcon,
  calculatorSectionStyle,
} from '../ui'
import type { useJobSheetCalculator } from './useJobSheetCalculator'

type SelectedType = 'semi' | 'finished_goods' | ''

/** Type + item picker row for the job sheet tab. */
export function JobSheetPicker({
  selectedType,
  onTypeChange,
  itemSearch,
  onItemSearchChange,
  selectedItemId,
  pickerOpen,
  onPickerOpenChange,
  itemOptions,
  filteredOptions,
  onSelectItem,
  onClearItem,
}: {
  selectedType: SelectedType
  onTypeChange: (type: SelectedType) => void
  itemSearch: string
  onItemSearchChange: (value: string) => void
  selectedItemId: string
  pickerOpen: boolean
  onPickerOpenChange: (open: boolean) => void
  itemOptions: Item[]
  filteredOptions: Item[]
  onSelectItem: (id: string) => void
  onClearItem: () => void
}) {
  return (
    <div className="no-print flex flex-col gap-2 sm:flex-row sm:items-center">
      <select
        value={selectedType}
        onChange={(e) => onTypeChange(e.target.value as SelectedType)}
        aria-label="Type"
        data-testid="job-type-select"
        className="sm:flex-1"
      >
        <option value="">Select type</option>
        <option value="semi">Semi-finished</option>
        <option value="finished_goods">Finished goods</option>
      </select>
      <SearchSelect
        value={itemSearch}
        onChange={(v) => {
          onItemSearchChange(v)
          onPickerOpenChange(true)
        }}
        selected={selectedItemId !== ''}
        open={pickerOpen && selectedType !== ''}
        onFocus={() => {
          onPickerOpenChange(true)
          if (selectedItemId !== '') onItemSearchChange('')
        }}
        onBlur={() => {
          window.setTimeout(() => {
            onPickerOpenChange(false)
            if (selectedItemId !== '') {
              const chosen = itemOptions.find((it) => it.id === selectedItemId)
              if (chosen) onItemSearchChange(chosen.name)
            }
          }, 150)
        }}
        placeholder={
          selectedType === ''
            ? 'Select a type first'
            : selectedType === 'semi'
              ? 'Select semi-finished'
              : 'Select finished goods'
        }
        ariaLabel="Search and select an item for its job sheet"
        testid="job-item-select"
        disabled={selectedType === ''}
        clearLabel="Clear selected item"
        onClear={onClearItem}
        className="sm:flex-1"
      >
        {filteredOptions.length === 0 ? (
          <p className="px-3 py-2 text-sm" style={{ color: 'var(--dim)' }}>
            {MESSAGES.noItemsMatchSearch}
          </p>
        ) : (
          filteredOptions.map((it) => (
            <button
              key={it.id}
              type="button"
              data-testid={`job-item-option-${slug(it.name)}`}
              onMouseDown={(e) => {
                e.preventDefault()
                onSelectItem(it.id)
              }}
              className="flex w-full cursor-pointer flex-wrap items-baseline gap-x-2 px-3 py-2 text-left text-sm hover:opacity-80"
              style={{
                background:
                  selectedItemId === it.id
                    ? 'var(--surface-muted)'
                    : 'transparent',
              }}
            >
              <span className="font-medium">{it.name}</span>
            </button>
          ))
        )}
      </SearchSelect>
    </div>
  )
}

/** Total weight + Print / Calculator / Edit row (read-only sheet). */
export function JobSheetActions({
  originalTotal,
  calculator,
  onEdit,
}: {
  originalTotal: number
  calculator: ReturnType<typeof useJobSheetCalculator>
  onEdit: () => void
}) {
  const calculatorMode = calculator.active
  return (
    <div
      data-testid="job-calculator-section"
      className={
        calculatorMode
          ? 'flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 sm:p-4'
          : 'flex flex-wrap items-center justify-between gap-2'
      }
      style={calculatorMode ? calculatorSectionStyle('job', true) : undefined}
    >
      <div className="text-sm">
        <span style={{ color: 'var(--dim)' }}>Total weight: </span>
        {calculatorMode ? (
          <span className="inline-flex items-center gap-1">
            <NumberField
              min="0"
              step="1"
              value={calculator.calcTotal}
              onChange={(e) => calculator.setCalcTotal(e.target.value)}
              aria-label="Total weight in kg"
              data-testid="job-calculator-total-input"
              className="w-24"
            />
            <span>kg</span>
          </span>
        ) : (
          <span className="font-semibold">{originalTotal} kg</span>
        )}
      </div>
      <div className="flex gap-2">
        <OutlineButton
          tone="job"
          onClick={() => window.print()}
          data-testid="job-print-button"
          className="no-print"
        >
          <PrintIcon /> Print
        </OutlineButton>
        <FilledButton
          tone="job"
          onClick={calculator.toggle}
          aria-pressed={calculatorMode}
          data-testid="job-calculator-button"
          className="no-print"
        >
          <CalculatorIcon />{' '}
          {calculatorMode ? MESSAGES.exitCalculatorMode : MESSAGES.calculator}
        </FilledButton>
        <FilledButton
          tone="job"
          onClick={onEdit}
          data-testid="job-edit-button"
          className="no-print"
        >
          <PencilIcon /> Edit job sheet
        </FilledButton>
      </div>
    </div>
  )
}
