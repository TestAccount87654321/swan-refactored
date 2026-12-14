/**
 * Shared user-facing messages.
 *
 * Keep wording here so every component reuses the same text instead of
 * copying strings around the repo. Dynamic messages are functions.
 */
export const MESSAGES = {
  calculatorPreview:
    'Preview only — not saved. Exit calculator mode to reset.',
  directImpactOnly: 'Direct parents only.',

  cannotSave: 'Cannot save',
  cannotDelete: 'Cannot delete',
  codeAlreadyExists: 'Code already exists',
  delete: 'Delete',
  reset: 'Reset',
  clearSearch: 'Clear search',
  clickToSort: 'Click to sort',
  noItemsMatchSearch: 'No items match — try another search.',
  noItemsMatchTheSearch: 'No items match the search.',
  noItemsYet: 'No items yet. Use “Create new” to add one.',
  noFormulaYet: 'No formula yet.',
  notUsedInAnyFormulaYet: 'Not used in any formula yet.',
  selectItemForJobSheet:
    'Select a semi-finished or finished good above to see its job sheet.',
  onlyAdminsBackupData: 'Only admins can access Backup & data.',
  lockedOutsideOfficeHours: 'This app is locked outside office hours.',
  pastMonthReadOnly: 'Past month — read-only snapshot.',
  noStockTakeForMonth: 'No stock take recorded for this month.',
  stockNotSavedOrResetYet: 'Not saved or reset yet.',
  formulasCsvColumns:
    'Formulas CSV columns: parent_code, component_code, qty.',
  notSwanBomBackup: 'That file is not a Swan BOM backup.',
  componentCannotBeEmpty: 'Component cannot be empty.',
  everyWeightZeroOrMore: 'Every weight must be zero or more.',
  selectedItemNoLongerExists: 'A selected item no longer exists.',
  jobSheetStillLoading:
    'The job sheet is still loading — please wait and try again.',
  stockQuantityZeroOrMore: 'Stock quantity must be zero or more.',
  productionCostZeroOrMore: 'Production cost must be zero or more.',
  packagingCostZeroOrMore: 'Packaging cost must be zero or more.',
  adjustmentCostMustBeNumber: 'Adjustment cost % must be a number.',
  nameLookupFailed: 'Could not look up that name. Try your email instead.',
  deleteStepMessage:
    'This will permanently delete this step and all its lines. This cannot be undone.',
  resetStockTitle: 'Reset all stock to 0?',
  resetStockMessage:
    "This will set every semi-finished and finished good's stock amount to 0 and save it. This cannot be undone.",
  restoreBackupTitle: 'Restore from backup?',
  restoreBackupConfirm: 'Yes, replace all data',

  codeAlreadyInUse: (code: string) => `Code ${code} is already in use.`,
  deleteItemTitle: (name: string) => `Delete ${name}?`,
  deleteItemMessage: (name: string) =>
    `This will permanently delete ${name} and its formula. This cannot be undone.`,
  deleteStepTitle: (step: number) => `Delete Step ${step}?`,
  restoreBackupMessage: (
    fileName: string | undefined,
    itemCount: number,
    lineCount: number,
  ) =>
    `Restoring ${fileName} will replace all ${itemCount} items, ${lineCount} formula lines and all job sheets. This cannot be undone.`,
  rowsSkippedTitle: (count: number) =>
    `${count} ${count === 1 ? 'row was' : 'rows were'} skipped:`,
  codeRequired: 'Code is required.',
  codeCapitalLettersNumbers:
    'Code must contain only capital letters and numbers.',
  categoryRequired: 'Category is required.',
  categoryFormat: 'Category must be 1–3 capital letters or numbers.',
  unitCostZeroOrMore: 'Unit cost must be zero or more.',
  stockOnHandZeroOrMore: 'Stock on hand must be zero or more.',
  rawMaterialsHaveNoFormula: 'Raw materials have no formula.',
  semiFormulaRequired:
    'A semi-finished good must have one or more raw materials or semi-finished goods in its formula.',
  finishedFormulaRequired:
    'A finished good must have one or more raw materials or semi-finished goods in its formula.',
  everyFormulaLineNeedsItem: 'Every formula line needs an item.',
  sameItemOnceInFormula:
    'The same item can only appear once in a formula.',
  everyFormulaQuantityAboveZero:
    'Every formula quantity must be above zero.',
  semiMadeFrom:
    'A semi-finished good can only be made from raw materials or semi-finished goods.',
  finishedMadeFrom:
    'A finished good can only be made from raw materials or semi-finished goods.',
  formulaCircular:
    'This formula would create a circular reference. Choose different items.',
  jobSheetCircular:
    'This job sheet would create a circular reference. Choose different items.',
  everyJobSheetWeightZeroOrMore:
    'Every job sheet weight must be zero or more.',
  addAtLeastOneJobSheetLine: 'Add at least one line to the job sheet.',
  couldNotLoadJobSheet: 'Could not load the job sheet.',
  couldNotCreateStep: 'Could not create the step.',
  stepDeletedFormulaNotUpdated:
    'The step was deleted, but the formula could not be updated. Edit and save the job sheet again to sync it.',
  couldNotDeleteStep: 'Could not delete the step.',
  couldNotSaveJobSheet: 'Could not save the job sheet.',
  couldNotSaveItem: 'Could not save the item.',
  couldNotSaveCosts: 'Could not save the costs.',
  couldNotReadFile: 'Could not read the file.',
  backupFailed: 'Backup failed.',
  importFailed: 'Import failed.',
  restoreFailed: 'Restore failed.',
  downloadBackupHelp:
    'Download a full JSON backup of all items, formulas and job sheets. Keep it somewhere safe.',
  downloadCsvHelp:
    'Download the data as spreadsheets — one file for items, one for formulas. Audit columns are included.',
  importHelp:
    'Import items first, then formulas. Rows with errors are skipped and listed below.',
  restoreHelp:
    'Replaces ALL current data with the contents of a backup file. This cannot be undone — download a fresh backup first.',
  staffSignInOfficeHours:
    'Staff sign-in is only available on weekdays during office hours (9am–6pm, Singapore time). Please try again during office hours.',
  couldNotUpdateStock: 'Could not update stock.',
  couldNotSaveCosting: 'Could not save costing.',
  couldNotDeleteItem: 'Could not delete the item.',
  couldNotSaveStockTake: 'Could not save the stock take.',
  couldNotResetStockTake: 'Could not reset the stock take.',
  noSemiOrFinishedYet: 'No semi-finished or finished goods yet.',
  couldNotLoadData: 'Could not load data.',
  importCategoryFormat:
    'category must be 1–3 capital letters or numbers.',
  importTypeRequired:
    'type is required — put raw, semi or finished goods (FG, SF or RM work too) in the type column.',
  importCodeRequired: 'code is required.',
  importCostsInvalid:
    'cost, production cost, packaging cost and stock must be zero or more; adjustment % must be a number.',

  cannotDeleteUsedItem: (name: string) =>
    `Cannot delete ${name} — it is used in one or more formulas. Remove it from those formulas first.`,
  unableToCreateDuplicateCode: (code: string) =>
    `Unable to create ${code} because this code already exists.`,
  costForItemZeroOrMore: (name: string) =>
    `Cost for ${name} must be zero or more.`,
  stockForItemZeroOrMore: (name: string) =>
    `Stock for ${name} must be zero or more.`,
  noStaffMemberNamed: (id: string) =>
    `No staff member named "${id}". Try your email instead.`,
  newCategoriesCreated: (categories: string[]) =>
    ` New categories created: ${categories.join(', ')}.`,
  fullBackupDownloaded: (
    itemCount: number,
    lineCount: number,
    stepCount: number,
    stepLineCount: number,
  ) =>
    `Full backup downloaded (${itemCount} items, ${lineCount} formula lines, ${stepCount} job steps, ${stepLineCount} job sheet lines).`,
  restoredFromBackup: (
    itemCount: number,
    lineCount: number,
    stepCount: number,
    stepLineCount: number,
  ) =>
    `Restored from backup: ${itemCount} items, ${lineCount} formula lines, ${stepCount} job steps, ${stepLineCount} job sheet lines.`,
  noStockTakeRecordedFor: (month: string) =>
    `No stock take recorded for ${month}.`,
  rowUnknownCode: (row: number) =>
    `Row ${row}: unknown parent or item code.`,
  rowQtyAboveZero: (row: number) => `Row ${row}: qty must be above zero.`,
  rowRawMaterialsHaveNoFormula: (row: number) =>
    `Row ${row}: raw materials have no formula.`,
  rowWrongItemType: (row: number, parent: string, component: string) =>
    `Row ${row}: ${parent} cannot use ${component} — wrong item type.`,
  rowAlreadyInFormula: (row: number, component: string, parent: string) =>
    `Row ${row}: ${component} is already in ${parent}'s formula.`,
  rowCircularFormula: (row: number, component: string, parent: string) =>
    `Row ${row}: adding ${component} to ${parent} would create a circular formula.`,

  importResult: (
    label: string,
    inserted: number,
    updated: number | undefined,
    skipped: number,
    created: string,
  ) =>
    `${label}: ${inserted} inserted${updated ? `, ${updated} updated` : ''}, ${skipped} skipped.${created}`,
  importReviewSummary: (inserts: number, updates: number, skipped: number) =>
    `${inserts} new ${inserts === 1 ? 'item' : 'items'} will be added` +
    (updates > 0
      ? `, ${updates} existing ${updates === 1 ? 'item' : 'items'} will be updated`
      : '') +
    (skipped > 0
      ? `, ${skipped} ${skipped === 1 ? 'row' : 'rows'} cannot be inserted`
      : '') +
    '.',
  rowReason: (row: number, reason: string) => `Row ${row}: ${reason}`,

  loading: 'Loading…',
  loadingJobSheet: 'Loading job sheet…',
  saving: 'Saving…',
  signingIn: 'Signing in…',
  importing: 'Importing…',
  deleting: 'Deleting…',
  verified: '✓ Verified',
  calculator: 'Calculator',
  exitCalculatorMode: 'Exit calculator mode',
  staffAccessOfficeHours:
    'Staff access is only available on weekdays, 9am–6pm, Singapore time. The app will unlock by itself when office hours resume.',
  supabaseNotConfigured:
    'Supabase is not configured yet. Set these environment variables and redeploy (see README.md):',
  itemsCsvHelp:
    'Items CSV columns (matched by header name, so the order does not matter): code, description, type, category, unit (always kg), cost (raw materials only — leave blank for semi-finished goods and finished goods), production_cost, packaging_cost, adjustment_pct (semi-finished goods and finished goods only — optional, leave blank for none), stock_qty. There is no SKU — the code is the only identifier. The type column is required on every row — the type is never guessed from the category, because the same code can belong to more than one type (e.g. MC is both raw and finished goods). It accepts "raw", "semi" and "finished_goods", and also the friendlier spellings "FG" / "finished goods", "SF" / "semi-finished" and "RM" / "raw material" (case and spaces do not matter). A category the file uses that does not exist yet is created by the import — it just needs to be 1–3 capital letters or numbers. If a code in the file already exists, the file\'s values replace that item (only the columns the file has — the rest is left alone); a new code is added. Before anything is written, a pop-up shows what will be added, what will be updated and what cannot be inserted and why — confirm there to import.',
  noStepsYet: (name: string | undefined) =>
    `No steps yet for ${name}. Use “Add new step” to add one.`,
  andMore: (count: number) => `…and ${count} more.`,
  saveCostsCount: (count: number) =>
    `Save ${count} cost${count === 1 ? '' : 's'}`,
  savedAt: (when: string, by?: string | null) =>
    `Saved: ${when}${by ? ` by ${by}` : ''}`,
  lastSavedAt: (when: string, by?: string | null) =>
    `Last saved: ${when}${by ? ` by ${by}` : ''}`,
  lastResetAt: (when: string, by?: string | null) =>
    `Last reset: ${when}${by ? ` by ${by}` : ''}`,

} as const
