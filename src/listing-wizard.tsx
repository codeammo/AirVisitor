import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { useDemo } from './demo-account'
import { allowedDistrict, emptyListing, listingIssues, mapAnchors, propertyTypes, samplePhotos, unitRows, type HostListing, type ListingInput } from './host-data'
import { NoPermission } from './host-management'
import { HostListings } from './host-workspace'
import SouthernMap, { fullMap } from './southern-map'
import { dateKey, dateLabel, districts, money, refundRule, type Room } from './traveler-data'
import { linkButton, StayPhoto } from './traveler-discover'
import { actions, detailText, panel, sectionTitle, TextArea, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, ErrorState, Field, Icon, Input, Note, selectStyle, StatusBadge } from './ui'

const steps = ['Property & location', 'Photos & description', 'Amenities & rules', 'Units & prices', 'Availability & refunds', 'Preview']
const sections = [
  ['Listing details', 'Location'],
  ['Photos', 'Description'],
  ['Amenities', 'House rules'],
  ['Full property', 'Rooms'],
  ['Availability', 'Refund policy'],
  ['Listing preview', 'Publish checklist'],
]
const amenities = ['Wi-Fi', 'Air conditioning', 'Kitchen', 'Pool', 'Free parking', 'Beach access', 'Garden terrace', 'Ocean view', 'Workspace', 'Breakfast']
const listingBack = { to: '/workspace/listings', label: 'Back to listings' }
const photoLimit = 6
const roomLimit = 8
const safeRead = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(String(reader.result))
  reader.onerror = reject
  reader.readAsDataURL(file)
})

function UnitInputs({ id, guests, usd, update }: { id: string; guests: number; usd: number; update: (value: { guests: number; usd: number }) => void }) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <Field id={`${id}-guests`} label="Guest limit"><Input type="number" id={`${id}-guests`} min={1} max={30} value={guests || ''} onChange={(event) => update({ guests: Number(event.target.value), usd })} /></Field>
    <Field id={`${id}-rate`} label="Base nightly price (USD)"><Input type="number" id={`${id}-rate`} min=".01" max="100000" step=".01" value={usd || ''} onChange={(event) => update({ guests, usd: Number(event.target.value) })} /></Field>
  </div>
}

function ListingDialog({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const close = () => navigate(listingBack.to, { replace: true })
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <>
    <HostListings />
    <dialog ref={ref} aria-labelledby="listing-dialog-title" onCancel={(event) => { event.preventDefault(); close() }}
      className="fixed inset-0 m-auto h-[95dvh] max-h-none w-[95vw] max-w-none overflow-hidden rounded-2xl border border-line bg-white p-4 text-ink shadow-xl backdrop:bg-ink/45 open:flex open:flex-col sm:p-6">
      <div className="mb-4 flex shrink-0 items-start justify-between gap-3 border-b border-line pb-4">
        <div><p className="text-sm text-muted">Host workspace · Listing editor</p><h1 id="listing-dialog-title" className="mt-1 text-2xl font-bold">Create a listing</h1>
          <p className="mt-1 text-sm text-muted">Set up your stay step by step. Save a draft or publish when ready.</p></div>
        <Button variant="quiet" aria-label="Close listing editor" onClick={close} className="shrink-0 !px-3"><Icon name="close" className="size-5" /></Button>
      </div>
      {children}
    </dialog>
  </>
}

function Wizard({ existing }: { existing?: HostListing }) {
  const traveler = useTraveler()
  const { mode, currency } = useDemo()
  const back = mode === 'Co-host' ? { to: '/workspace/properties', label: 'Back to shared properties' } : listingBack
  const navigate = useNavigate()
  const [input, setInput] = useState(() => existing?.working ?? existing?.input ?? emptyListing())
  const [step, setStep] = useState(0)
  const [substep, setSubstep] = useState(0)
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [reading, setReading] = useState(false)
  const [camera, setCamera] = useState(fullMap)
  const heading = useRef<HTMLHeadingElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const shouldFocus = useRef(false)
  const errors = listingIssues(input)
  const locationPins = mapAnchors.filter((pin) => pin.district === input.district)
  const currentPin = locationPins.find((pin) => input.x === pin.x && input.y === pin.y)
  const savedPin = allowedDistrict(input.district) && input.x && input.y && !currentPin ? { id: 'saved-pin', label: 'Current pin', x: input.x, y: input.y } : null
  const pins = [...locationPins, ...(savedPin ? [savedPin] : [])]
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
    if (shouldFocus.current) heading.current?.focus({ preventScroll: true })
  }, [step, substep])
  function change(partial: Partial<ListingInput>) { setInput((prev) => ({ ...prev, ...partial })); setError('') }
  function go(next: number, section = 0) { shouldFocus.current = true; setError(''); setStep(next); setSubstep(section) }
  function nextSection() { if (substep < sections[step].length - 1) go(step, substep + 1); else if (step < steps.length - 1) go(step + 1) }
  function previousSection() { if (substep > 0) go(step, substep - 1); else if (step > 0) go(step - 1, sections[step - 1].length - 1) }
  function save(publish: boolean) {
    const issue = traveler.saveListing(existing?.id, input, publish)
    if (issue) { setError(issue); return }
    navigate(back.to, { replace: !existing })
  }
  function pin(id: string) {
    const point = locationPins.find((entry) => entry.id === id)
    if (point) change({ x: point.x, y: point.y, town: input.town.trim() || point.label })
  }
  function editRoom(id: string, partial: Partial<Room>) {
    change({ rooms: input.rooms.map((room) => room.id === id ? { ...room, ...partial } : room) })
  }
  async function upload(files: FileList | null) {
    if (!files?.length) return
    setPhotoError('')
    const images = Array.from(files)
    if (images.length + input.photos.length > photoLimit) return setPhotoError(`You can add up to ${photoLimit} photos.`)
    if (images.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)) return setPhotoError('Choose JPEG, PNG, or WebP images under 3 MB each.')
    setReading(true)
    try {
      const added = await Promise.all(images.map(async (file) => ({ src: await safeRead(file), alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Listing photo' })))
      setInput((current) => ({ ...current, photos: [...current.photos, ...added].slice(0, photoLimit) }))
    } catch { setPhotoError('The photos couldn’t be read. Try again.') }
    finally { setReading(false) }
  }
  const content = <>
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <nav className="shrink-0 overflow-x-auto" aria-label="Listing wizard steps">
        <ol className="flex min-w-max gap-2 lg:grid lg:min-w-0 lg:grid-cols-6">{steps.map((item, index) => <li key={item}>
          <button type="button" aria-current={step === index ? 'step' : undefined} onClick={() => go(index)}
            className={`flex h-full min-h-11 w-full cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold sm:text-sm ${step === index ? 'border-accent bg-accent text-on-accent' : 'border-line hover:bg-icon'}`}>
            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-current text-xs">{index + 1}</span>{item}
          </button>
        </li>)}</ol>
      </nav>
      <section className={`${panel} flex min-h-0 flex-1 flex-col gap-4`} aria-labelledby="wizard-step-heading">
        <div className="flex shrink-0 flex-wrap items-start justify-between gap-2 border-b border-line pb-3"><div><p className={detailText}>Step {step + 1} of {steps.length}</p><h2 id="wizard-step-heading" tabIndex={-1} ref={heading} className="text-xl font-bold tracking-tight sm:text-2xl">{steps[step]}</h2></div><StatusBadge status={existing?.working ? 'Unpublished changes' : existing?.status ?? 'New listing'} /></div>
        <nav className="shrink-0" aria-label="Sections in this step"><div className="flex flex-wrap gap-2">{sections[step].map((item, index) =>
          <button key={item} type="button" aria-current={substep === index ? 'step' : undefined} onClick={() => go(step, index)}
            className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold sm:text-sm ${substep === index ? 'border-accent text-accent' : 'border-line text-muted hover:bg-icon'}`}>{item}</button>)}</div></nav>
        <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-4xl space-y-4 pb-2">
        {step === 0 && substep === 0 && <div className="space-y-4">
          <Field id="listing-name" label="Listing name"><Input id="listing-name" maxLength={90} value={input.name} onChange={(event) => change({ name: event.target.value })} placeholder="e.g. Polhena Courtyard Retreat" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="listing-type" label="Property type"><select className={`${selectStyle} w-full`} id="listing-type" value={input.propertyType} onChange={(event) => change({ propertyType: event.target.value })}>{propertyTypes.map((kind) => <option key={kind}>{kind}</option>)}</select></Field>
            <Field id="listing-mode" label="How guests book"><select className={`${selectStyle} w-full`} id="listing-mode" value={input.bookingMode ?? 'instant'} onChange={(event) => change({ bookingMode: event.target.value === 'request' ? 'request' : undefined })}><option value="instant">Instant Book</option><option value="request">Request to Book</option></select></Field>
          </div>
        </div>}
        {step === 0 && substep === 1 && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="listing-district" label="District"><select className={`${selectStyle} w-full`} id="listing-district" value={input.district} onChange={(event) => { change({ district: event.target.value, town: '', x: 0, y: 0 }); setCamera(fullMap) }}><option value="">Select a district</option>{districts.map((item) => <option key={item}>{item}</option>)}<option value="Outside Southern Province">Outside Galle, Matara, and Hambantota</option></select></Field>
            <Field id="listing-town" label="Town or neighborhood"><Input id="listing-town" maxLength={70} value={input.town} onChange={(event) => change({ town: event.target.value })} /></Field>
          </div>
          {input.district && !allowedDistrict(input.district) && <ErrorState>Air Visitor only publishes stays in Galle, Matara, and Hambantota. You can save this listing as a draft, but you can’t publish it outside those districts.</ErrorState>}
          {allowedDistrict(input.district) && <><Field id="listing-pin" label="Approximate map pin"><select id="listing-pin" value={currentPin?.id ?? (savedPin ? 'saved-pin' : '')} className={`${selectStyle} w-full`} onChange={(event) => { if (event.target.value) pin(event.target.value); else change({ x: 0, y: 0 }) }}><option value="">Choose a nearby landmark</option>{pins.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></Field><SouthernMap camera={camera} onCamera={setCamera} pins={pins.filter((item) => item.id === (currentPin?.id ?? savedPin?.id)).map((item) => ({ ...item, caption: `Approximate pin near ${item.label}` }))} className="min-h-[245px]" /></>}
        </div>}
        {step === 1 && substep === 0 && <div className="space-y-4">
          <Field id="listing-photos" label={`Upload photos (${input.photos.length}/${photoLimit})`}><Input id="listing-photos" type="file" multiple accept="image/jpeg,image/png,image/webp" className="py-2 text-sm file:mr-2 file:rounded-lg file:bg-icon file:px-2 file:py-1" disabled={reading || input.photos.length >= photoLimit} onChange={(event) => { void upload(event.target.files); event.target.value = '' }} /></Field>
          <p className={detailText}>Photos stay in this session. The first photo is the cover.</p>
          {reading && <p role="status" className={detailText}>Reading photos…</p>}{photoError && <ErrorState>{photoError}</ErrorState>}
          <div className={actions}>{samplePhotos.slice(0, 4).map((photo, index) => <Button key={photo.src} variant="secondary" disabled={reading || input.photos.length >= photoLimit || input.photos.some((entry) => entry.src === photo.src)} onClick={() => change({ photos: [...input.photos, photo] })}>Add sample {index + 1}</Button>)}</div>
          {input.photos.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{input.photos.map((photo, index) => <li key={`${photo.src.slice(0, 80)}-${index}`} className="min-w-0 overflow-hidden rounded-xl border border-line"><StayPhoto photo={photo} className="aspect-[1.3]" /><div className={actions}><Button variant="quiet" aria-label={`Remove photo ${index + 1}`} onClick={() => change({ photos: input.photos.filter((_, position) => position !== index) })}>Remove</Button>{index > 0 && <Button variant="quiet" aria-label={`Make photo ${index + 1} the cover`} onClick={() => change({ photos: [photo, ...input.photos.filter((_, position) => position !== index)] })}>Make cover</Button>}</div></li>)}</ul>}
        </div>}
        {step === 1 && substep === 1 && <div className="space-y-4">
          <Field id="listing-description" label="Description"><TextArea id="listing-description" value={input.description} onChange={(event) => change({ description: event.target.value })} placeholder="What makes this stay special?" /></Field>
        </div>}
        {step === 2 && substep === 0 && <div className="space-y-4">
          <fieldset><legend className="mb-2 text-sm font-bold">Amenities</legend><div className="grid gap-2 sm:grid-cols-2">{[...new Set([...amenities, ...input.amenities])].map((item) => <label key={item} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-line px-3 text-sm"><input type="checkbox" className="size-4 accent-accent" checked={input.amenities.includes(item)} onChange={() => change({ amenities: input.amenities.includes(item) ? input.amenities.filter((value) => value !== item) : [...input.amenities, item] })} />{item}</label>)}</div></fieldset>
        </div>}
        {step === 2 && substep === 1 && <div className="space-y-4">
          <Field id="listing-rules" label="House rules"><TextArea id="listing-rules" value={input.houseRules ?? ''} onChange={(event) => change({ houseRules: event.target.value })} placeholder="Include check-in and check-out times, quiet hours, and any restrictions." /></Field>
        </div>}
        {step === 3 && <div className="space-y-4">
          <Note>Offer the full property, individual rooms, or both. Linked options share availability: a room booking blocks the full property, and a full-property booking blocks all rooms.</Note>
          {substep === 0 && <div className="space-y-3 rounded-xl border border-line p-3"><label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" className="size-4 accent-accent" checked={Boolean(input.whole)} onChange={(event) => change({ whole: event.target.checked ? existing?.input.whole ?? { guests: 2, usd: 100 } : undefined })} />Offer the full property</label>
            {input.whole && <UnitInputs id="listing-whole" {...input.whole} update={(whole) => change({ whole })} />}
          </div>}
          {substep === 1 && <>{input.rooms.map((room, index) => <div key={room.id} className="space-y-3 rounded-xl border border-line p-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold">Room {index + 1}{input.whole ? ' · Linked to full property' : ''}</h3><Button variant="quiet" onClick={() => change({ rooms: input.rooms.filter((entry) => entry.id !== room.id) })}>Remove room {index + 1}</Button></div>
            <div className="grid gap-3 sm:grid-cols-2"><Field id={`${room.id}-name`} label="Room name"><Input id={`${room.id}-name`} maxLength={70} value={room.name} onChange={(event) => editRoom(room.id, { name: event.target.value })} /></Field><Field id={`${room.id}-type`} label="Room type"><select className={`${selectStyle} w-full`} id={`${room.id}-type`} value={room.type} onChange={(event) => editRoom(room.id, { type: event.target.value === 'Shared Room' ? 'Shared Room' : 'Private Room' })}><option>Private Room</option><option>Shared Room</option></select></Field></div>
            <UnitInputs id={room.id} guests={room.guests} usd={room.usd} update={(value) => editRoom(room.id, value)} />
          </div>)}
          <Button variant="secondary" disabled={input.rooms.length >= roomLimit} onClick={() => change({ rooms: [...input.rooms, { id: crypto.randomUUID(), name: '', type: 'Private Room', guests: 2, usd: 65 }] })}>Add a room</Button></>}
        </div>}
        {step === 4 && substep === 0 && <div className="space-y-4">
          <Field id="listing-available" label="First available night"><Input id="listing-available" type="date" min={existing?.input.availableFrom && existing.input.availableFrom < dateKey() ? existing.input.availableFrom : dateKey()} value={input.availableFrom ?? ''} onChange={(event) => change({ availableFrom: event.target.value || undefined })} /></Field>
          <p className={detailText}>Leave blank to allow bookings starting today. Use the calendar after saving to block individual dates or change their prices.</p>
        </div>}
        {step === 4 && substep === 1 && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><Field id="listing-refund" label="Full-refund cutoff"><select className={`${selectStyle} w-full`} id="listing-refund" value={input.refundDays ?? 2} onChange={(event) => change({ refundDays: Number(event.target.value) })}>{[1, 2, 3, 5, 7, 14, 30].map((days) => <option value={days} key={days}>{days} {days === 1 ? 'day' : 'days'} before check-in</option>)}</select></Field><Field id="listing-late-refund" label="Refund after the cutoff"><select className={`${selectStyle} w-full`} id="listing-late-refund" value={input.lateRefund ?? 0} onChange={(event) => change({ lateRefund: Number(event.target.value) })}><option value={0}>No refund</option><option value={25}>25% refund</option><option value={50}>50% refund</option></select></Field></div>
          <Note>{refundRule(input)}</Note>
        </div>}
        {step === 5 && substep === 0 && <div className="space-y-4">
          {input.photos[0] && <StayPhoto photo={input.photos[0]} className="max-h-64 rounded-xl object-cover" />}
          <div><h3 className={`${sectionTitle} wrap-break-word`}>{input.name || 'Untitled listing'}</h3><p className={detailText}>{[input.propertyType, input.town, input.district, input.bookingMode === 'request' ? 'Request to Book' : 'Instant Book'].filter(Boolean).join(' · ')}</p><p className={`mt-2 wrap-break-word whitespace-pre-wrap ${detailText}`}>{input.description || 'No description yet.'}</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-icon p-3"><h4 className="text-sm font-bold">Booking options</h4><ul className="mt-2 space-y-1 text-sm">{unitRows(input).map((unit) => <li key={unit.id}>{unit.name || 'Unnamed room'} · {unit.guests} guests · {money(unit.usd, currency, 2)}/night</li>)}</ul><p className={`mt-2 ${detailText}`}>{input.availableFrom ? `Available from ${dateLabel(input.availableFrom)}` : 'Available starting today'}</p></div><div className="space-y-2 rounded-xl bg-icon p-3"><h4 className="text-sm font-bold">Amenities and rules</h4><p className={detailText}>{input.amenities.join(', ') || 'No amenities selected'}</p><p className={`wrap-break-word whitespace-pre-wrap ${detailText}`}>{input.houseRules || 'No house rules yet.'}</p><p className={detailText}>{refundRule(input)}</p></div></div>
        </div>}
        {step === 5 && substep === 1 && <div className="space-y-4">
          {errors.length ? <div className="space-y-1 rounded-xl border border-line p-3"><p className="text-sm font-bold">Before you can publish:</p><ul>{errors.map((issue) => <li key={issue.text}><Button variant="quiet" className="!justify-start !px-1 text-left underline" onClick={() => go(issue.step)}>{issue.text}</Button></li>)}</ul></div> : <Note>Publish makes this listing available to travelers immediately. No admin approval is required.</Note>}
        </div>}
        {error && <ErrorState>{error}</ErrorState>}
        </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <div className={actions}>{(step > 0 || substep > 0) && <Button variant="quiet" onClick={previousSection}><Icon name="back" className="size-4" /> Back</Button>}<Button variant="secondary" disabled={reading} onClick={() => save(false)}>Save draft</Button></div>
          {step < steps.length - 1 || substep < sections[step].length - 1 ? <Button disabled={reading} onClick={nextSection}>Continue <Icon name="arrow" className="size-4" /></Button> : <Button disabled={reading || errors.length > 0} onClick={() => save(true)}>Publish listing <Icon name="check" className="size-4" /></Button>}
        </div>
      </section>
    </div>
  </>
  return existing ? <TravelerPage title="Edit listing" description="Update your listing and save a draft or publish when ready." eyebrow={`${mode} workspace · Listing editor`} back={back}>{content}</TravelerPage> : <ListingDialog>{content}</ListingDialog>
}

export default function ListingWizard() {
  const { id } = useParams()
  const { mode, account } = useDemo()
  const { managed, can } = useTraveler()
  if (!account) return <Navigate replace to="/login" />
  if (account.verification !== 'Verified') return <Navigate replace to="/verify" />
  if (id ? !can(id, 'Full Control') : mode !== 'Host') return <NoPermission />
  const existing = managed.find((item) => item.id === id)
  if (id && !existing) return <TravelerPage title="Listing not found" description="This listing isn’t available to edit from your Host account." eyebrow="Host workspace"><Link className={linkButton} to={listingBack.to}>Back to listings</Link></TravelerPage>
  return <Wizard key={id ?? 'new'} existing={existing} />
}
