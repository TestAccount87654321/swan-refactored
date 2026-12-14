import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { tabVars, type Tone } from './theme'

function baseBtn(className?: string): string {
  return `inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium cursor-pointer hover:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed ${className ?? ''}`
}

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: Tone
  children: ReactNode
}

/** Primary filled button in the tab's colour. */
export function FilledButton({
  tone = 'data',
  children,
  className,
  ...rest
}: BtnProps) {
  const v = tabVars(tone)
  return (
    <button
      className={baseBtn(className)}
      style={{ background: v.fill, color: v.on }}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Outlined button in the tab's colour (border + text). */
export function OutlineButton({
  tone = 'data',
  children,
  className,
  ...rest
}: BtnProps) {
  const v = tabVars(tone)
  return (
    <button
      className={baseBtn(className)}
      // Border uses the same colour as the text, so border and font match.
      style={{ border: `1px solid ${v.text}`, color: v.text, background: 'transparent' }}
      {...rest}
    >
      {children}
    </button>
  )
}

/** Circled ✕ close icon button for the top right of a box. */
export function CloseIconButton({
  onClick,
  label = 'Close',
  testid,
}: {
  onClick: () => void
  label?: string
  testid?: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      data-testid={testid}
      onClick={onClick}
      className="inline-flex items-center justify-center rounded-full border cursor-pointer hover:opacity-80"
      style={{
        width: '2.375rem',
        height: '2.375rem',
        minHeight: '2.375rem',
        borderColor: 'var(--border)',
        color: 'var(--text)',
        background: 'var(--surface)',
      }}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      >
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    </button>
  )
}
