import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { TYPE_LABEL_PLURAL, type Item, type ItemType } from './lib/types'
import { MESSAGES } from './lib/messages'
import { useBomData } from './hooks/useBomData'
import { useSession } from './hooks/useSession'
import AppHeader from './components/AppHeader'
import AuthScreen from './components/AuthScreen'
import DataView from './components/DataView'
import ItemDetail from './components/ItemDetail'
import ItemForm from './components/ItemForm'
import ItemList, { type SortState } from './components/ItemList'
import JobSheet from './components/JobSheet'
import StockTake from './components/StockTake'
import Tiles, { type Tab } from './components/Tiles'
import { AddIcon, ErrorBox, FilledButton, SearchField, tabVars } from './components/ui'

type View =
  | { kind: 'list' }
  | { kind: 'detail'; itemId: string }
  | { kind: 'create'; type: ItemType }
  | { kind: 'edit'; itemId: string }

export default function App() {
  const { session, authReady, isAdmin, locked, displayName, signOut } = useSession()
  const {
    items,
    lines,
    loading,
    loadError,
    refresh,
    refreshQuiet,
    rolledCosts,
    counts,
  } = useBomData(session?.user?.id)

  const [tab, setTab] = useState<Tab>('finished_goods')
  const [view, setView] = useState<View>({ kind: 'list' })
  const [history, setHistory] = useState<{ tab: Tab; view: View }[]>([])
  const [jobSheetItem, setJobSheetItem] = useState<{
    type: 'semi' | 'finished_goods'
    id: string
  } | null>(null)
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortState | null>({ key: 'code', dir: 'asc' })

  const goTab = (next: Tab) => {
    if (next === 'data' && !isAdmin) return
    setTab(next)
    setView({ kind: 'list' })
    setSearch('')
    setSort({ key: 'code', dir: 'asc' })
    setJobSheetItem(null)
    setHistory([])
  }

  const openDetail = (item: Item) => {
    if (view.kind === 'detail' && view.itemId === item.id) {
      window.scrollTo({ top: 0 })
      return
    }
    setHistory((prev) => [...prev, { tab, view }])
    setTab(item.type)
    setView({ kind: 'detail', itemId: item.id })
    window.scrollTo({ top: 0 })
  }

  const goBack = () => {
    if (history.length === 0) {
      setView({ kind: 'list' })
      return
    }
    const target = history[history.length - 1]
    setHistory(history.slice(0, -1))
    setTab(target.tab)
    setView(target.view)
    window.scrollTo({ top: 0 })
  }

  const openJobSheet = (item: Item) => {
    if (item.type === 'raw') return
    goTab('job')
    setJobSheetItem({ type: item.type, id: item.id })
    window.scrollTo({ top: 0 })
  }

  const accent = tabVars(tab)

  const tabItems = useMemo(() => {
    if (tab === 'data' || tab === 'job' || tab === 'stock') return []
    const q = search.trim().toLowerCase()
    return items.filter(
      (i) =>
        i.type === tab &&
        (q === '' ||
          i.name.toLowerCase().includes(q) ||
          i.description.toLowerCase().includes(q)),
    )
  }, [items, tab, search])

  const detailItem =
    view.kind === 'detail' || view.kind === 'edit'
      ? items.find((i) => i.id === view.itemId)
      : undefined

  if (!authReady) {
    return (
      <div
        className="mx-auto max-w-5xl px-4 py-16 text-center text-sm"
        style={{ color: 'var(--dim)' }}
      >
        {MESSAGES.loading}
      </div>
    )
  }
  if (!session) return <AuthScreen />

  if (locked) {
    return (
      <div data-testid="office-hours-lock" className="mx-auto max-w-md px-4 py-16">
        <div
          className="rounded-xl border p-6"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          <h1 className="text-xl font-bold">Swan Bill of Materials</h1>
          <p className="mt-3 text-sm" style={{ color: 'var(--dim)' }}>
            {MESSAGES.lockedOutsideOfficeHours}
          </p>
          <p className="mt-1 text-sm" style={{ color: 'var(--dim)' }}>
            {MESSAGES.staffAccessOfficeHours}
          </p>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={signOut}
              data-testid="office-hours-lock-sign-out"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium hover:opacity-80"
              style={{ background: 'var(--raw)', color: 'var(--raw-on)' }}
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className="mx-auto max-w-5xl px-4 pb-16 pt-4"
      style={
        {
          '--accent': accent.fill,
          '--accent-text': accent.text,
        } as CSSProperties
      }
    >
      <AppHeader
        displayName={displayName}
        isAdmin={isAdmin}
        tab={tab}
        onOpenData={() => goTab('data')}
        onSignOut={signOut}
      />

      <div className="no-print mt-3">
        <Tiles counts={counts} activeTab={tab} onNavigate={goTab} />
      </div>

      {loading ? (
        <p className="py-16 text-center text-sm" style={{ color: 'var(--dim)' }}>
          {MESSAGES.loading}
        </p>
      ) : loadError ? (
        <div className="py-8">
          <ErrorBox messages={[loadError]} />
          <div className="mt-3 flex justify-end">
            <FilledButton tone="data" onClick={() => void refresh()}>
              Retry
            </FilledButton>
          </div>
        </div>
      ) : tab === 'data' ? (
        <div className="mt-3">
          {isAdmin ? (
            <DataView
              items={items}
              lines={lines}
              displayName={displayName}
              onChanged={() => void refresh()}
            />
          ) : (
            <p className="text-sm" style={{ color: 'var(--dim)' }}>
              {MESSAGES.onlyAdminsBackupData}
            </p>
          )}
        </div>
      ) : tab === 'job' ? (
        <div className="mt-3">
          <JobSheet
            items={items}
            lines={lines}
            displayName={displayName}
            initialItem={jobSheetItem}
            onChanged={() => void refreshQuiet()}
            onOpenItem={(id) => {
              const it = items.find((i) => i.id === id)
              if (it) openDetail(it)
            }}
          />
        </div>
      ) : tab === 'stock' ? (
        <div className="mt-3">
          <StockTake
            items={items}
            rolledCosts={rolledCosts}
            displayName={displayName}
            onChanged={() => void refreshQuiet()}
          />
        </div>
      ) : view.kind === 'detail' && detailItem ? (
        <div className="mt-3">
          <ItemDetail
            item={detailItem}
            items={items}
            lines={lines}
            rolledCosts={rolledCosts}
            displayName={displayName}
            onBack={goBack}
            onEdit={() => setView({ kind: 'edit', itemId: detailItem.id })}
            onOpenJobSheet={() => openJobSheet(detailItem)}
            onOpenItem={(it) => openDetail(it)}
            onChanged={() => void refresh()}
          />
        </div>
      ) : view.kind === 'edit' && detailItem ? (
        <div className="mt-3">
          <ItemForm
            type={detailItem.type}
            item={detailItem}
            items={items}
            lines={lines}
            rolledCosts={rolledCosts}
            displayName={displayName}
            onClose={() => setView({ kind: 'detail', itemId: detailItem.id })}
            onSaved={() => {
              setView({ kind: 'detail', itemId: detailItem.id })
              void refresh()
            }}
          />
        </div>
      ) : view.kind === 'create' ? (
        <div className="mt-3">
          <ItemForm
            type={view.type}
            items={items}
            lines={lines}
            rolledCosts={rolledCosts}
            displayName={displayName}
            onClose={() => setView({ kind: 'list' })}
            onSaved={() => {
              setView({ kind: 'list' })
              void refresh()
            }}
          />
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <SearchField
              className="min-w-0 flex-1"
              value={search}
              onChange={setSearch}
              placeholder={`Search ${TYPE_LABEL_PLURAL[tab as ItemType].toLowerCase()}`}
              ariaLabel="Search items"
              testId="search-input"
              clearTestId="search-clear-button"
            />
            <div className="flex justify-end">
              <FilledButton
                tone={tab as ItemType}
                onClick={() => setView({ kind: 'create', type: tab as ItemType })}
                data-testid="create-new-button"
              >
                <AddIcon /> Create new
              </FilledButton>
            </div>
          </div>
          <ItemList
            type={tab as ItemType}
            items={tabItems}
            rolledCosts={rolledCosts}
            sort={sort}
            onSortChange={setSort}
            onOpen={(it) => openDetail(it)}
            displayName={displayName}
            onChanged={() => void refreshQuiet()}
          />
        </div>
      )}
    </div>
  )
}
