import { supabase } from '../../supabaseClient'
import type { FormulaInput } from '../types'

export async function replaceFormula(
  itemId: string,
  formula: FormulaInput[],
  displayName: string,
): Promise<void> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const { error: delError } = await supabase
    .from('bom_lines')
    .delete()
    .eq('item_id', itemId)
  if (delError) throw new Error(delError.message)
  if (formula.length > 0) {
    const { error } = await supabase.from('bom_lines').insert(
      formula.map((f) => ({
        id: crypto.randomUUID(),
        item_id: itemId,
        component_id: f.component_id,
        qty: f.qty,
        created_by: by,
        created_on: now,
        modified_by: by,
        modified_on: now,
      })),
    )
    if (error) throw new Error(error.message)
  }
  const { error: touchError } = await supabase
    .from('items')
    .update({ modified_by: by, modified_on: now })
    .eq('id', itemId)
  if (touchError) throw new Error(touchError.message)
}

