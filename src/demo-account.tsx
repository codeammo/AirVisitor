import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { neatEmail, phoneKey, registrationError, validPassword, validPhone } from './account-rules'
import { canDecideVerification, canStartVerification, verificationAccess } from './review-rules'
export { neatEmail } from './account-rules'

export type Mode = 'Traveler' | 'Host' | 'Co-host'
export type Outcome = 'Verified' | 'Under manual review' | 'Rejected'
export type VerificationStatus = 'Not started' | 'Checking' | Outcome
type Currency = 'USD' | 'EUR'
export type AccountStatus = 'Active' | 'Suspended' | 'Deactivated'
type ReviewCase = { kind: string; flag: string; match: string; at: number; reason?: string; decisionAt?: number }
type Account = { name: string; email: string; phone: string; password?: string; verification: VerificationStatus; currency?: Currency; deletionRequested?: boolean; deletionRequestedAt?: number; deletionReviewedAt?: number; status?: AccountStatus; reviewCase?: ReviewCase }
type Activity = { id: string; who: string; action: string; subject: string; at: number; admin: boolean }
export const sampleEmail = 'demo@airvisitor.example'
export const samplePassword = 'SouthernDemo1'
export const adminEmail = 'admin@airvisitor.example'
export const adminPassword = 'AdminDemo1'
const seed: Account = { name: 'Sam Perera', email: sampleEmail, phone: '0770000101', password: samplePassword, verification: 'Not started' }
const demoAccounts = (): Account[] => [seed, { ...seed, name: 'Maya Silva', email: 'maya@airvisitor.example', phone: '0770000102', verification: 'Verified' },
  { ...seed, name: 'Isha Fernando', email: 'isha@airvisitor.example', phone: '0770000103', verification: 'Under manual review', reviewCase: { kind: 'Passport', flag: 'Image quality flagged', match: 'Inconclusive', at: Date.now() - 7200000 } },
  { ...seed, name: 'Dev Jayasinghe', email: 'dev@airvisitor.example', phone: '0770000104', verification: 'Verified' },
  { ...seed, name: 'Leah Dias', email: 'leah@airvisitor.example', phone: '0770000105', verification: 'Under manual review', deletionRequested: true, reviewCase: { kind: 'NIC', flag: 'Escalated for a second review', match: 'Possible match', at: Date.now() - 10800000 } }]

function useDemoState() {
  const [accounts, setAccounts] = useState<Account[]>(demoAccounts)
  const [activeEmail, setActiveEmail] = useState('')
  const [remoteAccount, setRemoteAccount] = useState<Account | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [admin, setAdmin] = useState(false)
  const [mode, setModeState] = useState<Mode>('Traveler')
  const [search, setSearch] = useState('')
  const [resetEmail, setResetEmail] = useState('')
  const [resetExpiresAt, setResetExpiresAt] = useState(0)
  const [toast, setToast] = useState('')
  const [activity, setActivity] = useState<Activity[]>(() => [
    { id: 'seed-v', who: 'isha@airvisitor.example', action: 'Verification submitted', subject: 'Passport · Manual review', at: Date.now() - 7200000, admin: false },
    { id: 'seed-d', who: 'dev@airvisitor.example', action: 'Dispute opened', subject: 'Tangalle Sand Villa', at: Date.now() - 14400000, admin: false },
    { id: 'seed-l', who: sampleEmail, action: 'Listing published', subject: 'Mirissa Garden Loft', at: Date.now() - 86400000, admin: false },
    { id: 'seed-a', who: adminEmail, action: 'Verification approved', subject: 'maya@airvisitor.example · Identity confirmed', at: Date.now() - 172800000, admin: true },
  ])
  const account = remoteAccount ?? accounts.find((entry) => entry.email === activeEmail && (!entry.status || entry.status === 'Active'))
  useEffect(() => {
    let active = true
    fetch('/api/auth/session', { credentials: 'same-origin' })
      .then(async (response) => response.ok ? response.json() : { authenticated: false })
      .then((result: { authenticated?: boolean; user?: Account & { mode?: Mode } }) => {
        if (!active || !result.authenticated || !result.user) return
        setRemoteAccount(result.user)
        setActiveEmail(result.user.email)
        setModeState(result.user.mode === 'Host' ? 'Host' : 'Traveler')
      })
      .catch(() => undefined)
      .finally(() => { if (active) setAuthLoading(false) })
    return () => { active = false }
  }, [])
  function setMode(next: Mode) {
    if (next !== 'Traveler' && (!account || verificationAccess(account.verification, account.status ?? 'Active') !== 'allowed')) return
    if (remoteAccount && next !== 'Co-host') {
      fetch('/api/auth/mode', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: next }),
      }).then((response) => {
        if (!response.ok) throw new Error('Mode switch failed')
        setModeState(next)
      }).catch(() => setToast('We couldn’t switch modes. Please try again.'))
      return
    }
    setModeState(next)
  }
  function record(action: string, subject: string, asAdmin = false, actor = activeEmail) {
    if (asAdmin && !admin || !asAdmin && !actor) return
    setActivity((items) => [{ id: crypto.randomUUID(), who: asAdmin ? adminEmail : actor, action, subject, at: Date.now(), admin: asAdmin }, ...items])
  }
  function enterAdmin(email: string, password: string) {
    if (neatEmail(email) !== adminEmail || password !== adminPassword) return false
    setAdmin(true)
    setActivity((items) => [{ id: crypto.randomUUID(), who: adminEmail, action: 'Signed in', subject: 'Administrator workspace', at: Date.now(), admin: true }, ...items])
    return true
  }
  function exitAdmin() {
    record('Signed out', 'Administrator workspace', true)
    setAdmin(false)
  }
  function manageAccount(email: string, status: AccountStatus) {
    if (!admin || !accounts.some((item) => item.email === email)) return
    setAccounts((items) => items.map((item) => item.email === email ? { ...item, status } : item))
    if (status !== 'Active' && activeEmail === email) setActiveEmail('')
    record(({ Active: 'Account reactivated', Suspended: 'Account suspended', Deactivated: 'Account deactivated' })[status], email, true)
    setToast('Account status updated.')
  }
  function reviewDeletion(email: string) {
    if (!admin || !accounts.some((item) => item.email === email && item.deletionRequested)) return
    setAccounts((items) => items.map((item) => item.email === email ? { ...item, deletionRequested: false, deletionReviewedAt: Date.now() } : item))
    record('Deletion request reviewed', email, true)
    setToast('Request marked reviewed. No data was deleted.')
  }
  function decideVerification(email: string, approved: boolean, reason: string) {
    const subject = accounts.find((entry) => entry.email === email)
    if (!subject || !canDecideVerification({ isAdmin: admin, status: subject.verification, reason })) return false
    const decisionAt = Date.now()
    setAccounts((items) => items.map((entry) => entry.email === email ? { ...entry, verification: approved ? 'Verified' : 'Rejected', reviewCase: entry.reviewCase && { ...entry.reviewCase, reason: reason.trim(), decisionAt } } : entry))
    record(approved ? 'Verification approved' : 'Verification rejected', `${email} · ${reason.trim()}`, true)
    setToast(approved ? 'Verification approved.' : 'Verification rejected.')
    return true
  }

  async function signIn(email: string, password: string, startingMode: Mode): Promise<Account | false> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: neatEmail(email), password, mode: startingMode }),
    })
    const result = await response.json().catch(() => ({})) as { error?: string; status?: string; user?: Account }
    if (response.status === 401) return false
    if (response.status === 403 && result.error === 'account_unavailable') {
      const status: AccountStatus = result.status === 'SUSPENDED' ? 'Suspended' : 'Deactivated'
      return { name: '', email: neatEmail(email), phone: '', verification: 'Not started', status }
    }
    if (!response.ok || !result.user) throw new Error('Authentication service unavailable')
    setRemoteAccount(result.user)
    setActiveEmail(result.user.email)
    setModeState(result.user.verification === 'Verified' && startingMode === 'Host' ? 'Host' : 'Traveler')
    return result.user
  }

  async function register(name: string, email: string, phone: string, password: string): Promise<string> {
    const error = registrationError({ name, email, phone, password }, [], adminEmail)
    if (error) return error
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), email: neatEmail(email), phone: phone.trim(), password }),
    })
    const result = await response.json().catch(() => ({})) as { error?: string; user?: Account }
    if (response.status === 409) return 'An account already exists with this email or mobile number. Sign in or reset your password instead.'
    if (!response.ok || !result.user) return 'We couldn’t create your account. Check your details and try again.'
    setRemoteAccount(result.user)
    setActiveEmail(result.user.email)
    setModeState('Traveler')
    return ''
  }

  async function signOut() {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined)
    setActiveEmail('')
    setRemoteAccount(null)
    setSearch('')
    setResetEmail('')
    setModeState('Traveler')
    setToast('You’ve been signed out.')
  }

  const expireSession = useCallback(() => {
    void fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' }).catch(() => undefined)
    setActiveEmail('')
    setRemoteAccount(null)
    setSearch('')
    setModeState('Traveler')
    setResetEmail('')
  }, [])

  function requestReset(email: string) {
    const normalized = neatEmail(email)
    setResetEmail(accounts.some((entry) => entry.email === normalized) ? normalized : '')
    setResetExpiresAt(Date.now() + 30 * 60 * 1000)
  }

  function completeReset(password: string) {
    if (!resetEmail || Date.now() >= resetExpiresAt || !validPassword(password)) return false
    setAccounts((items) => items.map((entry) => entry.email === resetEmail ? { ...entry, password } : entry))
    setResetEmail('')
    setToast('Password updated. You can sign in now.')
    return true
  }

  function review(outcome: Outcome, kind = 'NIC') {
    const email = activeEmail
    const subject = accounts.find((entry) => entry.email === email) ?? (remoteAccount?.email === email ? remoteAccount : undefined)
    if (!subject || !canStartVerification(subject.verification) || (outcome !== 'Under manual review' && outcome !== 'Verified' && outcome !== 'Rejected')) return false
    setAccounts((items) => items.map((entry) => entry.email === email ? { ...entry, verification: 'Checking' } : entry))
    setRemoteAccount((entry) => entry?.email === email ? { ...entry, verification: 'Checking' } : entry)
    window.setTimeout(() => {
      setAccounts((items) => items.map((entry) => entry.email === email ? { ...entry, verification: outcome, reviewCase: { kind, flag: outcome === 'Under manual review' ? 'Escalated from identity check' : 'Identity check', match: outcome === 'Verified' ? 'Match' : outcome === 'Rejected' ? 'No match' : 'Inconclusive', at: Date.now() } } : entry))
      setRemoteAccount((entry) => entry?.email === email ? { ...entry, verification: outcome, reviewCase: { kind, flag: outcome === 'Under manual review' ? 'Escalated from identity check' : 'Identity check', match: outcome === 'Verified' ? 'Match' : outcome === 'Rejected' ? 'No match' : 'Inconclusive', at: Date.now() } } : entry)
      record('Verification submitted', `${kind} · ${outcome}`, false, email)
    }, 1100)
    return true
  }

  function resubmit() {
    if (!accounts.some((entry) => entry.email === activeEmail && entry.verification === 'Rejected')) return false
    setAccounts((items) => items.map((entry) => entry.email === activeEmail ? { ...entry, verification: 'Not started', reviewCase: undefined } : entry))
    return true
  }

  function updateAccount(changes: Partial<Account>) {
    setRemoteAccount((entry) => entry ? { ...entry, ...changes } : entry)
    setAccounts((items) => items.map((entry) => entry.email === activeEmail ? { ...entry, ...changes } : entry))
  }
  function updateProfile(name: string, phone: string) {
    if (!account || !name.trim() || !validPhone(phone) || accounts.some((item) => item.email !== activeEmail && phoneKey(item.phone) === phoneKey(phone))) return false
    updateAccount({ name: name.trim(), phone: phone.trim() })
    return true
  }
  function changePassword(current: string, password: string) {
    if (!account || account.password !== current || !validPassword(password)) return false
    updateAccount({ password })
    return true
  }
  return { account, authLoading, admin, enterAdmin, exitAdmin, manageAccount, reviewDeletion, decideVerification, record, expireSession,
    directory: admin ? accounts.map(({ password: _password, ...entry }) => entry) : [], activity: admin ? activity : [],
    mode, setMode, currency: account?.currency ?? 'USD' as Currency, setCurrency: (currency: Currency) => updateAccount({ currency }), search, setSearch, resetEmail, resetExpiresAt, toast, setToast, signIn, register, signOut, requestReset, completeReset, review, resubmit, updateProfile, changePassword,
    requestDeletion: () => { updateAccount({ deletionRequested: true, deletionRequestedAt: Date.now(), deletionReviewedAt: undefined }); record('Deletion requested', activeEmail) } }
}

const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  return <DemoContext.Provider value={useDemoState()}>{children}</DemoContext.Provider>
}

export function useDemo() {
  const demo = useContext(DemoContext)
  if (!demo) throw new Error('Air Visitor account provider is missing')
  return demo
}
