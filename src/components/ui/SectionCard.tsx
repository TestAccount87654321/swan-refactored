import type { CSSProperties, ReactNode, Ref } from 'react'
import { calculatorSectionStyle, type Tone } from './theme'

/**
 * Standard section container used across detail, form and data views.
 * In calculator mode it gets the dotted border + slight tint.
 */
export default function SectionCard({
  children,
  className = '',
  style,
  testId,
  tone,
  calculatorMode = false,
  sectionRef,
}: {
  children: ReactNode
  className?: string
  style?: CSSProperties
  testId?: string
  tone?: Tone
  calculatorMode?: boolean
  sectionRef?: Ref<HTMLDivElement>
}) {
  const baseStyle: CSSProperties =
    tone !== undefined
      ? calculatorSectionStyle(tone, calculatorMode)
      : {
          background: 'var(--surface)',
          borderColor: 'var(--border)',
          borderStyle: 'solid',
        }
  return (
    <div
      ref={sectionRef}
      data-testid={testId}
      className={`rounded-xl border p-3 sm:p-4 ${className}`}
      style={{ ...baseStyle, ...style }}
    >
      {children}
    </div>
  )
}
