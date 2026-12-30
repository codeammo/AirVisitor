import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useDemo } from './demo-account'
import { NoPermission } from './host-management'
import { districts, experiences, money } from './traveler-data'
import { TextArea } from './traveler-shell'
import { useTraveler, type ManagedExperience } from './traveler-state'
import { ErrorState, Field, Icon, Input, selectStyle } from './ui'

const backPath = '/workspace/host-experiences'
const categories = ['Culture', 'Outdoors', 'Wildlife', 'Food & drink', 'Wellness', 'Others']
const categoryPaths: Record<string, string> = {
  Culture: 'M3 9 12 3l9 6H3Zm2 2v8m5-8v8m4-8v8m5-8v8M3 21h18',
  Outdoors: 'm2 19 7-12 5 8 3-5 5 9H2Zm4-7 3 2 3-2',
  Wildlife: 'M5 17c0-3 3-6 7-6s7 3 7 6c0 3-3 4-7 2-4 2-7 1-7-2ZM5 9c-3 0-3-5 0-5s4 5 0 5Zm7-1c-3 0-3-6 0-6s3 6 0 6Zm7 1c-3 0-3-5 0-5s3 5 0 5Z',
  'Food & drink': 'M5 3v7m3-7v7m3-7v7c0 3-6 3-6 0m3 2v9m10 0V3c-4 3-5 8-4 12h4',
  Wellness: 'M12 20c-5 0-9-3-10-8 5 0 8 3 10 8Zm0 0c5 0 9-3 10-8-5 0-8 3-10 8Zm0 0C7 14 8 8 12 3c4 5 5 11 0 17Z',
  Others: 'M5 12h.01M12 12h.01M19 12h.01',
}
type ExperienceForm = Omit<ManagedExperience, 'id' | 'host' | 'owner' | 'working'>

function ExperienceEditor({ item }: { item?: ManagedExperience }) {
  const { saveExperience } = useTraveler()
  const { currency } = useDemo()
  const navigate = useNavigate()
  const initial = item?.working ?? item
  const [input, setInput] = useState<ExperienceForm>(() => ({
    title: initial?.title ?? '', description: initial?.description ?? '',
    kind: initial?.kind ?? 'Culture', district: initial?.district ?? '',
    town: initial?.town ?? '', duration: initial?.duration ?? '', ticketing: initial?.ticketing ?? 'paid',
    usd: initial?.usd ?? 0, max: initial?.max ?? null, photo: initial?.photo ?? experiences[0].photo,
    status: 'Draft',
  }))
  const [step, setStep] = useState(0)
  const [error, setError] = useState('')
  const [reading, setReading] = useState(false)
  const steps = ['Category', 'Title and description', 'Location', 'Ticket type', ...(input.ticketing === 'paid' ? ['Ticket price'] : []), 'Duration and capacity', 'Cover photo', 'Review']
  const durationStep = input.ticketing === 'paid' ? 5 : 4
  const coverStep = durationStep + 1
  const reviewStep = coverStep + 1
  const heading = useRef<HTMLHeadingElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const moved = useRef(false)
  const change = (values: Partial<ExperienceForm>) => { setInput((current) => ({ ...current, ...values })); setError('') }
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
    if (moved.current) heading.current?.focus({ preventScroll: true })
  }, [step])
  function go(index: number) { moved.current = true; setError(''); setStep(index) }
  function save(publish: boolean) {
    const result = saveExperience(item?.id, { ...input, status: publish ? 'Published' : 'Draft' })
    if (result) { setError(result); return }
    navigate(backPath, { replace: true })
  }
  function upload(file?: File) {
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024) {
      setError('Choose a JPEG, PNG or WebP image under 3 MB.'); return
    }
    setReading(true)
    const reader = new FileReader()
    reader.onload = () => { change({ photo: { src: String(reader.result), alt: 'Experience cover photo' } }); setReading(false) }
    reader.onerror = () => { setError('The photo could not be read. Try another file.'); setReading(false) }
    reader.readAsDataURL(file)
  }
  const prompts: [string, string][] = [
    ['What experience are you hosting?', 'Choose the category that best fits your activity.'],
    ['Give your experience a title', 'Describe what guests will do and what makes the activity special.'],
    ['Where will guests meet?', 'Add the town or meeting area for this experience.'],
    ['How will guests book?', 'Choose whether guests can join for free or buy a ticket.'],
    ...(input.ticketing === 'paid' ? [['Set the ticket price', 'Choose what each guest pays to join.'] as [string, string]] : []),
    ['Set duration and capacity', 'Tell guests how long it takes and how many people can join.'],
    ['Choose a cover photo', 'Add a photo that gives guests a feel for the experience.'],
    ['Review your experience', 'Check the details before publishing or save your progress as a draft.'],
  ]
  return <main className="listing-flow flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-white text-ink">
    <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-9">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Exit experience editor" onClick={() => navigate(backPath, { replace: true })} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line hover:bg-icon"><Icon name="close" /></button>
        <h1 id="listing-page-title" className="text-base">{item ? 'Edit experience' : 'Create an experience'}</h1>
      </div>
      <button type="button" disabled={reading} onClick={() => save(false)} className="min-h-11 cursor-pointer rounded-full px-4 text-sm text-ink underline underline-offset-4 hover:bg-icon disabled:opacity-50">Save & exit</button>
    </header>
    <section className="listing-wizard flex min-h-0 flex-1 flex-col" aria-labelledby="experience-step-title">
      <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8 sm:px-9 sm:py-10">
        <div className={`mx-auto my-auto w-full space-y-6 ${step === 1 ? 'max-w-[1040px]' : 'max-w-[760px]'}`}>
          <div className={step === 1 ? 'experience-title-layout' : ''}>
            {step === 1 && <img src={`${import.meta.env.BASE_URL}experience-title-guide.jpg`} alt="A traveler overlooking a green hillside" className="experience-title-photo" />}
            <div className="min-w-0 space-y-6">
              <div className="space-y-2">
                <h2 id="experience-step-title" ref={heading} tabIndex={-1} className="wizard-flow-title">{prompts[step][0]}</h2>
                <p className="wizard-flow-description">{prompts[step][1]}</p>
              </div>
              {step === 0 && <>
                <fieldset><legend className="mb-3 text-sm">Category</legend><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {categories.map((kind) => <button key={kind} type="button" aria-pressed={input.kind === kind} onClick={() => change({ kind })}
                    className={`wizard-choice flex min-h-24 cursor-pointer flex-col items-start justify-center gap-2 rounded-xl border px-4 text-sm ${input.kind === kind ? '' : 'border-line hover:border-muted'}`}>
                    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-8"><path d={categoryPaths[kind]} /></svg>{kind}
                  </button>)}
                </div></fieldset>
              </>}
              {step === 1 && <>
                <Field id="experience-title" label="Experience title"><Input id="experience-title" maxLength={90} value={input.title} onChange={(event) => change({ title: event.target.value })} placeholder="e.g. Sunrise walk through the tea trails" /></Field>
                <Field id="experience-description" label="Description"><TextArea id="experience-description" rows={5} value={input.description} onChange={(event) => change({ description: event.target.value })} placeholder="What will guests see, learn or do?" /></Field>
              </>}
              {step === 2 && <div className="grid gap-4 sm:grid-cols-2">
                <Field id="experience-district" label="District"><select id="experience-district" className={`${selectStyle} w-full`} value={input.district} onChange={(event) => change({ district: event.target.value })}><option value="">Select a district</option>{districts.map((district) => <option key={district}>{district}</option>)}</select></Field>
                <Field id="experience-town" label="Town or meeting area"><Input id="experience-town" maxLength={70} value={input.town} onChange={(event) => change({ town: event.target.value })} placeholder="e.g. Galle Fort" /></Field>
              </div>}
              {step === 3 && <fieldset><legend className="mb-3 text-sm">Ticket type</legend><div className="grid gap-3 sm:grid-cols-2">
                {([{ value: 'free', title: 'Free', detail: 'Guests can reserve a spot at no cost.' }, { value: 'paid', title: 'Paid tickets', detail: 'Guests buy a ticket to join.' }] as const).map((option) => <button key={option.value} type="button" aria-pressed={input.ticketing === option.value} onClick={() => change({ ticketing: option.value, ...(option.value === 'free' ? { usd: 0 } : {}) })} className={`wizard-choice flex min-h-24 cursor-pointer flex-col items-start justify-center gap-1 rounded-xl border px-4 text-left ${input.ticketing === option.value ? '' : 'border-line hover:border-muted'}`}><span className="text-sm font-semibold">{option.title}</span><span className="text-xs leading-relaxed text-muted">{option.detail}</span></button>)}</div></fieldset>}
              {step === 4 && input.ticketing === 'paid' && <Field id="experience-price" label="Price per ticket (USD)"><Input id="experience-price" type="number" min=".01" max="100000" step=".01" value={input.usd || ''} onChange={(event) => change({ usd: Number(event.target.value) })} placeholder="e.g. 35" /></Field>}
              {step === durationStep && <div className="grid gap-4 sm:grid-cols-2">
                <Field id="experience-duration" label="Duration"><Input id="experience-duration" maxLength={40} value={input.duration} onChange={(event) => change({ duration: event.target.value })} placeholder="e.g. 2 hours" /></Field>
                <Field id="experience-max" label="Maximum participants (optional)"><Input id="experience-max" type="number" min="1" max="30" value={input.max ?? ''} placeholder="No limit" onChange={(event) => change({ max: event.target.value ? Number(event.target.value) : null })} /></Field>
              </div>}
              {step === coverStep && <>
                <img src={input.photo.src} alt={input.photo.alt} className="aspect-[2/1] w-full rounded-xl object-cover" />
                <Field id="experience-photo" label="Upload a photo"><Input id="experience-photo" type="file" accept="image/jpeg,image/png,image/webp" disabled={reading} className="py-2 text-sm file:mr-3 file:rounded-lg file:bg-icon file:px-3 file:py-1" onChange={(event) => { upload(event.target.files?.[0]); event.target.value = '' }} /></Field>
              </>}
              {step === reviewStep && <div className="space-y-4">
                <img src={input.photo.src} alt={input.photo.alt} className="aspect-[2/1] w-full rounded-xl object-cover" />
                <h3 className="text-xl">{input.title || 'Untitled experience'}</h3>
                <p className="text-sm text-muted">{[input.kind, input.town, input.district, input.duration].filter(Boolean).join(' · ')}</p>
                <p className="whitespace-pre-wrap text-sm">{input.description || 'No description yet.'}</p>
                <p className="text-sm">{input.ticketing === 'free' ? 'Free · Reserve a spot' : `${money(input.usd, currency, 2)} per ticket`} · {input.max === null ? 'No participant limit' : `Up to ${input.max} participants`}</p>
              </div>}
              {error && <ErrorState>{error}</ErrorState>}
            </div>
          </div>
        </div>
      </div>
      <footer className="shrink-0 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-9">
        <div className="mx-auto flex max-w-[1040px] items-center justify-between pt-3 text-xs text-muted">
          <span>Step {step + 1} of {steps.length}</span><span>{steps[step]}</span>
        </div>
        <nav aria-label="Experience progress" className="mx-auto flex max-w-[1040px] gap-1">
          {steps.map((label, index) => <button key={label} type="button" aria-label={`Go to ${label}`} title={label} aria-current={index === step ? 'step' : undefined} onClick={() => go(index)} className="flex h-7 flex-1 cursor-pointer items-center rounded-sm"><span className={`h-[3px] w-full rounded-full ${index <= step ? 'bg-accent' : 'bg-line'}`} /></button>)}
        </nav>
        <div className="mx-auto flex max-w-[1040px] items-center justify-between">
          {step > 0 ? <button type="button" onClick={() => go(step - 1)} className="min-h-12 cursor-pointer rounded-full px-4 text-sm text-ink underline underline-offset-4 hover:bg-icon">Back</button> : <span />}
          <button type="button" disabled={reading} onClick={() => step < steps.length - 1 ? go(step + 1) : save(true)} className="listing-flow-action min-h-12 cursor-pointer rounded-full bg-accent px-7 text-sm hover:brightness-95 disabled:opacity-50">{step < steps.length - 1 ? 'Next' : item?.status === 'Published' ? 'Save changes' : 'Publish experience'}</button>
        </div>
      </footer>
    </section>
  </main>
}

export default function ExperienceWizard() {
  const { id } = useParams()
  const { account, mode } = useDemo()
  const traveler = useTraveler()
  if (!account) return <Navigate to="/login" replace />
  if (account.verification !== 'Verified') return <Navigate to="/verify" replace />
  const item = id ? traveler.hostExperiences.find((entry) => entry.id === id) : undefined
  if (mode !== 'Host' || (id && !item)) return <NoPermission />
  return <ExperienceEditor key={id ?? 'new'} item={item} />
}
