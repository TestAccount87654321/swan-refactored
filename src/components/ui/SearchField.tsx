import { MESSAGES } from '../../lib/messages'
import { SearchIcon } from './icons'

/** Search input with icon and clear button. Escape clears. */
export default function SearchField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  testId,
  clearTestId,
  className = '',
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  ariaLabel: string
  testId?: string
  clearTestId?: string
  className?: string
}) {
  return (
    <div className={`relative ${className}`}>
      <span
        className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2"
        style={{ color: 'var(--dim)' }}
      >
        <SearchIcon />
      </span>
      <input
        className="w-full pl-9"
        style={{
          paddingLeft: '2.25rem',
          paddingRight: value ? '2.25rem' : undefined,
        }}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onChange('')
        }}
        placeholder={placeholder}
        aria-label={ariaLabel}
        data-testid={testId}
      />
      {value !== '' && (
        <button
          type="button"
          aria-label={MESSAGES.clearSearch}
          title={MESSAGES.clearSearch}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onChange('')}
          className="absolute right-2 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-base leading-none hover:opacity-80"
          style={{ color: 'var(--dim)' }}
          data-testid={clearTestId}
        >
          ×
        </button>
      )}
    </div>
  )
}
