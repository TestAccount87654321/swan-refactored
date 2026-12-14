import type { CSSProperties } from 'react'
import type { ItemType } from '../../lib/types'

export type Tone = ItemType | 'data' | 'job' | 'stock'

export function tabVars(tone: Tone): {
  fill: string
  on: string
  text: string
} {
  switch (tone) {
    case 'raw':
      return { fill: 'var(--raw)', on: 'var(--raw-on)', text: 'var(--raw-text)' }
    case 'semi':
      return { fill: 'var(--semi)', on: 'var(--semi-on)', text: 'var(--semi-text)' }
    case 'finished_goods':
      return {
        fill: 'var(--finished-goods)',
        on: 'var(--finished-goods-on)',
        text: 'var(--finished-goods-text)',
      }
    case 'data':
      return {
        fill: 'var(--data)',
        on: 'var(--data-on)',
        text: 'var(--data-text)',
      }
    case 'job':
      return {
        fill: 'var(--job)',
        on: 'var(--job-on)',
        text: 'var(--job-text)',
      }
    case 'stock':
      return {
        fill: 'var(--stock)',
        on: 'var(--stock-on)',
        text: 'var(--stock-text)',
      }
    default:
      return { fill: 'var(--raw)', on: 'var(--raw-on)', text: 'var(--raw-text)' }
  }
}

/**
 * Calculator-mode section styling: a dotted border in the tab colour
 * with a slight tint of the same colour over the surface, so a
 * preview is obvious at a glance. Inactive sections keep the plain
 * surface and solid border.
 */
export function calculatorSectionStyle(
  tone: Tone,
  active: boolean,
): CSSProperties {
  const v = tabVars(tone)
  return active
    ? {
        background: `color-mix(in srgb, ${v.fill} 7%, var(--surface))`,
        borderColor: v.text,
        borderStyle: 'dashed',
      }
    : {
        background: 'var(--surface)',
        borderColor: 'var(--border)',
        borderStyle: 'solid',
      }
}
