import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { fetchIsAdmin, isOfficeHours } from '../lib/db'
import { isConfigured, supabase } from '../supabaseClient'

/**
 * Auth session, admin role and office-hours lock.
 * Role lookup watches email (not the session object) and data reload
 * watches user id, so hourly token refreshes do not storm the API.
 * The lock waits for the role check so an admin is never locked out
 * by the brief unknown.
 */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [roleChecked, setRoleChecked] = useState(false)
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    if (!isConfigured) {
      setAuthReady(true)
      return
    }
    supabase.auth
      .getSession()
      .then(({ data }) => {
        setSession(data.session)
        setAuthReady(true)
      })
      .catch(() => {
        setAuthReady(true)
      })
    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => setSession(nextSession),
    )
    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    let cancelled = false
    setIsAdmin(false)
    setRoleChecked(false)
    if (session?.user?.email) {
      void fetchIsAdmin(session.user.email).then((admin) => {
        if (!cancelled) {
          setIsAdmin(admin)
          setRoleChecked(true)
        }
      })
    } else {
      setRoleChecked(true)
    }
    return () => {
      cancelled = true
    }
  }, [session?.user?.email])

  useEffect(() => {
    if (!session || !roleChecked || isAdmin) {
      setLocked(false)
      return
    }
    const check = () => setLocked(!isOfficeHours())
    check()
    const timer = window.setInterval(check, 60_000)
    return () => window.clearInterval(timer)
  }, [session, roleChecked, isAdmin])

  const displayName =
    (session?.user?.user_metadata?.display_name as string | undefined)?.trim() ||
    session?.user?.email ||
    ''

  const signOut = () => void supabase.auth.signOut()

  return { session, authReady, isAdmin, locked, displayName, signOut }
}
