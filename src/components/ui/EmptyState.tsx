import type { ReactNode } from 'react'

/** Standard empty / loading placeholder text. */
export default function EmptyState({
  children,
  className = 'py-8 text-center text-sm',
  testId,
}: {
  children: ReactNode
  className?: string
  testId?: string
}) {
  return (
    <p data-testid={testId} className={className} style={{ color: 'var(--dim)' }}>
      {children}
    </p>
  )
}
