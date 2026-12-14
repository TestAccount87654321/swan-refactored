import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || undefined
const anonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || undefined

/** True once the Supabase project URL and anon key are configured. */
export const isConfigured = Boolean(url && anonKey)

/**
 * Supabase client. When the env vars are missing we still create a client
 * against a placeholder URL so the app can render the setup notice instead
 * of crashing; no real request will succeed against it.
 */
export const supabase: SupabaseClient = createClient(
  url ?? 'https://placeholder.supabase.co',
  anonKey ?? 'placeholder-anon-key',
)
