import BrandMark from "../brand-mark"
import { useState, type FormEvent, type ReactNode } from "react"
import { Icon, type IconName } from "../components/Icon"

export type LocalAccount = { name: string; email: string; phone: string; password: string }
type AuthPage = "login" | "sign-up" | "forgot-password" | "reset-password"
type Props = {
  page: AuthPage
  accounts: LocalAccount[]
  setAccounts: React.Dispatch<React.SetStateAction<LocalAccount[]>>
  onLogin: (role: "traveler" | "hoster", email: string) => void
}

const linkStyle = "inline-flex min-h-11 items-center rounded-md text-sm font-bold text-ink underline-offset-4 hover:underline"
const inputStyle = "min-h-[50px] w-full rounded-xl border border-line bg-white px-3.5 text-base text-ink placeholder:text-muted hover:border-muted"
const buttonStyle = "inline-flex min-h-[52px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-winter px-4 text-base font-bold text-white hover:bg-[#34599b]"

function AuthIcon({ name }: { name: IconName | "lock" | "user" | "back" }) {
  if (name === "lock") return <svg aria-hidden="true" viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 5v2" /></svg>
  return <Icon name={name === "user" ? "profile" : name === "back" ? "arrow" : name} size={18} />
}

function Field({ id, label, icon, children }: { id: string; label: string; icon: IconName | "lock" | "user"; children: ReactNode }) {
  return <div className="min-w-0">
    <label htmlFor={id} className="mb-2 block text-sm font-bold">{label}</label>
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted"><AuthIcon name={icon} /></span>
      {children}
    </div>
  </div>
}

function Input({ id, type = "text", placeholder, minLength, autoComplete = "off" }: { id: string; type?: string; placeholder: string; minLength?: number; autoComplete?: string }) {
  return <input id={id} name={id} type={type} placeholder={placeholder} minLength={minLength} autoComplete={autoComplete} required className={`${inputStyle} pl-11`} />
}

function Password({ id = "password", label = "Password", placeholder = "Enter your password", minLength }: { id?: string; label?: string; placeholder?: string; minLength?: number }) {
  const [visible, setVisible] = useState(false)
  return <Field id={id} label={label} icon="lock">
    <input id={id} name={id} required type={visible ? "text" : "password"} minLength={minLength} autoComplete="off" placeholder={placeholder} className={`${inputStyle} pl-11 pr-12`} />
    <button type="button" aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-controls={id} onClick={() => setVisible(!visible)} className="absolute inset-y-[3px] right-[3px] grid w-11 cursor-pointer place-items-center rounded-lg text-muted hover:bg-icon"><Icon name={visible ? "eyeOff" : "eye"} size={18} /></button>
  </Field>
}

function Coast() {
  const [available, setAvailable] = useState(true)
  return <aside aria-label="Discover southern Sri Lanka" className="relative isolate flex min-h-[348px] flex-col justify-between overflow-hidden rounded-xl bg-[#294448] text-white shadow-sm sm:min-h-[430px] lg:order-first lg:min-h-[690px] lg:self-stretch">
    {available ? <img src={`${import.meta.env.BASE_URL}dalawella-coast.png`} alt="Coconut palms overlooking the rocky Indian Ocean shoreline at Dalawella" onError={() => setAvailable(false)} className="absolute inset-0 -z-20 size-full object-cover object-[center_55%]" /> : <svg aria-hidden="true" viewBox="0 0 640 690" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-20 size-full"><rect width="640" height="690" fill="#446971" /><circle cx="447" cy="170" r="65" fill="#c3bda6" /><path d="M0 350Q115 305 265 366T640 303V690H0Z" fill="#29515a" /><path d="M0 508Q140 443 288 492T640 401V690H0Z" fill="#203d45" /></svg>}
    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#101c20]/95 via-[#101c20]/25 to-[#101c20]/10" />
    <div className="px-6 pt-6 sm:px-9 sm:pt-9 lg:px-11 lg:pt-10">
      <span className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#14262a]/80 px-3.5 py-2 text-xs font-bold tracking-[.14em] uppercase"><Icon name="pin" size={16} /> Dalawella Beach, Galle</span>
      {!available && <p className="mt-2 text-sm">Coastal photo unavailable</p>}
    </div>
    <div className="px-6 pt-10 pb-6 sm:px-9 sm:pb-8 lg:px-11 lg:pb-9">
      <p className="text-[43px] leading-[1.02] font-bold tracking-[-.065em] sm:text-[54px] xl:text-[68px]">The south is<br />calling.</p>
      <p className="mt-4 max-w-[365px] text-[15px] leading-relaxed text-white lg:mt-5 lg:text-base">Find a place to stay or welcome travelers to Sri Lanka’s southern coast.</p>
      <ul className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/40 pt-4 text-xs font-bold tracking-[.13em] uppercase lg:mt-8 lg:gap-x-4 lg:pt-5">
        {["Galle", "Matara", "Hambantota"].map((district, index) => <li key={district} className="flex items-center gap-3 lg:gap-4">{index > 0 && <span aria-hidden="true" className="size-1 rounded-full bg-white" />}{district}</li>)}
      </ul>
    </div>
  </aside>
}

function Heading({ eyebrow, title, children }: { eyebrow: string; title: string; children: ReactNode }) {
  return <div className="mb-6">
    <p className="flex items-center gap-2.5 text-xs font-bold tracking-[.15em] text-muted uppercase"><span aria-hidden="true" className="h-0.5 w-6 rounded-full bg-winter" />{eyebrow}</p>
    <h1 id="page-title" tabIndex={-1} className="mt-3 text-[clamp(2rem,3.4vw,3.2rem)] leading-[1.1] font-bold tracking-[-.065em]">{title}</h1>
    <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">{children}</p>
  </div>
}

export default function LoginPage({ page, accounts, setAccounts, onLogin }: Props) {
  const [role, setRole] = useState<"traveler" | "hoster">("traveler")
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)
  const [resetEmail, setResetEmail] = useState("")
  const [notice, setNotice] = useState("")
  const navigate = (destination: AuthPage) => {
    setError("")
    setSent(false)
    window.location.hash = `/${destination}`
  }
  const value = (data: FormData, key: string) => String(data.get(key) ?? "")
  const emailKey = (email: string) => email.trim().toLowerCase()
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError("")
    const data = new FormData(event.currentTarget)
    const email = emailKey(value(data, "email"))
    const password = value(data, "password")
    if (page === "login") {
      const account = accounts.find((item) => item.email === email)
      if (account && account.password !== password) return setError("That email and password don’t match.")
      setNotice("")
      onLogin(role, email)
    } else if (page === "sign-up") {
      const name = value(data, "name").trim()
      const phone = value(data, "phone").trim()
      const digits = phone.replace(/\D/g, "")
      if (!name || digits.length < 8 || digits.length > 15) return setError("Enter a name and a mobile number with 8 to 15 digits.")
      if (password !== value(data, "confirm")) return setError("The passwords don’t match.")
      if (accounts.some((item) => item.email === email || item.phone.replace(/\D/g, "") === digits)) return setError("An account already exists with this email or mobile number.")
      setAccounts((previous) => [...previous, { name, email, phone, password }])
      setNotice("Account created. You can sign in now.")
      navigate("login")
    } else if (page === "forgot-password") {
      setResetEmail(accounts.some((item) => item.email === email) ? email : "")
      setSent(true)
    } else if (page === "reset-password") {
      if (password !== value(data, "confirm")) return setError("The passwords don’t match.")
      if (!resetEmail) return setError("Request a new reset link first.")
      setAccounts((previous) => previous.map((item) => item.email === resetEmail ? { ...item, password } : item))
      setResetEmail("")
      setNotice("Password updated. You can sign in now.")
      navigate("login")
    }
  }
  const emailField = <Field id="email" label="Email address" icon="mail"><Input id="email" type="email" placeholder="you@example.com" /></Field>
  const errorState = error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-900">{error}</p>
  const back = <a href="#/login" onClick={() => { setError(""); setSent(false) }} className={`${linkStyle} mb-3 gap-2`}><span className="rotate-180"><AuthIcon name="back" /></span>Back to sign in</a>
  return <div className="auth-screen flex grow flex-col bg-white">
    <header className="mx-auto flex min-h-[74px] w-full max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-9 lg:min-h-[88px] lg:px-12">
      <a href="#" aria-label="Air Visitor home" className="inline-flex min-h-11 items-center gap-3 rounded-lg">
        <BrandMark />
        <span className="text-[22px] leading-none font-bold tracking-[-.055em]">Air Visitor<span className="text-winter" aria-hidden="true">.</span></span>
      </a>
      <span className="flex items-center gap-2 text-right text-sm font-bold text-muted"><span className="hidden sm:block"><Icon name="pin" size={16} /></span>Southern Province, Sri Lanka</span>
    </header>
    <main className="mx-auto grid w-full max-w-[1600px] flex-1 items-center gap-x-6 gap-y-8 px-5 pt-4 pb-8 sm:px-9 lg:grid-cols-[1.05fr_1fr] lg:px-12 lg:pt-0 lg:pb-6">
      <section aria-label="Air Visitor account" className="mx-auto w-full max-w-[438px] lg:py-7">
        {page === "login" && <>
          <Heading eyebrow="Your Air Visitor account" title="Welcome back.">Sign in to explore stays or host in Sri Lanka’s south.</Heading>
          {notice && <p role="status" className="mb-4 rounded-xl bg-icon p-3 text-sm text-muted">{notice}</p>}
          <form key={page} onSubmit={submit} className="space-y-4">
            <fieldset>
              <legend className="mb-2 text-sm font-bold">Start in</legend>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-line bg-icon p-1">
                {([{ label: "Traveler", value: "traveler", icon: "profile" }, { label: "Hoster", value: "hoster", icon: "home" }] as const).map((item) => <label key={item.value} className="relative">
                  <input type="radio" name="mode" checked={role === item.value} onChange={() => setRole(item.value)} className="peer sr-only" />
                  <span className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold peer-checked:bg-winter peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"><Icon name={item.icon} size={17} />{item.label}</span>
                </label>)}
              </div>
              <p className="mt-2 text-sm text-muted">One account. Switch modes anytime after signing in.</p>
            </fieldset>
            {emailField}
            <div><Password /><div className="flex justify-end"><a href="#/forgot-password" onClick={() => { setError(""); setSent(false); setNotice("") }} className={linkStyle}>Forgot password?</a></div></div>
            {errorState}
            <button type="submit" className={`${buttonStyle} relative -mt-2`}>Sign In <span className="absolute right-4"><Icon name="arrow" size={19} /></span></button>
          </form>
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">New to Air Visitor? <a href="#/sign-up" onClick={() => { setError(""); setNotice("") }} className={`${linkStyle} underline`}>Create account</a></p>
        </>}
        {page === "sign-up" && <>
          <Heading eyebrow="One account, every mode" title="Create account">Enter your details to get started.</Heading>
          <form key={page} onSubmit={submit} className="space-y-3.5">
            <Field id="name" label="Full name" icon="user"><Input id="name" placeholder="Sam Perera" /></Field>
            {emailField}
            <Field id="phone" label="Mobile number" icon="phone"><Input id="phone" type="tel" placeholder="+94 77 000 0102" /></Field>
            <Password minLength={8} placeholder="At least 8 characters" />
            <Password id="confirm" label="Confirm password" placeholder="Re-enter your password" minLength={8} />
            {errorState}
            <button type="submit" className={buttonStyle}>Create account <Icon name="arrow" size={18} /></button>
          </form>
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-sm text-muted">Already have an account? <a href="#/login" onClick={() => setError("")} className={`${linkStyle} underline`}>Sign in</a></p>
        </>}
        {page === "forgot-password" && <>
          {back}
          <Heading eyebrow="Account recovery" title="Forgot password?">Enter the email address you use for Air Visitor.</Heading>
          {!sent ? <form key={page} onSubmit={submit} className="space-y-4">{emailField}{errorState}<button type="submit" className={buttonStyle}>Request reset link <Icon name="arrow" size={18} /></button></form> : <div className="space-y-3 rounded-xl border border-line p-4">
            <p role="status" className="text-sm leading-relaxed">{resetEmail ? "A reset link is ready for this account." : "No matching account was found in this session."}</p>
            {resetEmail ? <a href="#/reset-password" onClick={() => setError("")} className={`${linkStyle} underline`}>Open reset link <Icon name="arrow" size={16} /></a> : <button type="button" onClick={() => setSent(false)} className={linkStyle}>Try another address</button>}
          </div>}
        </>}
        {page === "reset-password" && <>
          {back}
          <Heading eyebrow="Account recovery" title="Reset password">Choose a new password for your account.</Heading>
          {resetEmail ? <form key={page} onSubmit={submit} className="space-y-4">
            <Password label="New password" minLength={8} placeholder="At least 8 characters" />
            <Password id="confirm" label="Confirm password" minLength={8} placeholder="Re-enter your password" />
            {errorState}
            <button type="submit" className={buttonStyle}>Save new password <Icon name="arrow" size={18} /></button>
          </form> : <a href="#/forgot-password" className={`${linkStyle} underline`}>Request a new link</a>}
        </>}
      </section>
      <Coast />
    </main>
  </div>
}

