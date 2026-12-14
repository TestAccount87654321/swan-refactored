import type { ReactNode } from 'react'
import { StockTakeIcon, tabVars, type Tone } from './ui'
import type { ItemType } from '../lib/types'

// 'job' is not a tile: the Job Sheet is reached from a semi-finished
// or finished good's detail page. The fourth tile is Stock Take.
export type Tab = ItemType | 'data' | 'job' | 'stock'

/**
 * The tiles are the navigation: each one shows its section and its count,
 * and the selected tile is filled with its colour. Otherwise the border
 * uses the same colour as the text, so border and font match. The Stock
 * Take tile has no count, so it shows a package icon in its place.
 */
export default function Tiles({
  counts,
  activeTab,
  onNavigate,
}: {
  counts: Record<ItemType, number>
  activeTab: Tab
  onNavigate: (tab: Tab) => void
}) {
  const tiles: {
    key: Tab
    label: string
    value: string | null
    icon?: ReactNode
    tone: Tone
    testid: string
  }[] = [
    {
      key: 'raw',
      label: 'Raw materials',
      value: String(counts.raw),
      tone: 'raw',
      testid: 'tile-raw-materials',
    },
    {
      key: 'semi',
      label: 'Semi-finished',
      value: String(counts.semi),
      tone: 'semi',
      testid: 'tile-semi-finished',
    },
    {
      key: 'finished_goods',
      label: 'Finished goods',
      value: String(counts.finished_goods),
      tone: 'finished_goods',
      testid: 'tile-finished-goods',
    },
    {
      key: 'stock',
      label: 'Stock Take',
      value: null,
      icon: <StockTakeIcon size={28} />,
      tone: 'stock',
      testid: 'tile-stock-take',
    },
  ]
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {tiles.map((t) => {
        const active = activeTab === t.key
        const v = tabVars(t.tone)
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onNavigate(t.key)}
            aria-pressed={active}
            aria-current={active ? 'page' : undefined}
            data-testid={t.testid}
            className="flex cursor-pointer flex-col rounded-xl border p-3 text-left hover:opacity-80"
            style={{
              background: active ? v.fill : 'var(--surface)',
              borderColor: active ? v.fill : v.text,
            }}
          >
            <div
              className="text-xs font-medium"
              style={{ color: active ? v.on : v.text }}
            >
              {t.label}
            </div>
            {t.value !== null && (
              <div
                className="mt-1 text-2xl font-bold leading-tight"
                style={{ color: active ? v.on : v.text }}
              >
                {t.value}
              </div>
            )}
            {t.icon && (
              <div
                className="mt-1 flex h-8 items-center"
                style={{ color: active ? v.on : v.text }}
              >
                {t.icon}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}
