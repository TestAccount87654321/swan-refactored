import { supabase } from '../../supabaseClient'
import type { JobStep, JobStepLine } from '../types'

function toJobStep(row: Record<string, unknown>): JobStep {
  return {
    id: String(row.id),
    item_id: String(row.item_id ?? ''),
    created_by: String(row.created_by ?? 'admin'),
    created_on: String(row.created_on ?? ''),
    modified_by: String(row.modified_by ?? 'admin'),
    modified_on: String(row.modified_on ?? ''),
  }
}

function toJobStepLine(row: Record<string, unknown>): JobStepLine {
  return {
    id: String(row.id),
    step_id: String(row.step_id),
    component_id: String(row.component_id),
    weight: Number(row.weight ?? 0),
    remarks: row.remarks == null ? null : String(row.remarks),
    created_by: String(row.created_by ?? 'admin'),
    created_on: String(row.created_on ?? ''),
    modified_by: String(row.modified_by ?? 'admin'),
    modified_on: String(row.modified_on ?? ''),
  }
}

export interface JobSheetData {
  steps: JobStep[]
  lines: JobStepLine[]
}

export async function fetchJobSheet(): Promise<JobSheetData> {
  const [stepsRes, linesRes] = await Promise.all([
    supabase
      .from('job_steps')
      .select('*')
      .order('created_on', { ascending: true }),
    supabase
      .from('job_step_lines')
      .select('*')
      .order('created_on', { ascending: true }),
  ])
  if (stepsRes.error) throw new Error(stepsRes.error.message)
  if (linesRes.error) throw new Error(linesRes.error.message)
  return {
    steps: (stepsRes.data as Record<string, unknown>[]).map(toJobStep),
    lines: (linesRes.data as Record<string, unknown>[]).map(toJobStepLine),
  }
}

/**
 * Whether the signed-in user is an admin. The role lives in the staff
 * directory (the user table); only admins may use Backup & data.
 * Anything unknown — no row, no email, a failed read — is not admin:
 * access is denied by default, never granted by default.
 */

export async function createJobStep(
  itemId: string,
  displayName: string,
): Promise<JobStep> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const { data, error } = await supabase
    .from('job_steps')
    .insert({
      item_id: itemId,
      created_by: by,
      created_on: now,
      modified_by: by,
      modified_on: now,
    })
    .select('*')
    .single()
  if (error) throw new Error(error.message)
  return toJobStep(data as Record<string, unknown>)
}

export async function deleteJobStep(id: string): Promise<void> {
  const { error } = await supabase.from('job_steps').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Replace a step's table with the given lines (weights already rounded
 * to 3 decimal places by the caller). Returns the saved lines. */
export async function saveJobStepLines(
  stepId: string,
  lines: { component_id: string; weight: number; remarks: string | null }[],
  displayName: string,
): Promise<JobStepLine[]> {
  const now = new Date().toISOString()
  const by = displayName || 'admin'
  const { error: delError } = await supabase
    .from('job_step_lines')
    .delete()
    .eq('step_id', stepId)
  if (delError) throw new Error(delError.message)
  const rows = lines.map((l) => ({
    id: crypto.randomUUID(),
    step_id: stepId,
    component_id: l.component_id,
    weight: l.weight,
    remarks: l.remarks,
    created_by: by,
    created_on: now,
    modified_by: by,
    modified_on: now,
  }))
  if (rows.length > 0) {
    const { error } = await supabase.from('job_step_lines').insert(rows)
    if (error) throw new Error(error.message)
  }
  const { error: touchError } = await supabase
    .from('job_steps')
    .update({ modified_by: by, modified_on: now })
    .eq('id', stepId)
  if (touchError) throw new Error(touchError.message)
  return rows.map((r) => toJobStepLine(r as unknown as Record<string, unknown>))
}

/** One row of an items import, for the review pop-up: what the row
 * is and what will happen to it. */
