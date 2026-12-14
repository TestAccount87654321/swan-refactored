import { supabase } from '../../supabaseClient'

export async function fetchIsAdmin(email: string | undefined): Promise<boolean> {
  if (!email) return false
  const { data, error } = await supabase
    .from('staff_directory')
    .select('role')
    .eq('email', email)
    .maybeSingle()
  if (error || !data) return false
  return (data as { role: string }).role === 'admin'
}

// The role of a staff member, looked up by the email they signed in
// with. Returns null when the email is not in the staff directory
// (for example a staff member with no email, who signs in by name
// with a placeholder address). Callers treat null as staff, so the
// office-hours limit applies unless the role is confirmed admin.
export async function fetchStaffRole(
  email: string | undefined,
): Promise<string | null> {
  if (!email) return null
  const { data, error } = await supabase
    .from('staff_directory')
    .select('role')
    .eq('email', email)
    .maybeSingle()
  if (error || !data) return null
  return (data as { role: string }).role
}

// Office hours for staff sign-in and use: weekdays, 9am–6pm
// Singapore time. Singapore is UTC+8 all year (no daylight saving),
// so shifting the date by 8 hours and reading it with UTC getters
// gives Singapore's clock and day of week. 9am is allowed, 6pm is
// not; Saturday and Sunday are never office hours.
