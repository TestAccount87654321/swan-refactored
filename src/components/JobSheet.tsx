import { useMemo, useState } from 'react'
import { allowedComponentTypes, wouldCreateCycle } from '../lib/bom'
import { MESSAGES } from '../lib/messages'
import type { BomLine, Item } from '../lib/types'
import JobSheetEditor from './JobSheetEditor'
import {
  AddIcon,
  AlertDialog,
  AuditCard,
  CalculatorBanner,
  ConfirmDialog,
  EmptyState,
  ErrorBox,
  FilledButton,
  OutlineButton,
  PrintHeader,
  SaveIcon,
} from './ui'
import { JobSheetActions, JobSheetPicker } from './job-sheet/JobSheetToolbar'
import { useJobSheetCalculator } from './job-sheet/useJobSheetCalculator'
import { useJobSheetData } from './job-sheet/useJobSheetData'

/**
 * Every semi-finished or finished good has exactly one job sheet.
 * Saved sheets show read-only with audit + Edit; editing saves every
 * step at once and rewrites the formula. Unsaved edits are kept in
 * memory when switching items.
 */
export default function JobSheet({
  items,
  lines,
  displayName,
  initialItem,
  onChanged,
  onOpenItem,
}: {
  items: Item[]
  lines: BomLine[]
  displayName: string
  initialItem?: { type: 'semi' | 'finished_goods'; id: string } | null
  onChanged?: () => void
  onOpenItem: (id: string) => void
}) {
  const [selectedType, setSelectedType] = useState<'semi' | 'finished_goods' | ''>(
    initialItem?.type ?? '',
  )
  const [selectedItemId, setSelectedItemId] = useState(initialItem?.id ?? '')
  const [itemSearch, setItemSearch] = useState(() => {
    const target = initialItem ? items.find((i) => i.id === initialItem.id) : undefined
    return target?.name ?? ''
  })
  const [itemPickerOpen, setItemPickerOpen] = useState(false)
  const selectedItem = items.find((i) => i.id === selectedItemId)

  const data = useJobSheetData({
    items,
    lines,
    displayName,
    selectedItemId,
    selectedItem,
    onChanged,
  })
  const calculator = useJobSheetCalculator({
    selectedItemId,
    editing: data.editing,
    originalTotal: data.originalTotal,
    editorSteps: data.editorSteps,
  })

  const components = useMemo(() => {
    if (selectedType === '' || selectedItemId === '') return { raw: [], semi: [] }
    const allowed = allowedComponentTypes(selectedType)
    const list = items
      .filter((i) => allowed.includes(i.type))
      .filter((i) => i.id !== selectedItemId)
      .filter(
        (i) => !wouldCreateCycle(selectedItemId, [{ component_id: i.id, qty: 1 }], lines),
      )
      .sort((a, b) => a.name.localeCompare(b.name))
    return {
      raw: list.filter((i) => i.type === 'raw'),
      semi: list.filter((i) => i.type === 'semi'),
    }
  }, [items, lines, selectedType, selectedItemId])

  const itemOptions = useMemo(() => {
    if (selectedType === '') return []
    return items
      .filter((i) => i.type === selectedType)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [items, selectedType])

  const itemPickerFiltered = useMemo(() => {
    const q = itemSearch.trim().toLowerCase()
    return itemOptions.filter((it) => q === '' || it.name.toLowerCase().includes(q))
  }, [itemOptions, itemSearch])

  const selectPickerItem = (id: string) => {
    const chosen = itemOptions.find((it) => it.id === id)
    if (!chosen) return
    setSelectedItemId(id)
    setItemSearch(chosen.name)
    setItemPickerOpen(false)
    data.setError(null)
  }

  const clearPicker = () => {
    setSelectedItemId('')
    setItemSearch('')
    setItemPickerOpen(false)
  }

  if (data.loading) {
    return (
      <p className="py-16 text-center text-sm" style={{ color: 'var(--dim)' }}>
        {MESSAGES.loading}
      </p>
    )
  }

  if (data.loadError) {
    return (
      <div className="py-8">
        <ErrorBox messages={[data.loadError]} />
        <div className="mt-3 flex justify-end">
          <FilledButton tone="job" onClick={data.load}>
            Retry
          </FilledButton>
        </div>
      </div>
    )
  }

  return (
    <div data-testid="job-sheet" className="flex flex-col gap-3">
      <JobSheetPicker
        selectedType={selectedType}
        onTypeChange={(type) => {
          setSelectedType(type)
          setSelectedItemId('')
          setItemSearch('')
          data.setError(null)
        }}
        itemSearch={itemSearch}
        onItemSearchChange={(v) => {
          setItemSearch(v)
          if (selectedItemId) setSelectedItemId('')
        }}
        selectedItemId={selectedItemId}
        pickerOpen={itemPickerOpen}
        onPickerOpenChange={setItemPickerOpen}
        itemOptions={itemOptions}
        filteredOptions={itemPickerFiltered}
        onSelectItem={selectPickerItem}
        onClearItem={clearPicker}
      />

      {selectedItemId !== '' && (
        <>
          <PrintHeader />
          <h2 className="print-only text-lg font-semibold">
            Job sheet — {selectedItem?.name ?? ''}
          </h2>
        </>
      )}

      {selectedItemId !== '' && !data.editing && data.hasSavedSheet && (
        <JobSheetActions
          originalTotal={data.originalTotal}
          calculator={calculator}
          onEdit={() => data.setEditing(true)}
        />
      )}

      {calculator.active && selectedItemId !== '' && !data.editing && (
        <CalculatorBanner tone="job" testId="job-calculator-banner" />
      )}

      {selectedItemId === '' ? (
        <EmptyState>{MESSAGES.selectItemForJobSheet}</EmptyState>
      ) : (
        <>
          {data.displayedSteps.length === 0 && (
            <EmptyState>{MESSAGES.noStepsYet(selectedItem?.name)}</EmptyState>
          )}

          <JobSheetEditor
            steps={calculator.displaySteps}
            onChange={data.handleEditorChange}
            onDeleteStep={(key) => data.setDeleteStepId(key)}
            components={components}
            readOnly={!data.editing}
            disabled={data.savingAll || data.busyStep !== null}
            testidPrefix="job"
            onOpenItem={onOpenItem}
            calculatorMode={calculator.active}
          />

          {data.editing && (
            <div className="no-print flex flex-wrap items-center gap-2">
              <FilledButton
                tone="job"
                onClick={() => void data.createStep()}
                disabled={data.creating}
                data-testid="job-create-step-button"
              >
                <AddIcon /> Add new step
              </FilledButton>
              <div className="ml-auto flex gap-2">
                <OutlineButton
                  tone="job"
                  onClick={data.cancelAll}
                  disabled={data.savingAll}
                  data-testid="job-cancel-button"
                >
                  Cancel
                </OutlineButton>
                <FilledButton
                  tone="job"
                  onClick={() => void data.saveAll()}
                  disabled={
                    data.savingAll ||
                    !data.displayedSteps.some((s) => data.isDirty(s.id))
                  }
                  data-testid="job-save-button"
                >
                  <SaveIcon /> Save
                </FilledButton>
              </div>
            </div>
          )}

          {!data.editing &&
            !calculator.active &&
            data.hasSavedSheet &&
            data.sheetAudit !== null && (
              <AuditCard
                testId="job-sheet-audit"
                className="no-print"
                createdBy={data.sheetAudit.createdBy}
                createdOn={data.sheetAudit.createdOn}
                modifiedBy={data.sheetAudit.modifiedBy}
                modifiedOn={data.sheetAudit.modifiedOn}
              />
            )}
        </>
      )}

      {data.error && <ErrorBox messages={[data.error]} />}

      <AlertDialog
        open={data.saveError !== null}
        title={MESSAGES.cannotSave}
        message={data.saveError ?? ''}
        onClose={() => data.setSaveError(null)}
        testid="job-save-error-dialog"
      />

      <ConfirmDialog
        open={data.deleteStepId !== null}
        title={MESSAGES.deleteStepTitle(
          data.displayedSteps.findIndex((s) => s.id === data.deleteStepId) + 1,
        )}
        message={MESSAGES.deleteStepMessage}
        confirmLabel={MESSAGES.delete}
        busy={data.busyStep !== null}
        onConfirm={() => data.deleteStepId && void data.deleteStep(data.deleteStepId)}
        onCancel={() => data.setDeleteStepId(null)}
        testid="delete-step-dialog"
      />
    </div>
  )
}
