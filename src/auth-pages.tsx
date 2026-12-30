import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router'
import { useDemo, type Mode } from './demo-account'
import { Button, ErrorState, Field, Icon, Input, LoadingState, Password } from './ui'
import { minimumPasswordLength } from './account-rules'

export const textLink = 'inline-flex min-h-11 items-center rounded-md text-sm font-bold text-ink underline-offset-4 hover:underline focus-visible:underline'

export function PageHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <div className="mb-6">
    <p className="flex items-center gap-2.5 text-xs font-bold tracking-[.15em] text-muted uppercase"><span aria-hidden="true" className="h-0.5 w-6 rounded-full bg-accent" />{eyebrow}</p>
    <h1 tabIndex={-1} className="mt-3 text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.1] font-bold tracking-[-.065em]">{title}</h1>
    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{children}</p>
  </div>
}

function Email({ placeholder = 'you@example.com' }: { placeholder?: string }) {
  return <Field id="email" label="Email address" icon="mail"><Input id="email" name="email" type="email" placeholder={placeholder} autoComplete="off" required className="pl-11" /></Field>
}

function value(data: FormData, key: string) { return String(data.get(key) ?? '') }

export function Login() {
  const demo = useDemo()
  const navigate = useNavigate()
  const location = useLocation()
  const [role, setRole] = useState<Mode>('Traveler')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (demo.authLoading) return <LoadingState>Checking your account…</LoadingState>
  const requested = (location.state as { returnTo?: string } | null)?.returnTo
  const safeReturnTo = requested && /^\/(?!\/|\\)/.test(requested) && !/^\/(login|session-expired|account-unavailable)(?:[/?#]|$)/.test(requested) ? requested : null
  if (demo.account) return <Navigate replace to={demo.account.verification === 'Verified' ? safeReturnTo ?? (demo.mode === 'Host' ? '/workspace' : '/workspace/stays') : '/verify'} />

  async function signIn(email: string, password: string) {
    setPending(true)
    setError('')
    try {
      const account = await demo.signIn(email, password, role)
      if (!account) {
        setError('The email or password is incorrect. Please try again.')
        return
      }
      if (account.status && account.status !== 'Active') {
        navigate('/account-unavailable', { replace: true, state: { status: account.status } })
        return
      }
      const returnTo = safeReturnTo ?? (role === 'Traveler' ? '/workspace/stays' : '/workspace')
      const showHomeLoader = account.verification === 'Verified' && role === 'Traveler' && /^\/workspace\/stays(?:[?#]|$)/.test(returnTo)
      navigate(account.verification === 'Verified' ? returnTo : '/verify', { replace: true, state: showHomeLoader ? { showHomeLoader: true } : undefined })
    } catch {
      setError('We couldn’t connect to sign in. Please try again.')
    } finally {
      setPending(false)
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    void signIn(value(data, 'email'), value(data, 'password'))
  }

  return <>
    <PageHeading eyebrow="Your Air Visitor account" title="Welcome back.">Sign in to explore stays or host in Sri Lanka’s south.</PageHeading>
    <form onSubmit={submit} className="login-form space-y-4">
      <fieldset>
        <legend className="sr-only">Account mode</legend>
        <div className="login-mode-selector grid grid-cols-2 gap-1 rounded-xl p-1.5">
          {([{ label: 'Traveler', mode: 'Traveler', icon: 'user' }, { label: 'Hoster', mode: 'Host', icon: 'home' }] as const).map((item) => <label key={item.mode} className="relative">
            <input type="radio" name="mode" checked={role === item.mode} onChange={() => setRole(item.mode)} className="peer sr-only" />
            <span className="login-mode-option flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"><Icon name={item.icon} className="size-[17px]" />{item.label}</span>
          </label>)}
        </div>
      </fieldset>
      <Email />
      <div>
        <Password />
        <div className="flex justify-end"><Link className={textLink} to="/forgot-password">Forgot password?</Link></div>
      </div>
      {error && <p role="alert" className="flex items-start gap-2 text-sm leading-relaxed text-red-700"><Icon name="info" className="mt-0.5 size-4 shrink-0" /><span>{error}</span></p>}
      <Button type="submit" disabled={pending} className="relative -mt-2 min-h-13 w-full !text-base">{pending ? 'Signing in…' : 'Sign In'} <Icon name="arrow" className="absolute right-4 size-[19px]" /></Button>
    </form>
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">New to Air Visitor? <Link className={`${textLink} underline`} to="/sign-up">Create account</Link></p>
  </>
}

export function SignUp() {
  const demo = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  if (demo.authLoading) return <LoadingState>Checking your account…</LoadingState>
  if (demo.account) return <Navigate replace to="/verify" />

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = value(data, 'name').trim()
    const phone = value(data, 'phone').trim()
    const password = value(data, 'password')
    if (!name || phone.replace(/\D/g, '').length < 8 || phone.replace(/\D/g, '').length > 15) return setError('Enter your name and a valid mobile number.')
    if (password !== value(data, 'confirm')) return setError('The passwords don’t match.')
    setPending(true)
    setError('')
    try {
      const problem = await demo.register(name, value(data, 'email'), phone, password)
      if (problem) { setError(problem); return }
      navigate('/verify', { replace: true })
    } catch {
      setError('We couldn’t create your account. Please try again.')
    } finally {
      setPending(false)
    }
  }

  return <>
    <PageHeading eyebrow="One account, every mode" title="Create account">Create your account to explore stays or host in Sri Lanka’s south.</PageHeading>
    <form onSubmit={(event) => { event.preventDefault(); void submit(event) }} className="space-y-3.5">
      <Field id="name" label="Full name" icon="user"><Input id="name" name="name" placeholder="Sam Perera" autoComplete="off" className="pl-11" required /></Field>
      <Email />
      <Field id="phone" label="Mobile number" icon="phone"><Input id="phone" name="phone" type="tel" placeholder="+94 77 000 0102" autoComplete="off" className="pl-11" required /></Field>
      <Password minLength={minimumPasswordLength} placeholder="At least 8 characters" />
      <Password name="confirm" label="Confirm password" placeholder="Re-enter your password" minLength={minimumPasswordLength} />
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" disabled={pending} className="min-h-13 w-full">{pending ? 'Creating account…' : 'Create account'} <Icon name="arrow" className="size-[18px]" /></Button>
    </form>
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">Already have an account? <Link className={`${textLink} underline`} to="/login">Sign in</Link></p>
  </>
}

function BackToLogin() {
  return <Link to="/login" className={`${textLink} mb-3 gap-2`}><Icon name="back" className="size-4" /> Back to sign in</Link>
}

export function ForgotPassword() {
  const demo = useDemo()
  const [sent, setSent] = useState(false)
  return <>
    <BackToLogin />
    <PageHeading eyebrow="Account recovery" title="Forgot password?">Enter the email address you use for Air Visitor.</PageHeading>
    {!sent ? <form onSubmit={(event) => { event.preventDefault(); demo.requestReset(value(new FormData(event.currentTarget), 'email')); setSent(true) }} className="space-y-4">
      <Email />
      <Button type="submit" className="min-h-13 w-full">Request reset link <Icon name="arrow" className="size-[18px]" /></Button>
    </form> : <div className="space-y-3 rounded-xl border border-line p-4">
      <p role="status" className="text-sm leading-relaxed">If an account matches this email, password reset instructions will be sent.</p>
      {demo.resetEmail ? <Link className={`${textLink} underline`} to="/reset-password">Continue to reset password <Icon name="arrow" className="ml-2 size-4" /></Link> : <Button variant="secondary" onClick={() => setSent(false)}>Try another address</Button>}
    </div>}
  </>
}

export function ResetPassword() {
  const demo = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [expired, setExpired] = useState(() => Date.now() >= demo.resetExpiresAt)
  useEffect(() => {
    const timeout = window.setTimeout(() => setExpired(true), Math.max(0, demo.resetExpiresAt - Date.now()))
    return () => window.clearTimeout(timeout)
  }, [demo.resetExpiresAt])
  return <>
    <BackToLogin />
    <PageHeading eyebrow="Account recovery" title="Reset password">Choose a new password for your account.</PageHeading>
    {!demo.resetEmail || expired ? <ErrorState>This reset link has expired or is invalid. <Link className={`${textLink} underline`} to="/forgot-password">Request a new link</Link>.</ErrorState> : <form onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const password = value(data, 'password')
      if (password !== value(data, 'confirm')) return setError('The passwords don’t match.')
      if (demo.completeReset(password)) navigate('/login', { replace: true })
      else setExpired(true)
    }} className="space-y-4">
      <Password label="New password" minLength={minimumPasswordLength} placeholder="At least 8 characters" />
      <Password name="confirm" label="Confirm password" minLength={minimumPasswordLength} placeholder="Re-enter your password" />
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" className="min-h-13 w-full">Save new password <Icon name="arrow" className="size-[18px]" /></Button>
    </form>}
  </>
}

export function SessionExpired() {
  const location = useLocation()
  const returnTo = (location.state as { returnTo?: string } | null)?.returnTo
  return <div className="space-y-4">
    <PageHeading eyebrow="Account security" title="Your session has expired">For your security, you’ve been signed out after a period of inactivity. Sign in again to continue.</PageHeading>
    <Link to="/login" replace state={{ returnTo }} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-bold text-on-accent">Sign in again <Icon name="arrow" className="size-4" /></Link>
  </div>
}

export function AccountUnavailable() {
  const { state } = useLocation()
  const suspended = (state as { status?: string } | null)?.status === 'Suspended'
  return <div className="space-y-4">
    <PageHeading eyebrow="Account status" title={suspended ? 'Account suspended' : 'Account unavailable'}>Your account can’t access Air Visitor at this time. Contact support for help with your account status.</PageHeading>
    <details className="rounded-xl border border-line p-4"><summary className="cursor-pointer text-sm font-semibold">Contact support</summary><p className="mt-2 text-sm leading-relaxed text-muted">Contact your Air Visitor administrator to request a review of your account status.</p></details>
    <BackToLogin />
  </div>
}
