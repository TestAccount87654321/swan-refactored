import type { CSSProperties } from 'react'
import { formatMoney } from './bom'

/** Pure helpers for calculator preview inputs and change display. */

export function previewInputValue(n: number): string {
  return String(Number(n.toFixed(6)))
}

/** Parse a preview input; blank/invalid falls back to the current value. */
export function parsePreview(
  value: string,
  fallback: number,
  min?: number,
): number {
  if (value.trim() === '') return fallback
  const n = Number(value)
  if (!Number.isFinite(n) || (min !== undefined && n < min)) return fallback
  return n
}

export function isInvalidPreview(value: string, min?: number): boolean {
  if (value.trim() === '') return false
  const n = Number(value)
  return !Number.isFinite(n) || (min !== undefined && n < min)
}

export function signedMoney(n: number): string {
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${formatMoney(Math.abs(n))}`
}

export function changeLabel(current: number, preview: number): string {
  const diff = preview - current
  const pct =
    current !== 0
      ? ` (${diff >= 0 ? '+' : '−'}${Math.abs((diff / current) * 100).toFixed(1)}%)`
      : ''
  return `${signedMoney(diff)}${pct}`
}

/** Cost increase is red, decrease is green. */
export function changeStyle(diff: number): CSSProperties | undefined {
  return diff > 0
    ? { color: 'var(--danger)' }
    : diff < 0
      ? { color: 'var(--success, green)' }
      : undefined
}
