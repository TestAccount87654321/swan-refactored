import type { CSSProperties } from 'react'

/** Summary stat tile; clickable tiles scroll to a section. */
export default function StatTile({
  label,
  value,
  valueStyle,
  onClick,
}: {
  label: string
  value: string
  valueStyle?: CSSProperties
  onClick?: () => void
}) {
  return (
    <div
      onClick={onClick}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
      tabIndex={onClick ? 0 : undefined}
      className={
        'rounded-xl border bg-[var(--surface)] p-3' +
        (onClick ? ' cursor-pointer hover:bg-[var(--surface-muted)]' : '')
      }
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="text-xs font-medium" style={{ color: 'var(--dim)' }}>
        {label}
      </div>
      <div className="mt-1 text-lg font-bold leading-tight" style={valueStyle}>
        {value}
      </div>
    </div>
  )
}
