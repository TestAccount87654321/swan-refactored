import { MESSAGES } from '../../lib/messages'
import { CalculatorIcon } from './icons'
import { tabVars, type Tone } from './theme'

/** Standard calculator preview banner, shared by every calculator. */
export default function CalculatorBanner({
  tone,
  testId,
  className = '',
}: {
  tone: Tone
  testId?: string
  className?: string
}) {
  const v = tabVars(tone)
  return (
    <div
      data-testid={testId}
      className={`no-print flex items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-sm font-medium ${className}`}
      style={{
        borderColor: v.text,
        color: v.text,
        background: `color-mix(in srgb, ${v.fill} 7%, var(--surface))`,
      }}
    >
      <CalculatorIcon /> {MESSAGES.calculatorPreview}
    </div>
  )
}
