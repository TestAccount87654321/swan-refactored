import type { ReactNode } from 'react'
import { downloadFile, itemsToCsv, linesToCsv } from '../lib/csv'
import { MESSAGES } from '../lib/messages'
import type { BomLine, Item } from '../lib/types'
import { ConfirmDialog, ErrorBox, FilledButton, SectionCard } from './ui'
import ImportReviewDialog from './data-view/ImportReviewDialog'
import { useImportExport } from './data-view/useImportExport'

function DataSection({
  title,
  body,
  children,
}: {
  title: string
  body: string
  children: ReactNode
}) {
  return (
    <div>
      <h3 className="text-base font-bold">{title}</h3>
      <p className="mt-1 text-sm" style={{ color: 'var(--dim)' }}>
        {body}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

/** Backup & data (admin only): download, export, import, restore. */
export default function DataView({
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
  const data = useImportExport({ items, lines, displayName, onChanged })
  const { busy, today } = data

  return (
    <SectionCard testId="data-view" className="flex flex-col gap-4">
      <DataSection title="Download" body={MESSAGES.downloadBackupHelp}>
        <FilledButton
          tone="data"
          onClick={() => void data.downloadBackup()}
          disabled={busy}
          data-testid="download-backup-button"
        >
          Download full backup (JSON)
        </FilledButton>
      </DataSection>

      <DataSection title="Export" body={MESSAGES.downloadCsvHelp}>
        <FilledButton
          tone="data"
          onClick={() =>
            downloadFile(`swan-bom-items-${today}.csv`, itemsToCsv(items), 'text/csv')
          }
          disabled={busy}
          data-testid="export-items-button"
        >
          Export items (CSV)
        </FilledButton>
        <FilledButton
          tone="data"
          onClick={() =>
            downloadFile(
              `swan-bom-formulas-${today}.csv`,
              linesToCsv(items, lines),
              'text/csv',
            )
          }
          disabled={busy}
          data-testid="export-formulas-button"
        >
          Export formulas (CSV)
        </FilledButton>
      </DataSection>

      <div>
        <DataSection title="Import from spreadsheet" body={MESSAGES.importHelp}>
          <FilledButton
            tone="data"
            onClick={() => data.itemsImportRef.current?.click()}
            disabled={busy}
            data-testid="import-items-button"
          >
            Import items (CSV)
          </FilledButton>
          <FilledButton
            tone="data"
            onClick={() => data.linesImportRef.current?.click()}
            disabled={busy}
            data-testid="import-formulas-button"
          >
            Import formulas (CSV)
          </FilledButton>
          <input
            ref={data.itemsImportRef}
            type="file"
            accept=".csv,text/csv"
            data-testid="import-items-file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void data.handleItemsImport(f)
            }}
          />
          <input
            ref={data.linesImportRef}
            type="file"
            accept=".csv,text/csv"
            data-testid="import-formulas-file"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (f) void data.handleLinesImport(f)
            }}
          />
        </DataSection>
        <p className="mt-2 text-xs" style={{ color: 'var(--dim)' }}>
          {MESSAGES.itemsCsvHelp}
          {MESSAGES.formulasCsvColumns}
        </p>
      </div>

      <DataSection title="Restore from backup" body={MESSAGES.restoreHelp}>
        <button
          type="button"
          onClick={() => data.restoreRef.current?.click()}
          disabled={busy}
          data-testid="restore-button"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:opacity-80 disabled:opacity-50"
          style={{
            borderColor: 'var(--danger)',
            color: 'var(--danger)',
            background: 'transparent',
          }}
        >
          Restore from backup
        </button>
        <input
          ref={data.restoreRef}
          type="file"
          accept=".json,application/json"
          data-testid="restore-file-input"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (f) data.pickRestoreFile(f)
          }}
        />
      </DataSection>

      {data.message && (
        <p className="text-sm font-medium" style={{ color: 'var(--raw-text)' }}>
          {data.message}
        </p>
      )}
      {data.errors.length > 0 && (
        <ErrorBox title={MESSAGES.rowsSkippedTitle(data.errors.length)}>
          <ul className="mt-1 list-disc pl-5">
            {data.errors.slice(0, 50).map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
          {data.errors.length > 50 && (
            <p className="mt-1" style={{ color: 'var(--dim)' }}>
              {MESSAGES.andMore(data.errors.length - 50)}
            </p>
          )}
        </ErrorBox>
      )}

      <ConfirmDialog
        open={data.confirmRestore && data.restoreFile !== null}
        title={MESSAGES.restoreBackupTitle}
        message={MESSAGES.restoreBackupMessage(
          data.restoreFile?.name,
          items.length,
          lines.length,
        )}
        confirmLabel={MESSAGES.restoreBackupConfirm}
        busy={busy}
        onConfirm={() => void data.handleRestore()}
        onCancel={data.cancelRestore}
        testid="restore-dialog"
      />

      <ImportReviewDialog
        open={data.reviewResult !== null}
        rows={data.reviewResult?.preview ?? []}
        createdCategories={data.reviewResult?.createdCategories ?? []}
        busy={busy}
        onConfirm={() => void data.confirmItemsImport()}
        onCancel={data.cancelItemsImport}
      />
    </SectionCard>
  )
}
