import { useRef, useState } from 'react'
import { downloadFile, toTable } from '../../lib/csv'
import {
  fetchJobSheet,
  importItems,
  importLines,
  restoreBackup,
  type BackupData,
  type ImportResult,
} from '../../lib/db'
import { MESSAGES } from '../../lib/messages'
import type { BomLine, Item } from '../../lib/types'

function readFileText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result ?? ''))
    reader.onerror = () => reject(new Error(MESSAGES.couldNotReadFile))
    reader.readAsText(file)
  })
}

/**
 * Backup & data actions: full JSON backup, CSV import (items go
 * through a review pop-up before anything is written), restore.
 */
export function useImportExport({
  items,
  lines,
  displayName,
  onChanged,
}: {
  items: Item[]
  lines: BomLine[]
  displayName: string
  onChanged: () => void
}) {
  const [message, setMessage] = useState<string | null>(null)
  const [errors, setErrors] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const [confirmRestore, setConfirmRestore] = useState(false)
  const [restoreFile, setRestoreFile] = useState<File | null>(null)
  const [reviewRows, setReviewRows] = useState<Record<string, string>[]>([])
  const [reviewHeaders, setReviewHeaders] = useState<string[]>([])
  const [reviewResult, setReviewResult] = useState<ImportResult | null>(null)
  const itemsImportRef = useRef<HTMLInputElement>(null)
  const linesImportRef = useRef<HTMLInputElement>(null)
  const restoreRef = useRef<HTMLInputElement>(null)

  const today = new Date().toISOString().slice(0, 10)

  const downloadBackup = async () => {
    setBusy(true)
    setMessage(null)
    setErrors([])
    try {
      const sheet = await fetchJobSheet()
      const data: BackupData = {
        exported_on: new Date().toISOString(),
        items,
        bom_lines: lines,
        job_steps: sheet.steps,
        job_step_lines: sheet.lines,
      }
      downloadFile(
        `swan-bom-backup-${today}.json`,
        JSON.stringify(data, null, 2),
        'application/json',
      )
      setMessage(
        MESSAGES.fullBackupDownloaded(
          items.length,
          lines.length,
          sheet.steps.length,
          sheet.lines.length,
        ),
      )
      setErrors([])
    } catch (e) {
      setErrors([e instanceof Error ? e.message : MESSAGES.backupFailed])
    } finally {
      setBusy(false)
    }
  }

  const showResult = (label: string, r: ImportResult) => {
    const created =
      r.createdCategories && r.createdCategories.length > 0
        ? MESSAGES.newCategoriesCreated(r.createdCategories)
        : ''
    setMessage(MESSAGES.importResult(label, r.inserted, r.updated, r.skipped, created))
    setErrors(r.errors)
  }

  const handleItemsImport = async (file: File) => {
    setBusy(true)
    setMessage(null)
    setErrors([])
    try {
      const text = await readFileText(file)
      const table = toTable(text)
      const result = await importItems(table.rows, table.headers, items, displayName, true)
      setReviewRows(table.rows)
      setReviewHeaders(table.headers)
      setReviewResult(result)
    } catch (e) {
      setMessage(null)
      setErrors([e instanceof Error ? e.message : MESSAGES.importFailed])
    } finally {
      setBusy(false)
    }
  }

  const cancelItemsImport = () => {
    setReviewResult(null)
    setReviewRows([])
    setReviewHeaders([])
  }

  const confirmItemsImport = async () => {
    if (!reviewResult) return
    setBusy(true)
    try {
      const result = await importItems(reviewRows, reviewHeaders, items, displayName)
      cancelItemsImport()
      showResult('Items import', result)
      if (result.inserted > 0 || (result.updated ?? 0) > 0) onChanged()
    } catch (e) {
      setReviewResult(null)
      setMessage(null)
      setErrors([e instanceof Error ? e.message : MESSAGES.importFailed])
    } finally {
      setBusy(false)
    }
  }

  const handleLinesImport = async (file: File) => {
    setBusy(true)
    setMessage(null)
    setErrors([])
    try {
      const text = await readFileText(file)
      const table = toTable(text)
      const result = await importLines(table.rows, items, lines, displayName)
      showResult('Formulas import', result)
      if (result.inserted > 0) onChanged()
    } catch (e) {
      setMessage(null)
      setErrors([e instanceof Error ? e.message : MESSAGES.importFailed])
    } finally {
      setBusy(false)
    }
  }

  const pickRestoreFile = (file: File) => {
    setRestoreFile(file)
    setConfirmRestore(true)
    setErrors([])
  }

  const cancelRestore = () => {
    setConfirmRestore(false)
    setRestoreFile(null)
  }

  const handleRestore = async () => {
    if (!restoreFile) return
    setConfirmRestore(false)
    setBusy(true)
    setMessage(null)
    setErrors([])
    try {
      const text = await readFileText(restoreFile)
      const data = JSON.parse(text) as BackupData
      if (!Array.isArray(data.items) || !Array.isArray(data.bom_lines)) {
        throw new Error(MESSAGES.notSwanBomBackup)
      }
      await restoreBackup(data, displayName)
      const steps = data.job_steps?.length ?? 0
      const stepLines = data.job_step_lines?.length ?? 0
      setMessage(
        MESSAGES.restoredFromBackup(data.items.length, data.bom_lines.length, steps, stepLines),
      )
      setConfirmRestore(false)
      setRestoreFile(null)
      onChanged()
    } catch (e) {
      setErrors([e instanceof Error ? e.message : MESSAGES.restoreFailed])
    } finally {
      setBusy(false)
    }
  }

  return {
    message,
    errors,
    busy,
    confirmRestore,
    restoreFile,
    reviewResult,
    itemsImportRef,
    linesImportRef,
    restoreRef,
    today,
    downloadBackup,
    handleItemsImport,
    confirmItemsImport,
    cancelItemsImport,
    handleLinesImport,
    pickRestoreFile,
    cancelRestore,
    handleRestore,
  }
}
