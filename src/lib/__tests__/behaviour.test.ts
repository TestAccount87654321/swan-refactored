import { describe, expect, it } from 'vitest'
import {
  additionalCosts,
  allowedComponentTypes,
  componentCounts,
  computeRolledCosts,
  formatMoney,
  usedInCounts,
  wouldCreateCycle,
} from '../bom'
import { itemsToCsv, linesToCsv, parseCsv, toTable } from '../csv'
import {
  flattenJobSheetToFormula,
  keptJobSheetLines,
  validateJobSheet,
  type JobSheetStepDraft,
} from '../jobsheet'
import { changeLabel, isInvalidPreview, parsePreview, signedMoney } from '../preview'
import { ownLines, totalWeight, whereUsedLines } from '../selectors'
import { currentMonthSG, isOfficeHours, monthLabel } from '../time'
import type { BomLine, Item, ItemInput } from '../types'
import { validateItem } from '../validation'
import { nextSortState, sortRows } from '../../hooks/useSort'

const item = (p: Partial<Item> & Pick<Item, 'id' | 'name' | 'type'>): Item => ({
  description: '', unit: 'kg', category: 'A', cost: 0,
  production_cost: 0, packaging_cost: 0, adjustment_pct: 0, stock_qty: 0,
  created_by: 'Tan', created_on: '', modified_by: 'Tan', modified_on: '', ...p,
})
const line = (item_id: string, component_id: string, qty: number): BomLine => ({
  id: `${item_id}-${component_id}`, item_id, component_id, qty,
  created_by: 'Tan', created_on: '', modified_by: 'Tan', modified_on: '',
})
const rawA = item({ id: 'a', name: 'RAWA', type: 'raw', cost: 10 })
const rawB = item({ id: 'b', name: 'RAWB', type: 'raw', cost: 20 })
const semi = item({ id: 's', name: 'SEMI1', type: 'semi', production_cost: 1, packaging_cost: 2, adjustment_pct: 10 })
const fin = item({ id: 'f', name: 'FIN1', type: 'finished_goods' })
const lines = [line('s', 'a', 3), line('s', 'b', 1), line('f', 's', 2), line('f', 'a', 2)]

describe('cost roll-up (per kg, composition-weighted)', () => {
  it('raw cost is entered cost; semi = formula/kg + production + packaging + adjustment% of formula only', () => {
    const costs = computeRolledCosts([rawA, rawB, semi, fin], lines)
    expect(costs.get('a')).toBe(10)
    // formula/kg = (10*3 + 20*1)/4 = 12.5; total = 12.5+1+2+1.25
    expect(costs.get('s')).toBeCloseTo(16.75)
    // finished: (16.75*2 + 10*2)/4
    expect(costs.get('f')).toBeCloseTo(13.375)
  })
  it('additionalCosts adjustment applies to formula cost only', () => {
    expect(additionalCosts({ production_cost: 5, packaging_cost: 5, adjustment_pct: 10 }, 100).total).toBe(120)
  })
  it('empty formula costs zero; formatMoney', () => {
    expect(computeRolledCosts([semi], []).get('s')).toBe(3)
    expect(formatMoney(1234.5)).toBe('$1,234.50')
  })
})

describe('formula rules', () => {
  it('allowed component types', () => {
    expect(allowedComponentTypes('raw')).toEqual([])
    expect(allowedComponentTypes('semi')).toEqual(['raw', 'semi'])
    expect(allowedComponentTypes('finished_goods')).toEqual(['raw', 'semi'])
  })
  it('cycle detection direct, transitive, new item', () => {
    expect(wouldCreateCycle('a', [{ component_id: 's', qty: 1 }], lines)).toBe(true)
    expect(wouldCreateCycle('s', [{ component_id: 'f', qty: 1 }], lines)).toBe(true)
    expect(wouldCreateCycle(null, [{ component_id: 's', qty: 1 }], lines)).toBe(false)
    expect(wouldCreateCycle('f', [{ component_id: 'b', qty: 1 }], lines)).toBe(false)
  })
  it('counts', () => {
    expect(componentCounts(lines).get('s')).toBe(2)
    expect(usedInCounts(lines).get('a')).toBe(2)
  })
})

const input = (p: Partial<ItemInput>): ItemInput => ({
  name: 'NEW1', description: '', type: 'raw', unit: 'kg', category: 'A',
  cost: 1, production_cost: 0, packaging_cost: 0, adjustment_pct: 0,
  stock_qty: 0, formula: [], ...p,
})

describe('validateItem', () => {
  const items = [rawA, rawB, semi, fin]
  it('valid raw passes; code format and duplicate (case-insensitive)', () => {
    expect(validateItem(input({}), items, lines, null)).toBeNull()
    expect(validateItem(input({ name: 'bad-code' }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ name: 'rawa' }), items, lines, null)).not.toBeNull() // lowercase rejected by format
    expect(validateItem(input({ name: 'RAWA' }), items, lines, null)).toContain('RAWA')
    expect(validateItem(input({ name: 'RAWA' }), items, lines, 'a')).toBeNull()
  })
  it('category required on create, not edit; format 1-3 caps/numbers', () => {
    expect(validateItem(input({ category: null }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ category: null, name: 'RAWA' }), items, lines, 'a')).toBeNull()
    expect(validateItem(input({ category: 'TOOLONG' }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ category: 'MC' }), items, lines, null)).toBeNull()
  })
  it('raw has no formula; semi/finished need formula, qty>0, no dupes, allowed types', () => {
    expect(validateItem(input({ formula: [{ component_id: 'b', qty: 1 }] }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'semi', cost: 0 }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'semi', cost: 0, formula: [{ component_id: 'f', qty: 1 }] }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'semi', cost: 0, formula: [{ component_id: 'a', qty: 0 }] }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'semi', cost: 0, formula: [{ component_id: 'a', qty: 1 }, { component_id: 'a', qty: 2 }] }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'finished_goods', cost: 0, formula: [{ component_id: 's', qty: 1 }] }), items, lines, null)).toBeNull()
  })
  it('negative costs rejected, negative adjustment allowed', () => {
    expect(validateItem(input({ cost: -1 }), items, lines, null)).not.toBeNull()
    expect(validateItem(input({ type: 'semi', cost: 0, adjustment_pct: -5, formula: [{ component_id: 'a', qty: 1 }] }), items, lines, null)).toBeNull()
  })
})

describe('job sheet', () => {
  const step = (ls: [string, string][]): JobSheetStepDraft => ({
    key: Math.random().toString(), id: null,
    lines: ls.map(([component_id, weight]) => ({ key: Math.random().toString(), id: null, component_id, weight, remarks: '' })),
  })
  it('flatten sums same component across steps, drops zero/blank', () => {
    expect(flattenJobSheetToFormula([step([['a', '1.5'], ['b', '0']]), step([['a', '2.5'], ['', '']])]))
      .toEqual([{ component_id: 'a', qty: 4 }])
  })
  it('validate: empty sheet, missing component, negative weight; zero allowed', () => {
    expect(validateJobSheet([step([['', '']])])).not.toBeNull()
    expect(validateJobSheet([step([['', '1']])])).not.toBeNull()
    expect(validateJobSheet([step([['a', '-1']])])).not.toBeNull()
    expect(validateJobSheet([step([['a', '0']])])).toBeNull()
  })
  it('kept lines drop fully empty only', () => {
    expect(keptJobSheetLines(step([['', ''], ['a', '']]).lines)).toHaveLength(1)
  })
})

describe('csv', () => {
  it('items/formulas export keyed by code, parse round-trip with quotes', () => {
    const csv = itemsToCsv([{ ...rawA, description: 'a, "b"' }])
    expect(csv).toContain('code,description,type')
    expect(parseCsv(csv)[1][1]).toBe('a, "b"')
    expect(linesToCsv([rawA, semi], lines)).toContain('SEMI1,RAWA,3')
    const t = toTable('code,type\r\nX1,raw\r\n')
    expect(t.headers).toEqual(['code', 'type'])
    expect(t.rows).toEqual([{ code: 'X1', type: 'raw' }])
  })
})

describe('preview + time + selectors + sort', () => {
  it('preview parse fallback and invalid', () => {
    expect(parsePreview('', 5)).toBe(5)
    expect(parsePreview('abc', 5)).toBe(5)
    expect(parsePreview('-1', 5, 0)).toBe(5)
    expect(parsePreview('2.5', 5, 0)).toBe(2.5)
    expect(isInvalidPreview('', 0)).toBe(false)
    expect(isInvalidPreview('-1', 0)).toBe(true)
    expect(signedMoney(1.5)).toBe('+$1.50')
    expect(changeLabel(100, 110)).toContain('+10.0%')
  })
  it('office hours Mon-Fri 9-18 SG; month helpers', () => {
    expect(isOfficeHours(new Date('2026-12-14T02:00:00Z'))).toBe(true) // Mon 10:00 SG
    expect(isOfficeHours(new Date('2026-12-14T11:00:00Z'))).toBe(false) // Mon 19:00 SG
    expect(isOfficeHours(new Date('2026-12-13T02:00:00Z'))).toBe(false) // Sun
    expect(currentMonthSG(new Date('2026-12-31T17:00:00Z'))).toBe('2027-01')
    expect(monthLabel('2026-12')).toBe('December 2026')
  })
  it('selectors and sort toggle', () => {
    expect(ownLines(lines, 's')).toHaveLength(2)
    expect(whereUsedLines(lines, 'a')).toHaveLength(2)
    expect(totalWeight(ownLines(lines, 's'))).toBe(4)
    expect(nextSortState(null, 'code')).toEqual({ key: 'code', dir: 'asc' })
    expect(nextSortState({ key: 'code', dir: 'asc' }, 'code')).toEqual({ key: 'code', dir: 'desc' })
    expect(sortRows([{ n: 'B' }, { n: 'A' }], { key: 'n', dir: 'asc' }, (r) => r.n).map((r) => r.n)).toEqual(['A', 'B'])
  })
})
