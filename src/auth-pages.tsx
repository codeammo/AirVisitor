import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { sampleEmail, samplePassword, useDemo, type Mode } from './demo-account'
import { Button, ErrorState, Field, Icon, Input, Note, Password } from './ui'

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
  const [role, setRole] = useState<Mode>('Traveler')
  const [error, setError] = useState('')
  if (demo.account) return <Navigate replace to={demo.account.verification === 'Verified' ? '/workspace' : '/verify'} />

  function signIn(email: string, password: string) {
    const account = demo.signIn(email, password, role)
    if (!account) {
      setError('That email and password don’t match. Check your details, create a demo account, or try the sample account below.')
      return
    }
    navigate(account.verification === 'Verified' ? '/workspace' : '/verify', { replace: true })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    signIn(value(data, 'email'), value(data, 'password'))
  }

  return <>
    <PageHeading eyebrow="Your Air Visitor account" title="Welcome back.">Sign in to explore stays or host in Sri Lanka’s south.</PageHeading>
    <form onSubmit={submit} className="space-y-4">
      <fieldset>
        <legend className="mb-2 text-sm font-bold">Start in</legend>
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-icon p-1">
          {([{ label: 'Traveler', mode: 'Traveler', icon: 'user' }, { label: 'Hoster', mode: 'Host', icon: 'home' }] as const).map((item) => <label key={item.mode} className="relative">
            <input type="radio" name="mode" checked={role === item.mode} onChange={() => setRole(item.mode)} className="peer sr-only" />
            <span className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold peer-checked:bg-accent peer-checked:text-on-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink"><Icon name={item.icon} className="size-[17px]" />{item.label}</span>
          </label>)}
        </div>
        <p className="mt-2 text-sm text-muted">One account. Switch modes anytime after signing in.</p>
      </fieldset>
      <Email />
      <div>
        <Password />
        <div className="flex justify-end"><Link className={textLink} to="/forgot-password">Forgot password?</Link></div>
      </div>
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" className="relative -mt-2 min-h-13 w-full !text-base">Sign In <Icon name="arrow" className="absolute right-4 size-[19px]" /></Button>
    </form>
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">New to Air Visitor? <Link className={`${textLink} underline`} to="/sign-up">Create account</Link></p>
    <div className="mt-2 text-center"><button type="button" onClick={() => signIn(sampleEmail, samplePassword)} className="inline-flex min-h-11 cursor-pointer items-center rounded-md text-sm font-bold text-ink underline underline-offset-4">Try the sample account</button></div>
  </>
}

export function SignUp() {
  const demo = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  if (demo.account) return <Navigate replace to="/verify" />

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const name = value(data, 'name').trim()
    const phone = value(data, 'phone').trim()
    const password = value(data, 'password')
    if (!name || phone.replace(/\D/g, '').length < 8 || phone.replace(/\D/g, '').length > 15) return setError('Enter a name and a sample mobile number with 8 to 15 digits.')
    if (password !== value(data, 'confirm')) return setError('The passwords don’t match.')
    if (!demo.register(name, value(data, 'email'), phone, password)) return setError('An account already exists with this email or mobile number. Sign in or reset your password instead.')
    navigate('/verify', { replace: true })
  }

  return <>
    <PageHeading eyebrow="One account, every mode" title="Create account">Start with a demo account. You’ll verify your identity next.</PageHeading>
    <form onSubmit={submit} className="space-y-3.5">
      <Field id="name" label="Full name" icon="user"><Input id="name" name="name" placeholder="Sam Perera" autoComplete="off" className="pl-11" required /></Field>
      <Email />
      <Field id="phone" label="Mobile number" icon="phone"><Input id="phone" name="phone" type="tel" placeholder="+94 77 000 0102" autoComplete="off" className="pl-11" required /></Field>
      <Password minLength={8} placeholder="At least 8 characters" />
      <Password name="confirm" label="Confirm password" placeholder="Re-enter your password" minLength={8} />
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" className="min-h-13 w-full">Create account <Icon name="arrow" className="size-[18px]" /></Button>
    </form>
    <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">Already have an account? <Link className={`${textLink} underline`} to="/login">Sign in</Link></p>
    <Note>Use sample contact details and a password you don’t use elsewhere. Demo accounts disappear when you reload.</Note>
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
      <Email placeholder={sampleEmail} />
      <Button type="submit" className="min-h-13 w-full">Request reset link <Icon name="arrow" className="size-[18px]" /></Button>
    </form> : <div className="space-y-3 rounded-xl border border-line p-4">
      <p role="status" className="text-sm leading-relaxed">If that address matches a demo account, a reset link is ready below. No email was sent.</p>
      {demo.resetEmail ? <Link className={`${textLink} underline`} to="/reset-password">Open demo reset link <Icon name="arrow" className="ml-2 size-4" /></Link> : <Button variant="secondary" onClick={() => setSent(false)}>Try another address</Button>}
    </div>}
    <div className="mt-4"><Note>To try recovery without signing up, use {sampleEmail}.</Note></div>
  </>
}

export function ResetPassword() {
  const demo = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  return <>
    <BackToLogin />
    <PageHeading eyebrow="Account recovery" title="Reset password">Choose a new password for your demo account.</PageHeading>
    {!demo.resetEmail ? <ErrorState>This demo reset link isn’t available. <Link className={`${textLink} underline`} to="/forgot-password">Request a new link</Link>.</ErrorState> : <form onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const password = value(data, 'password')
      if (password !== value(data, 'confirm')) return setError('The passwords don’t match.')
      if (demo.completeReset(password)) navigate('/login', { replace: true })
    }} className="space-y-4">
      <Password label="New password" minLength={8} placeholder="At least 8 characters" />
      <Password name="confirm" label="Confirm password" minLength={8} placeholder="Re-enter your password" />
      {error && <ErrorState>{error}</ErrorState>}
      <Button type="submit" className="min-h-13 w-full">Save new password <Icon name="arrow" className="size-[18px]" /></Button>
    </form>}
  </>
}
