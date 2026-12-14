import { useState } from 'react'
import { supabase, isConfigured } from '../supabaseClient'
import { fetchStaffRole, isOfficeHours } from '../lib/db'
import { ErrorBox } from './ui'
import { MESSAGES } from '../lib/messages'

export default function AuthScreen() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (!isConfigured) {
    return (
      <div className="mx-auto max-w-md px-4 py-16">
        <div
          className="rounded-xl border p-6"
          style={{
            background: 'var(--surface)',
            borderColor: 'var(--border)',
          }}
        >
          <h1 className="text-xl font-bold">Swan Bill of Materials</h1>
          <p className="mt-3 text-sm" style={{ color: 'var(--dim)' }}>
            {MESSAGES.supabaseNotConfigured}
          </p>
          <pre
            className="mt-3 overflow-x-auto rounded-lg p-3 text-xs"
            style={{ background: 'var(--surface-alt)' }}
          >
            VITE_SUPABASE_URL=https://your-project-ref.supabase.co{'\n'}
            VITE_SUPABASE_ANON_KEY=your-anon-public-key
          </pre>
        </div>
      </div>
    )
  }

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setBusy(true)
    const id = identifier.trim()
    let email = id
    let role: string | null = null
    if (!id.includes('@')) {
      // Staff name: look up the email (and role) in the staff directory.
      const escaped = id.replace(/[%_\\]/g, (m) => `\\${m}`)
      const { data, error: lookupError } = await supabase
        .from('staff_directory')
        .select('email, role')
        .ilike('display_name', escaped)
        .maybeSingle()
      if (lookupError) {
        setError(MESSAGES.nameLookupFailed)
        setBusy(false)
        return
      }
      if (!data) {
        setError(MESSAGES.noStaffMemberNamed(id))
        setBusy(false)
        return
      }
      // The email is optional: a staff member without one signs in
      // with an internal placeholder address built from the name
      // (e.g. lean@swan.local). The account itself is created with
      // that same address, so the name and password are all the
      // staff member ever types.
      const storedEmail = (data as { email: string | null }).email
      email =
        storedEmail && storedEmail.trim() !== ''
          ? storedEmail
          : `${id.toLowerCase().replace(/[^a-z0-9]/g, '')}@swan.local`
      role = (data as { role: string | null }).role
    }
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) {
      setError(error.message)
      setBusy(false)
      return
    }
    // Staff may only sign in during office hours (weekdays, 9am–6pm,
    // Singapore time). Admins are exempt. If the role was not already
    // known (an email sign-in), look it up; anyone whose role cannot
    // be confirmed is treated as staff, so the limit applies.
    if (role === null) {
      role = await fetchStaffRole(email)
    }
    if (role !== 'admin' && !isOfficeHours()) {
      await supabase.auth.signOut()
      setError(
        MESSAGES.staffSignInOfficeHours,
      )
      setBusy(false)
      return
    }
    setBusy(false)
  }

  return (
    <div data-testid="auth-screen" className="mx-auto max-w-md px-4 py-16">
      <div
        className="rounded-xl border p-6"
        style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
      >
        <h1 className="text-xl font-bold">Swan Bill of Materials</h1>
        <form onSubmit={signIn} className="mt-5 flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Email or name
            <input
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@company.com or Tan"
              data-testid="auth-identifier"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            Password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Your password"
              data-testid="auth-password"
            />
          </label>
          {error && <ErrorBox messages={[error]} />}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={busy}
              data-testid="auth-sign-in-button"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-sm font-medium cursor-pointer hover:opacity-80 disabled:opacity-50"
              style={{ background: 'var(--raw)', color: 'var(--raw-on)' }}
            >
              {busy ? MESSAGES.signingIn : 'Sign in'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
