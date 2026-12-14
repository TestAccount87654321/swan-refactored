import { useCallback, useEffect, useMemo, useState } from 'react'
import { computeRolledCosts } from '../lib/bom'
import { fetchAll } from '../lib/db'
import { MESSAGES } from '../lib/messages'
import type { BomLine, Item, ItemType } from '../lib/types'

/**
 * Items/lines data with full and quiet refresh. Reloads when the
 * signed-in user id changes (not on token refresh).
 */
export function useBomData(userId: string | undefined) {
  const [items, setItems] = useState<Item[]>([])
  const [lines, setLines] = useState<BomLine[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setLoadError(null)
    try {
      const data = await fetchAll()
      setItems(data.items)
      setLines(data.lines)
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : MESSAGES.couldNotLoadData)
    } finally {
      setLoading(false)
    }
  }, [])

  const refreshQuiet = useCallback(async () => {
    try {
      const data = await fetchAll()
      setItems(data.items)
      setLines(data.lines)
    } catch {
      // Keep the old data.
    }
  }, [])

  useEffect(() => {
    if (userId) void refresh()
  }, [userId, refresh])

  const rolledCosts = useMemo(
    () => computeRolledCosts(items, lines),
    [items, lines],
  )

  const counts = useMemo(() => {
    const c: Record<ItemType, number> = { raw: 0, semi: 0, finished_goods: 0 }
    for (const i of items) c[i.type]++
    return c
  }, [items])

  return {
    items,
    lines,
    loading,
    loadError,
    refresh,
    refreshQuiet,
    rolledCosts,
    counts,
  }
}
