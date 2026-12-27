import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { PageHeading, textLink } from './auth-pages'
import { useDemo } from './demo-account'
import { Button, Field, Icon, Input, LoadingState, selectStyle, StatusBadge } from './ui'

const steps = ['Document', 'Mobile OTP', 'Selfie', 'Status']
export default function Verification() {
  const demo = useDemo()
  const [step, setStep] = useState(0)
  const [document, setDocument] = useState('NIC')
  const [otpSent, setOtpSent] = useState(false)
  const [resendAt, setResendAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const [error, setError] = useState('')
  const heading = useRef<HTMLHeadingElement>(null)
  const status = demo.account?.verification ?? 'Not started'
  const previousStatus = useRef(status)
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000))
  const currentStep = status === 'Not started' ? step : 3
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [currentStep])
  useEffect(() => {
    if (previousStatus.current !== 'Verified' && status === 'Verified') demo.setToast('Your identity has been verified.')
    previousStatus.current = status
  }, [status, demo.setToast])
  useEffect(() => {
    if (!resendAt || now >= resendAt) return
    const timer = window.setTimeout(() => setNow(Date.now()), 1000)
    return () => window.clearTimeout(timer)
  }, [now, resendAt])
  if (!demo.account) return <Navigate replace to="/login" />
  const mobile = demo.account.phone.replace(/\D/g, '').slice(-4)

  function proceed(next: number) {
    setError('')
    setStep(next)
  }

  function fileError(data: FormData, key: string, selfie = false) {
    const file = data.get(key)
    if (!(file instanceof File) || !file.size) return selfie ? 'Choose a selfie to continue.' : 'Choose a document to continue.'
    const allowed = file.type.startsWith('image/') || (!selfie && file.type === 'application/pdf')
    if (!allowed) return selfie ? 'Choose an image file for your selfie.' : 'Choose an image or PDF document.'
    if (file.size > (selfie ? 5 : 10) * 1024 * 1024) return `Choose a file smaller than ${selfie ? '5' : '10'} MB.`
    return ''
  }

  function sendCode() {
    const time = Date.now()
    setNow(time)
    setResendAt(time + 30000)
    setOtpSent(true)
    setError('')
    demo.setToast(otpSent ? 'Verification code sent again.' : 'Verification code sent.')
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (currentStep === 0) {
      if (!String(data.get('documentNumber') ?? '').trim()) return setError('Enter your document number to continue.')
      const problem = fileError(data, 'documentFile')
      if (problem) return setError(problem)
      proceed(1)
    } else if (currentStep === 1) {
      if (!/^\d{6}$/.test(String(data.get('otp') ?? '').trim()) || !otpSent) return setError('Enter the six-digit code sent to your phone.')
      proceed(2)
    } else if (currentStep === 2) {
      const problem = fileError(data, 'selfieFile', true)
      if (problem) return setError(problem)
      setError('')
      demo.review('Under manual review', document)
    }
  }

  function restart() {
    setDocument('NIC')
    setOtpSent(false)
    setResendAt(0)
    proceed(0)
    demo.resubmit()
  }

  return <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-7 sm:px-9 sm:py-9">
    <PageHeading eyebrow="Required for every account" title="Verify your identity">Complete this one-time check to use Air Visitor in any mode.</PageHeading>
    <ol aria-label="Verification progress" className="login-mode-selector mb-6 grid grid-cols-4 gap-1 rounded-xl border border-line p-1.5">
      {steps.map((label, index) => <li key={label} aria-current={index === currentStep ? 'step' : undefined} className={`verification-step-option flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-bold sm:flex-row sm:gap-2 sm:text-sm ${index === currentStep ? 'verification-step-active' : 'bg-white'}`}>
        <span>{index < currentStep ? <><Icon name="check" className="size-4" /><span className="sr-only">Complete: </span></> : index + 1}</span>{label}
      </li>)}
    </ol>
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm sm:p-7" aria-labelledby="step-title">
      <h2 ref={heading} id="step-title" tabIndex={-1} className="mb-2 text-xl font-bold tracking-tight">{['Identity document', 'Verify your mobile number', 'Add a selfie', 'Verification status'][currentStep]}</h2>
      {currentStep < 3 ? <form key={currentStep} className="space-y-4" onSubmit={submit} noValidate>
        {currentStep === 0 && <>
          <p className="text-sm leading-relaxed text-muted">Upload a clear image of your Sri Lankan National Identity Card (NIC) or passport.</p>
          <Field id="document-kind" label="Document type"><select id="document-kind" className={`${selectStyle} w-full`} value={document} onChange={(event) => setDocument(event.target.value)}><option>NIC</option><option>Passport</option></select></Field>
          <Field id="document-number" label={`${document} number`}><Input id="document-number" name="documentNumber" placeholder={`Enter your ${document} number`} autoComplete="off" required /></Field>
          <Field id="document-file" label="Upload your document"><Input id="document-file" name="documentFile" type="file" accept="image/*,.pdf" className="py-2 text-sm file:mr-2 file:rounded-md file:bg-icon file:px-2 file:py-1.5 file:font-bold" /></Field>
          <p className="text-xs text-muted">Image or PDF, up to 10 MB.</p>
        </>}
        {currentStep === 1 && <>
          <p className="text-sm leading-relaxed text-muted">We’ll send a verification code to the mobile number ending in <strong>{mobile}</strong>.</p>
          {!otpSent ? <Button variant="secondary" onClick={sendCode}>Send verification code</Button> : <>
            <Field id="otp" label="Six-digit code"><Input id="otp" name="otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required placeholder="Enter code" /></Field>
            <Button variant="quiet" className="!px-0" disabled={remaining > 0} onClick={sendCode}>{remaining > 0 ? `Resend code in ${remaining}s` : 'Resend code'}</Button>
          </>}
        </>}
        {currentStep === 2 && <>
          <p className="text-sm leading-relaxed text-muted">Take or upload a clear selfie so we can confirm your identity.</p>
          <Field id="selfie-file" label="Capture or upload a selfie"><Input id="selfie-file" name="selfieFile" type="file" accept="image/*" capture="user" className="py-2 text-sm file:mr-2 file:rounded-md file:bg-icon file:px-2 file:py-1.5 file:font-bold" /></Field>
          <p className="text-xs text-muted">Use a clear image up to 5 MB.</p>
        </>}
        {error && <p role="alert" className="flex items-start gap-2 text-sm leading-relaxed text-red-700"><Icon name="info" className="mt-0.5 size-4 shrink-0" />{error}</p>}
        <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
          {currentStep > 0 && <Button variant="quiet" onClick={() => proceed(currentStep - 1)}><Icon name="back" className="size-4" /> Back</Button>}
          <Button disabled={currentStep === 1 && !otpSent} className="ml-auto" type="submit">{currentStep === 2 ? 'Submit for review' : 'Continue'} <Icon name="arrow" className="size-4" /></Button>
        </div>
      </form> : <div className="mt-4 space-y-4">
        <div aria-live="polite"><StatusBadge status={status} /></div>
        {status === 'Checking' && <LoadingState>Reviewing your documents…</LoadingState>}
        {status === 'Verified' && <><p className="text-sm leading-relaxed text-muted">Your identity has been verified. You can now use Air Visitor.</p><Link className={`${textLink} gap-2 bg-accent px-4 !text-on-accent`} to="/workspace">Continue to Air Visitor <Icon name="arrow" className="size-4" /></Link></>}
        {status === 'Under manual review' && <p className="text-sm leading-relaxed text-muted">Your submission is being reviewed. We’ll update you when the review is complete.</p>}
        {status === 'Rejected' && <><p className="text-sm leading-relaxed text-red-700">{demo.account.reviewCase?.reason || 'We couldn’t verify your submission. Please submit a different document or image.'}</p><Button onClick={restart}>Resubmit verification</Button></>}
      </div>}
    </section>
  </main>
}
