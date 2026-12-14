import type { Tab } from './Tiles'
import { UserIcon } from './ui'

/** App header: title, signed-in user, Backup & data (admin), sign out. */
export default function AppHeader({
  displayName,
  isAdmin,
  tab,
  onOpenData,
  onSignOut,
}: {
  displayName: string
  isAdmin: boolean
  tab: Tab
  onOpenData: () => void
  onSignOut: () => void
}) {
  return (
    <header
      data-testid="app-header"
      className="no-print flex flex-wrap items-center justify-between gap-2"
    >
      <h1 data-testid="app-title" className="text-2xl font-bold">
        Swan Bill of Materials
      </h1>
      <div className="flex items-center gap-3 text-sm">
        <span
          data-testid="header-user-name"
          className="inline-flex items-center gap-1.5"
          style={{ color: 'var(--dim)' }}
        >
          <UserIcon />
          {displayName}
        </span>
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenData}
            aria-pressed={tab === 'data'}
            data-testid="header-backup-data"
            className="cursor-pointer rounded-lg border px-2.5 py-1 text-sm font-medium hover:opacity-80"
            style={
              tab === 'data'
                ? {
                    borderColor: 'var(--data)',
                    color: 'var(--data-on)',
                    background: 'var(--data)',
                  }
                : {
                    borderColor: 'var(--data-text)',
                    color: 'var(--data-text)',
                    background: 'transparent',
                  }
            }
          >
            Backup & data
          </button>
        )}
        <button
          type="button"
          onClick={onSignOut}
          data-testid="header-sign-out"
          className="cursor-pointer rounded-lg border px-2.5 py-1 text-sm font-medium hover:opacity-80"
          style={{
            borderColor: 'var(--border)',
            color: 'var(--text)',
            background: 'var(--surface)',
          }}
        >
          Sign out
        </button>
      </div>
    </header>
  )
}
