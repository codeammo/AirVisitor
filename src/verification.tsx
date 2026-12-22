import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { PageHeading, textLink } from './auth-pages'
import { useDemo, type Outcome } from './demo-account'
import { Button, ErrorState, Field, Icon, Input, LoadingState, Note, selectStyle, StatusBadge } from './ui'

const steps = ['Document', 'Mobile OTP', 'Selfie', 'Status']
const demoCode = '246810'

export default function Verification() {
  const demo = useDemo()
  const [step, setStep] = useState(0)
  const [document, setDocument] = useState('NIC')
  const [sampleDocument, setSampleDocument] = useState(false)
  const [sampleSelfie, setSampleSelfie] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [error, setError] = useState('')
  const [outcome, setOutcome] = useState<Outcome>('Verified')
  const heading = useRef<HTMLHeadingElement>(null)
  const status = demo.account?.verification ?? 'Not started'
  const currentStep = status === 'Not started' ? step : 3
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [currentStep])
  if (!demo.account) return <Navigate replace to="/login" />
  const mobile = demo.account.phone.replace(/\D/g, '').slice(-4)

  function proceed(next: number) {
    setError('')
    setStep(next)
  }

  function hasFile(data: FormData, key: string) {
    const file = data.get(key)
    return file instanceof File && file.size > 0
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    if (currentStep === 0) {
      if (!sampleDocument && (!String(data.get('documentNumber') ?? '').trim() || !hasFile(data, 'documentFile'))) return setError('Enter a sample document number and attach a test file, or choose the sample document.')
      proceed(1)
    } else if (currentStep === 1) {
      if (String(data.get('otp') ?? '').trim() !== demoCode || !otpSent) return setError('That code doesn’t match. Use the six-digit demo code shown above.')
      proceed(2)
    } else if (currentStep === 2) {
      if (!sampleSelfie && !hasFile(data, 'selfieFile')) return setError('Choose the sample selfie or attach a test image.')
      setError('')
      demo.review(outcome, document)
    }
  }

  function restart() {
    setDocument('NIC')
    setSampleDocument(false)
    setSampleSelfie(false)
    setOtpSent(false)
    setOutcome('Verified')
    proceed(0)
    demo.resubmit()
  }

  return <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-7 sm:px-9 sm:py-9">
    <PageHeading eyebrow="Required for every account" title="Verify your identity">Complete this one-time check to use Air Visitor in any mode.</PageHeading>
    <ol aria-label="Verification progress" className="mb-6 grid grid-cols-4 gap-1 rounded-xl border border-line bg-icon p-1.5">
      {steps.map((label, index) => <li key={label} aria-current={index === currentStep ? 'step' : undefined} className={`flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-1 py-2 text-center text-xs font-bold sm:flex-row sm:gap-2 sm:text-sm ${index === currentStep ? 'bg-accent text-on-accent' : 'text-ink'}`}>
        <span>{index < currentStep ? <><Icon name="check" className="size-4" /><span className="sr-only">Complete: </span></> : index + 1}</span>{label}
      </li>)}
    </ol>
    <section className="rounded-xl border border-line bg-white p-5 shadow-sm sm:p-7" aria-labelledby="step-title">
      <h2 ref={heading} id="step-title" tabIndex={-1} className="mb-2 text-xl font-bold tracking-tight">{['Identity document', 'Verify your mobile number', 'Add a selfie', 'Verification status'][currentStep]}</h2>
      {currentStep < 3 ? <form key={currentStep} className="space-y-4" onSubmit={submit}>
        {currentStep === 0 && <>
          <p className="text-sm leading-relaxed text-muted">Use a sample Sri Lankan National Identity Card (NIC) or passport. Do not upload a real ID.</p>
          <Field id="document-kind" label="Document type"><select id="document-kind" className={`${selectStyle} w-full`} value={document} onChange={(event) => setDocument(event.target.value)}><option>NIC</option><option>Passport</option></select></Field>
          {sampleDocument ? <Note>Sample {document} selected. No file is needed.</Note> : <>
            <Field id="document-number" label={`${document} number`}><Input id="document-number" name="documentNumber" placeholder="Enter a sample number" autoComplete="off" /></Field>
            <Field id="document-file" label="Upload a test document"><Input id="document-file" name="documentFile" type="file" accept="image/*,.pdf" className="py-2 text-sm file:mr-2 file:rounded-md file:bg-icon file:px-2 file:py-1.5 file:font-bold" /></Field>
          </>}
          <Button variant="secondary" onClick={() => { setSampleDocument(!sampleDocument); setError('') }}><Icon name="upload" className="size-4" />{sampleDocument ? 'Use a different test document' : 'Use sample document'}</Button>
        </>}
        {currentStep === 1 && <>
          <p className="text-sm leading-relaxed text-muted">Verify the mobile number ending in <strong>{mobile}</strong>. This demo does not send SMS.</p>
          {!otpSent ? <Button variant="secondary" onClick={() => setOtpSent(true)}>Generate demo code</Button> : <>
            <div role="status"><Note>Your demo code is <strong className="text-ink">{demoCode}</strong>.</Note></div>
            <Field id="otp" label="Six-digit code"><Input id="otp" name="otp" inputMode="numeric" autoComplete="off" maxLength={6} pattern="[0-9]{6}" required placeholder="Enter code" /></Field>
          </>}
        </>}
        {currentStep === 2 && <>
          <p className="text-sm leading-relaxed text-muted">Use the sample selfie or a test image. On supported devices, the file picker offers camera capture. Don’t use a real face photo.</p>
          {sampleSelfie ? <Note>Sample selfie selected. No camera or file is needed.</Note> : <Field id="selfie-file" label="Capture or upload a test image"><Input id="selfie-file" name="selfieFile" type="file" accept="image/*" capture="user" className="py-2 text-sm file:mr-2 file:rounded-md file:bg-icon file:px-2 file:py-1.5 file:font-bold" /></Field>}
          <Button variant="secondary" onClick={() => { setSampleSelfie(!sampleSelfie); setError('') }}><Icon name="camera" className="size-4" />{sampleSelfie ? 'Use a different test image' : 'Use sample selfie'}</Button>
          <Field id="review-outcome" label="Demo review outcome"><select id="review-outcome" value={outcome} onChange={(event) => setOutcome(event.target.value as Outcome)} className={`${selectStyle} w-full`}>{(['Verified', 'Under manual review', 'Rejected'] as const).map((item) => <option key={item}>{item}</option>)}</select></Field>
        </>}
        {error && <ErrorState>{error}</ErrorState>}
        <div className="flex flex-wrap justify-between gap-2 border-t border-line pt-4">
          {currentStep > 0 && <Button variant="quiet" onClick={() => proceed(currentStep - 1)}><Icon name="back" className="size-4" /> Back</Button>}
          <Button disabled={currentStep === 1 && !otpSent} className="ml-auto" type="submit">{currentStep === 2 ? 'Submit for review' : 'Continue'} <Icon name="arrow" className="size-4" /></Button>
        </div>
      </form> : <div className="mt-4 space-y-4">
        <div aria-live="polite"><StatusBadge status={status} /></div>
        {status === 'Checking' && <LoadingState>Checking your sample submission…</LoadingState>}
        {status === 'Verified' && <><p className="text-sm leading-relaxed text-muted">Your demo identity check is complete. You can now use Air Visitor.</p><Link className={`${textLink} gap-2 bg-accent px-4 !text-on-accent`} to="/workspace">Continue to Air Visitor <Icon name="arrow" className="size-4" /></Link></>}
        {status === 'Under manual review' && <p className="text-sm leading-relaxed text-muted">This sample submission is awaiting manual review. Workspace access stays locked. To test the rest of the flow, <button className="inline-flex min-h-11 cursor-pointer items-center rounded-md font-bold text-ink underline" onClick={restart} type="button">try another demo submission</button>.</p>}
        {status === 'Rejected' && <><ErrorState>{demo.account.reviewCase?.reason || 'The sample submission couldn’t be verified. Resubmit with a different test document and image.'}</ErrorState><Button onClick={restart}>Resubmit verification</Button></>}
      </div>}
    </section>
    <div className="mt-5"><Note secure><strong className="text-ink">Identity privacy.</strong> In a live service, identity data would be encrypted and access restricted to authorized reviewers. This demo does not upload or retain ID numbers, documents, or selfies.</Note></div>
  </main>
}
