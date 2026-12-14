export type SortDir = 'asc' | 'desc'

export interface SortState<Key extends string> {
  key: Key
  dir: SortDir
}

/** Next sort state when a sort control is tapped. */
export function nextSortState<Key extends string>(
  current: SortState<Key> | null,
  key: Key,
): SortState<Key> {
  return current?.key === key
    ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
    : { key, dir: 'asc' }
}

/** Sort rows by a string/number accessor for the active key. */
export function sortRows<T, Key extends string>(
  rows: T[],
  sort: SortState<Key> | null,
  value: (row: T, key: Key) => string | number,
): T[] {
  if (!sort) return rows
  const dir = sort.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const va = value(a, sort.key)
    const vb = value(b, sort.key)
    const cmp =
      typeof va === 'string' && typeof vb === 'string'
        ? va.localeCompare(vb)
        : Number(va) - Number(vb)
    return cmp * dir
  })
}
