import { formatMoney } from '../lib/bom'
import { emptyJobSheetStep } from '../lib/jobsheet'
import { MESSAGES } from '../lib/messages'
import { TYPE_LABEL, type BomLine, type Item, type ItemType } from '../lib/types'
import JobSheetEditor from './JobSheetEditor'
import {
  AddIcon,
  AlertDialog,
  CloseIconButton,
  ErrorBox,
  FilledButton,
  NumberField,
  OutlineButton,
  SaveIcon,
  SectionCard,
} from './ui'
import CodeField from './item-form/CodeField'
import { useItemForm } from './item-form/useItemForm'

export default function ItemForm({
  type,
  item,
  items,
  lines,
  rolledCosts,
  displayName,
  onClose,
  onSaved,
}: {
  type: ItemType
  item?: Item
  items: Item[]
  lines: BomLine[]
  rolledCosts: Map<string, number>
  displayName: string
  onClose: () => void
  onSaved: () => void
}) {
  const form = useItemForm({
    type,
    item,
    items,
    lines,
    rolledCosts,
    displayName,
    onSaved,
  })
  const { editing, busy } = form

  return (
    <SectionCard testId="item-form" className="relative">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">
            {editing
              ? `Edit ${item!.name}`
              : `Create new ${TYPE_LABEL[type].toLowerCase()}`}
          </h2>
        </div>
        <CloseIconButton
          onClick={onClose}
          label="Close form"
          testid="form-close-button"
        />
      </div>

      <div className="mt-3 flex flex-col gap-3">
        <CodeField
          name={form.name}
          onNameChange={form.setName}
          onBlur={form.onCodeBlur}
          isVerified={form.isCodeVerified}
          duplicateCode={form.codeDuplicate}
        />
        <label className="flex flex-col gap-1 text-sm font-medium">
          Category{editing ? '' : ' *'}
          <select
            value={form.category}
            onChange={(e) => form.setCategory(e.target.value)}
            data-testid="form-category"
          >
            <option value="">— Select a category —</option>
            {form.categoryOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium">
          Description
          <textarea
            value={form.description}
            onChange={(e) => form.setDescription(e.target.value)}
            placeholder="Description"
            rows={2}
            data-testid="form-description"
          />
        </label>
        {type === 'raw' && (
          <label className="flex flex-col gap-1 text-sm font-medium">
            Unit cost *
            <NumberField
              min="0"
              value={form.cost}
              onChange={(e) => form.setCost(e.target.value)}
              placeholder="0.00"
              data-testid="form-unit-cost"
            />
          </label>
        )}
        {type !== 'raw' && (
          <div
            data-testid="form-job-sheet-box"
            className="flex flex-col gap-3 rounded-xl border p-3 sm:p-4"
            style={{ borderColor: 'var(--job-text)', background: 'var(--job-bg)' }}
          >
            <div className="text-sm font-medium">Job Sheet *</div>
            {!form.sheetLoaded ? (
              <p className="text-sm" style={{ color: 'var(--dim)' }}>
                {MESSAGES.loadingJobSheet}
              </p>
            ) : (
              <JobSheetEditor
                steps={form.sheetSteps}
                onChange={form.setSheetSteps}
                onDeleteStep={(key) =>
                  form.setSheetSteps((prev) => prev.filter((s) => s.key !== key))
                }
                components={form.editorComponents}
                disabled={busy}
                testidPrefix="form-job"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <FilledButton
                tone="job"
                type="button"
                onClick={() =>
                  form.setSheetSteps((prev) => [...prev, emptyJobSheetStep()])
                }
                disabled={busy || !form.sheetLoaded}
                data-testid="form-job-create-step-button"
              >
                <AddIcon /> Add new step
              </FilledButton>
              <div
                className="flex flex-col items-end text-sm"
                style={{ color: 'var(--dim)' }}
              >
                <div>Total weight: {form.formTotalWeight} kg</div>
                <div>
                  Total cost: {formatMoney(form.formRolledCost)} / kg
                  {(form.formAdditional.production > 0 ||
                    form.formAdditional.packaging > 0 ||
                    form.formAdditional.adjustment !== 0) && (
                    <span>
                      {' '}
                      (formula {formatMoney(form.formFormulaCost)}
                      {form.formAdditional.production > 0 &&
                        ` + production ${formatMoney(form.formAdditional.production)}`}
                      {form.formAdditional.packaging > 0 &&
                        ` + packaging ${formatMoney(form.formAdditional.packaging)}`}
                      {form.formAdditional.adjustment !== 0 &&
                        ` + adjustment ${formatMoney(form.formAdditional.adjustment)}`}
                      )
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {form.error && <ErrorBox messages={[form.error]} />}

        <AlertDialog
          open={form.duplicateCode !== null}
          title={MESSAGES.codeAlreadyExists}
          message={
            form.duplicateCode !== null
              ? MESSAGES.unableToCreateDuplicateCode(form.duplicateCode)
              : ''
          }
          onClose={() => form.setDuplicateCode(null)}
          testid="form-duplicate-code-dialog"
        />

        <AlertDialog
          open={form.saveError !== null}
          title={MESSAGES.cannotSave}
          message={form.saveError ?? ''}
          onClose={() => form.setSaveError(null)}
          testid="form-save-error-dialog"
        />

        <div className="flex flex-wrap items-center justify-end gap-2">
          <OutlineButton
            tone={type}
            type="button"
            onClick={onClose}
            disabled={busy}
            data-testid="form-cancel-button"
          >
            Cancel
          </OutlineButton>
          <FilledButton
            tone={type}
            onClick={() => void form.save()}
            disabled={busy}
            data-testid="form-save-button"
          >
            <SaveIcon /> {busy ? MESSAGES.saving : editing ? 'Save changes' : 'Save'}
          </FilledButton>
        </div>
      </div>
    </SectionCard>
  )
}
