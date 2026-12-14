import type { BomLine, Item } from './types'

function escapeCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

function toCsv(headers: string[], rows: string[][]): string {
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => r.map(escapeCell).join(',')),
  ]
  return lines.join('\r\n') + '\r\n'
}

export function itemsToCsv(items: Item[]): string {
  return toCsv(
    [
      'code',
      'description',
      'type',
      'category',
      'unit',
      'cost',
      'production_cost',
      'packaging_cost',
      'adjustment_pct',
      'stock_qty',
      'created_by',
      'created_on',
      'modified_by',
      'modified_on',
    ],
    items.map((i) => [
      i.name,
      i.description,
      i.type,
      i.category ?? '',
      i.unit,
      String(i.cost),
      String(i.production_cost ?? 0),
      String(i.packaging_cost ?? 0),
      String(i.adjustment_pct ?? 0),
      String(i.stock_qty),
      i.created_by,
      i.created_on,
      i.modified_by,
      i.modified_on,
    ]),
  )
}

/** Formulas CSV: one row per formula line, keyed by code. */
export function linesToCsv(items: Item[], lines: BomLine[]): string {
  const byId = new Map(items.map((i) => [i.id, i]))
  return toCsv(
    [
      'parent_code',
      'component_code',
      'qty',
      'created_by',
      'created_on',
      'modified_by',
      'modified_on',
    ],
    lines.map((l) => [
      byId.get(l.item_id)?.name ?? l.item_id,
      byId.get(l.component_id)?.name ?? l.component_id,
      String(l.qty),
      l.created_by,
      l.created_on,
      l.modified_by,
      l.modified_on,
    ]),
  )
}

/** Minimal CSV parser: handles quoted cells and embedded commas/quotes. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  const pushCell = () => {
    row.push(cell)
    cell = ''
  }
  const pushRow = () => {
    pushCell()
    rows.push(row)
    row = []
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
    } else if (ch === '"') {
      inQuotes = true
    } else if (ch === ',') {
      pushCell()
    } else if (ch === '\n') {
      pushRow()
    } else if (ch === '\r') {
      // ignore; \n follows
    } else {
      cell += ch
    }
  }
  if (cell !== '' || row.length > 0) pushRow()
  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export interface ParsedTable {
  headers: string[]
  rows: Record<string, string>[]
}

export function toTable(text: string): ParsedTable {
  const raw = parseCsv(text)
  if (raw.length === 0) return { headers: [], rows: [] }
  const headers = raw[0].map((h) => h.trim().toLowerCase())
  const rows = raw.slice(1).map((r) => {
    const rec: Record<string, string> = {}
    headers.forEach((h, idx) => {
      rec[h] = (r[idx] ?? '').trim()
    })
    return rec
  })
  return { headers, rows }
}

export function downloadFile(
  filename: string,
  content: string,
  mime: string,
): void {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
