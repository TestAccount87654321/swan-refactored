import type { ReactNode } from 'react'
import { SearchIcon } from './ui'

/**
 * Reusable search-and-select dropdown input, used by every search
 * dropdown in the app: the Job Sheet tab's item picker and the job
 * sheet's per-line component picker. (The main list search box in
 * App.tsx is a plain filter, not a dropdown, so it does not use this.)
 *
 * The search icon is shown only while nothing is selected: once a
 * selection has been made it disappears and the selected name sits at
 * the normal left padding. Clearing the selection with × brings the
 * icon back. While searching with no selection yet, the icon stays
 * visible.
 *
 * The dropdown list is passed in as children, so each caller keeps its
 * own options, grouping and testids; this component only owns the
 * input, the icon, the × clear button and the dropdown box.
 */
export default function SearchSelect({
  value,
  onChange,
  selected,
  open,
  onFocus,
  onBlur,
  placeholder,
  ariaLabel,
  testid,
  disabled = false,
  clearLabel,
  onClear,
  className,
  children,
}: {
  value: string
  onChange: (value: string) => void
  /** Whether a selection currently stands (icon hidden while true). */
  selected: boolean
  open: boolean
  onFocus: () => void
  onBlur: () => void
  placeholder: string
  ariaLabel: string
  testid: string
  disabled?: boolean
  clearLabel: string
  onClear: () => void
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`relative ${className ?? ''}`}>
      {!selected && (
        <span
          className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
          style={{ color: 'var(--dim)' }}
        >
          <SearchIcon />
        </span>
      )}
      <input
        className="w-full"
        style={{
          paddingLeft: selected ? undefined : '2.25rem',
          paddingRight: value || selected ? '2.25rem' : undefined,
        }}
        value={value}
        disabled={disabled}
        onFocus={onFocus}
        // Clicking an already-focused input does not fire onFocus again,
        // so without this a picker that already has a selection would
        // never reopen its dropdown on a second click.
        onClick={onFocus}
        onBlur={onBlur}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        autoComplete="off"
        data-testid={testid}
      />
      {(value || selected) && (
        <button
          type="button"
          aria-label={clearLabel}
          title={clearLabel}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onClear}
          className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-base leading-none hover:opacity-80"
          style={{ color: 'var(--dim)' }}
        >
          ×
        </button>
      )}
      {open && (
        <div
          className="absolute left-0 right-0 top-full z-10 mt-1 max-h-56 overflow-auto rounded-lg border shadow-lg"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          {children}
        </div>
      )}
    </div>
  )
}
