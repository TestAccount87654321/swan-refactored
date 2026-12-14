import type { InputHTMLAttributes } from 'react'

/**
 * Numeric input with consistent invalid/changed styling.
 * `compact` matches table-row height so entering an edit/calculator
 * mode does not change row height.
 */
export default function NumberField({
  invalid = false,
  changed = false,
  changedBorderColor,
  compact = false,
  className = '',
  style,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  invalid?: boolean
  changed?: boolean
  changedBorderColor?: string
  compact?: boolean
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      step="any"
      className={`${compact ? 'h-5 min-h-0 px-2 py-0 text-sm leading-5' : ''} ${className}`}
      style={{
        ...style,
        borderColor: invalid
          ? 'var(--danger)'
          : changed
            ? changedBorderColor
            : style?.borderColor,
      }}
      {...rest}
    />
  )
}
