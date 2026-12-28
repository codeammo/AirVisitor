import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useBlocker, useNavigate, useParams, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { emptyListing, listingIssues, mapAnchors, propertyTypes, unitRows, type HostListing, type ListingInput } from './host-data'
import ListingPropertyIcon from './listing-property-icon'
import { NoPermission } from './host-management'
import { PhotoSpaceEditor } from './photo-space-editor'
import { PhotoTile } from './photo-tile'
import SouthernMap, { fullMap } from './southern-map'
import { dateKey, dateLabel, districts, money, refundRule, type Room, type PhotoCategory, type PhotoSpace } from './traveler-data'
import { linkButton, StayPhoto } from './traveler-discover'
import { actions, detailText, sectionTitle, TextArea, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { listingPhotoLimit, listingRoomLimit } from './listing-validation'
import { Button, ErrorState, Field, Icon, Input, Modal, Note, selectStyle } from './ui'

const steps = ['Property details', 'Photos', 'Rooms and spaces', 'Amenities & rules', 'Units & prices', 'Availability & refunds', 'Preview']
const sections = [
  ['Property type', 'Listing details', 'Location'],
  ['Photos'],
  ['Rooms and spaces'],
  ['Amenities', 'House rules'],
  ['Full property', 'Rooms'],
  ['Availability', 'Refund policy'],
  ['Listing preview', 'Publish checklist'],
]
const prompts = [
  [
    ['What kind of place are you hosting?', 'Choose the property type that best describes your place.'],
    ['Tell us about your place', 'Give your listing a name and introduce it to guests.'],
    ['Where is your property?', 'Choose a district and click the map to mark the approximate location.'],
  ],
  [['Show guests your property', 'Add photos of the rooms, exterior, and details that make your stay unique.']],
  [['Add rooms and spaces', 'Optionally group photos by room or space to give guests a closer look.']],
  [
    ['What amenities are available?', 'Select everything guests can use during their stay.'],
    ['Set your house rules', 'Share the essentials guests should know before booking.'],
  ],
  [
    ['How can guests book your place?', 'Choose how guests book and set your full-property price.'],
    ['Add individual rooms', 'Offer rooms separately or alongside the full property.'],
  ],
  [
    ['When can guests stay?', 'Set the first available night for your listing.'],
    ['Choose a refund policy', 'Set the refund window for guests who cancel.'],
  ],
  [
    ['Review your listing', 'Take a look at how your property details come together.'],
    ['Ready to publish?', 'Review your details before publishing or save your listing as a draft.'],
  ],
]
const amenities = ['Wi-Fi', 'Air conditioning', 'Kitchen', 'Pool', 'Free parking', 'Beach access', 'Garden terrace', 'Ocean view', 'Workspace', 'Breakfast']
const listingBack = { to: '/workspace/listings', label: 'Back to listings' }
const photoLimit = listingPhotoLimit
const roomLimit = listingRoomLimit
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

function ListingPage({ children, onSave, reading, editing, backTo }: { children: ReactNode; onSave: () => void; reading: boolean; editing: boolean; backTo: string }) {
  const navigate = useNavigate()
  const close = () => navigate(backTo, { replace: true })
  return <main className="listing-flow flex h-dvh min-h-0 w-full flex-col overflow-hidden bg-white text-ink">
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-9">
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Close listing editor" onClick={close} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line text-ink hover:bg-icon"><Icon name="close" className="size-5" /></button>
          <h1 id="listing-page-title" className="text-base font-semibold text-ink">{editing ? 'Edit listing' : 'Create a listing'}</h1>
        </div>
        <button type="button" disabled={reading} onClick={onSave} className="min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold text-ink underline underline-offset-4 hover:bg-icon disabled:opacity-50">Save & exit</button>
      </header>
      {children}
  </main>
}

function Wizard({ existing }: { existing?: HostListing }) {
  const traveler = useTraveler()
  const { mode, currency } = useDemo()
  const back = mode === 'Co-host' ? { to: '/workspace/properties', label: 'Back to shared properties' } : listingBack
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [input, setInput] = useState(() => existing?.working ?? existing?.input ?? emptyListing())
  const initial = useRef(JSON.stringify(input))
  const leaving = useRef(false)
  const dirty = JSON.stringify(input) !== initial.current
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname)
  const [attempted, setAttempted] = useState(false)
  const issues = listingIssues(input)
  const [step, setStep] = useState(() => existing && searchParams.get('section') === 'spaces' ? 2 : existing && searchParams.get('section') === 'photos' ? 1 : 0)
  const [substep, setSubstep] = useState(0)
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [amenityDraft, setAmenityDraft] = useState('')
  const [dragging, setDragging] = useState(false)
  const [reading, setReading] = useState(false)
  const [camera, setCamera] = useState(fullMap)
  const heading = useRef<HTMLHeadingElement>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const shouldFocus = useRef(false)
  const locationPins = mapAnchors.filter((pin) => pin.district === input.district)
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => { if (!leaving.current) { event.preventDefault(); event.returnValue = '' } }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0
    if (shouldFocus.current) heading.current?.focus({ preventScroll: true })
  }, [step, substep])
  function change(partial: Partial<ListingInput>) { setInput((prev) => ({ ...prev, ...partial })); setError('') }
  function go(next: number, section = 0) { shouldFocus.current = true; setError(''); setStep(next); setSubstep(section) }
  function nextSection() { if (substep < sections[step].length - 1) go(step, substep + 1); else if (step < steps.length - 1) go(step + 1) }
  function previousSection() { if (substep > 0) go(step, substep - 1); else if (step > 0) go(step - 1, sections[step - 1].length - 1) }
  function save(publish: boolean) {
    if (publish) {
      setAttempted(true)
      if (issues.length) { go(6, 1); return }
    }
    const issue = traveler.saveListing(existing?.id, input, publish)
    if (issue) { setError(issue); return }
    leaving.current = true
    navigate(back.to, { replace: !existing })
  }
  function pickLocation(point: { x: number; y: number }) {
    const candidates = locationPins.length ? locationPins : mapAnchors
    const nearest = [...candidates].sort((a, b) => Math.hypot(a.x - point.x, a.y - point.y) - Math.hypot(b.x - point.x, b.y - point.y))[0]
    change({ ...point, district: input.district || nearest.district, town: input.town.trim() || nearest.label })
  }
  function addAmenity() {
    const name = amenityDraft.trim()
    if (name && ![...amenities, ...input.amenities].some((item) => item.toLowerCase() === name.toLowerCase())) change({ amenities: [...input.amenities, name] })
    setAmenityDraft('')
  }
  function editRoom(id: string, partial: Partial<Room>) {
    change({ rooms: input.rooms.map((room) => room.id === id ? { ...room, ...partial } : room) })
  }
  function addSpace(category: PhotoCategory) {
    const spaces = input.photoSpaces ?? []
    let number = 1
    while (spaces.some((space) => space.name === `${category} ${number}`)) number++
    change({ photoSpaces: [...spaces, { id: crypto.randomUUID(), category, name: `${category} ${number}`, photos: [] }] })
  }
  function editSpace(id: string, partial: Partial<PhotoSpace>) {
    setInput((current) => ({ ...current, photoSpaces: (current.photoSpaces ?? []).map((space) => space.id === id ? { ...space, ...partial } : space) }))
    setError('')
  }
  async function uploadSpace(id: string, files: File[]): Promise<string> {
    const space = input.photoSpaces?.find((item) => item.id === id)
    if (!space) return 'Space not found.'
    if (space.photos.length + files.length > photoLimit) return `You can add up to ${photoLimit} photos per space.`
    if (files.some((file) => !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)) return 'Choose JPEG, PNG, or WebP images under 3 MB each.'
    setReading(true)
    try {
      const added = await Promise.all(files.map(async (file) => ({ src: await safeRead(file), alt: file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ') || 'Space photo' })))
      setInput((current) => ({ ...current, photoSpaces: (current.photoSpaces ?? []).map((item) => item.id === id ? { ...item, photos: [...item.photos, ...added].slice(0, photoLimit) } : item) }))
      setError('')
      return ''
    } catch { return 'The photos couldn’t be read. Try again.' }
    finally { setReading(false) }
  }
  async function upload(files: FileList | File[] | null) {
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
    <div className="listing-wizard flex min-h-0 flex-1 flex-col">
      <section className="flex min-h-0 min-w-0 flex-1 flex-col" aria-labelledby="wizard-step-heading">
        <div ref={scroller} className="flex min-h-0 flex-1 flex-col overflow-y-auto px-5 py-8 sm:px-9 sm:py-10">
        <div className={`mx-auto my-auto w-full space-y-7 pb-2 ${step === 0 && substep === 1 ? 'max-w-[1040px]' : 'max-w-[760px]'}`}>
        {!(step === 0 && substep === 1) && <div className="space-y-2">
          <h2 id="wizard-step-heading" tabIndex={-1} ref={heading} className="wizard-flow-title">{prompts[step][substep][0]}</h2>
          <p className="wizard-flow-description">{prompts[step][substep][1]}</p>
        </div>}
        {step === 0 && substep === 0 && <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3" role="group" aria-label="Property type">
            {propertyTypes.map((kind) => <button key={kind} type="button" aria-pressed={input.propertyType === kind} onClick={() => change({ propertyType: kind })}
                  className={`wizard-choice flex min-h-[112px] cursor-pointer flex-col items-start justify-center gap-2 rounded-xl border px-5 py-3 text-left text-base ${input.propertyType === kind ? 'text-ink' : 'border-line bg-white text-ink hover:border-muted'}`}>
              <ListingPropertyIcon type={kind} />{kind}
            </button>)}
          </div>
        </div>}
        {step === 0 && substep === 1 && <div className="grid items-start gap-5 md:grid-cols-[.85fr_1fr]">
          <img src={`${import.meta.env.BASE_URL}listing-property.jpg`} alt="Sunlit property exterior" className="h-52 w-full rounded-xl object-cover object-[70%_center] md:h-full md:min-h-[300px]" />
          <div className="space-y-4">
            <div className="space-y-2"><h2 id="wizard-step-heading" tabIndex={-1} ref={heading} className="wizard-flow-title">{prompts[step][substep][0]}</h2><p className="wizard-flow-description">{prompts[step][substep][1]}</p></div>
            <Field id="listing-name" label="Property listing name"><Input id="listing-name" maxLength={90} value={input.name} onChange={(event) => change({ name: event.target.value })} placeholder="e.g. Polhena Courtyard Retreat" /></Field>
            <Field id="listing-description" label="Description"><TextArea id="listing-description" value={input.description} onChange={(event) => change({ description: event.target.value })} placeholder="What makes your place special?" /></Field>
          </div>
        </div>}
        {step === 0 && substep === 2 && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field id="listing-district" label="District"><select className={`${selectStyle} w-full`} id="listing-district" value={input.district} onChange={(event) => { change({ district: event.target.value, town: '', x: 0, y: 0 }); setCamera(fullMap) }}><option value="">Select a district</option>{districts.map((item) => <option key={item}>{item}</option>)}</select></Field>
            <Field id="listing-town" label="Town or neighborhood"><Input id="listing-town" maxLength={70} value={input.town} onChange={(event) => change({ town: event.target.value })} placeholder="e.g. Mirissa" /></Field>
          </div>
          <SouthernMap camera={camera} onCamera={setCamera} onPick={pickLocation} pins={input.x || input.y ? [{ id: 'listing-pin', x: input.x, y: input.y, label: 'Selected location', caption: 'Selected listing location' }] : []} className="min-h-[260px] sm:min-h-[320px]" />
          <p className="wizard-hint">{input.x || input.y ? 'Location marked. Click again to move the pin.' : 'Place a pin within the selected district in Southern Province. Drag to pan.'}</p>
        </div>}
        {step === 1 && substep === 0 && <div className="space-y-4">
          <label htmlFor="listing-photos" onDragOver={(event) => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={(event) => { event.preventDefault(); setDragging(false); if (!reading && input.photos.length < photoLimit) void upload(event.dataTransfer.files) }}
            className={`relative flex min-h-44 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center focus-within:outline-2 focus-within:outline-accent ${dragging ? 'border-accent bg-accent/5' : 'border-line bg-[#f8fafc]'}`}>
            <Icon name="camera" className="size-7 text-accent" /><span className="text-sm text-ink">Drop property photos here or <span className="text-accent underline">browse files</span></span>
            <span className="text-xs text-muted">JPEG, PNG or WebP · Up to {photoLimit} photos · 3 MB each</span>
            <input id="listing-photos" type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={reading || input.photos.length >= photoLimit} onChange={(event) => { void upload(event.target.files); event.target.value = '' }} />
          </label>
          <p className="wizard-hint">{input.photos.length}/{photoLimit} photos · The first photo is the cover.</p>
          {reading && <p role="status" className={detailText}>Reading photos…</p>}{photoError && <ErrorState>{photoError}</ErrorState>}
          {input.photos.length > 0 && <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">{input.photos.map((photo, index) => <PhotoTile key={`${photo.src.slice(0, 80)}-${index}`} photo={photo} index={index} disabled={reading} onRemove={() => change({ photos: input.photos.filter((_, position) => position !== index) })} onCover={() => change({ photos: [photo, ...input.photos.filter((_, position) => position !== index)] })} />)}</ul>}
        </div>}
        {step === 2 && <PhotoSpaceEditor spaces={input.photoSpaces ?? []} reading={reading} onAdd={addSpace} onChange={editSpace} onRemove={(id) => change({ photoSpaces: (input.photoSpaces ?? []).filter((space) => space.id !== id) })} onUpload={uploadSpace} />}
        {step === 3 && substep === 0 && <div className="space-y-4">
          <fieldset><legend className="sr-only">Amenities</legend><div className="grid gap-2 sm:grid-cols-2">{[...new Set([...amenities, ...input.amenities])].map((item) => <label key={item} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-line px-3 text-sm"><input type="checkbox" className="size-4 accent-accent" checked={input.amenities.includes(item)} onChange={() => change({ amenities: input.amenities.includes(item) ? input.amenities.filter((value) => value !== item) : [...input.amenities, item] })} />{item}</label>)}</div></fieldset>
          <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); addAmenity() }}>
            <div className="min-w-48 flex-1"><Field id="custom-amenity" label="Add an amenity"><Input id="custom-amenity" value={amenityDraft} maxLength={50} onChange={(event) => setAmenityDraft(event.target.value)} placeholder="e.g. Outdoor shower" /></Field></div>
            <Button type="submit" variant="secondary">Add amenity</Button>
          </form>
        </div>}
        {step === 3 && substep === 1 && <div className="space-y-4">
          <Field id="listing-rules" label="House rules"><TextArea id="listing-rules" value={input.houseRules ?? ''} onChange={(event) => change({ houseRules: event.target.value })} placeholder="Include check-in and check-out times, quiet hours, and any restrictions." /></Field>
        </div>}
        {step === 4 && <div className="space-y-4">
          {substep === 0 && <Field id="listing-mode" label="How guests book"><select className={`${selectStyle} w-full`} id="listing-mode" value={input.bookingMode ?? 'instant'} onChange={(event) => change({ bookingMode: event.target.value === 'request' ? 'request' : undefined })}><option value="instant">Instant Book</option><option value="request">Request to Book</option></select></Field>}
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
        {step === 5 && substep === 0 && <div className="space-y-4">
          <Field id="listing-available" label="First available night"><Input id="listing-available" type="date" min={existing?.input.availableFrom && existing.input.availableFrom < dateKey() ? existing.input.availableFrom : dateKey()} value={input.availableFrom ?? ''} onChange={(event) => change({ availableFrom: event.target.value || undefined })} /></Field>
          <p className={detailText}>Leave blank to allow bookings starting today. Use the calendar after saving to block individual dates or change their prices.</p>
        </div>}
        {step === 5 && substep === 1 && <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2"><Field id="listing-refund" label="Full-refund cutoff"><select className={`${selectStyle} w-full`} id="listing-refund" value={input.refundDays ?? 2} onChange={(event) => change({ refundDays: Number(event.target.value) })}>{[1, 2, 3, 5, 7, 14, 30].map((days) => <option value={days} key={days}>{days} {days === 1 ? 'day' : 'days'} before check-in</option>)}</select></Field><Field id="listing-late-refund" label="Refund after the cutoff"><select className={`${selectStyle} w-full`} id="listing-late-refund" value={input.lateRefund ?? 0} onChange={(event) => change({ lateRefund: Number(event.target.value) })}><option value={0}>No refund</option><option value={25}>25% refund</option><option value={50}>50% refund</option></select></Field></div>
          <Note>{refundRule(input)}</Note>
        </div>}
        {step === 6 && substep === 0 && <div className="space-y-4">
          {input.photos[0] && <StayPhoto photo={input.photos[0]} className="max-h-64 rounded-xl object-cover" />}
          <div><h3 className={`${sectionTitle} wrap-break-word`}>{input.name || 'Untitled listing'}</h3><p className={detailText}>{[input.propertyType, input.town, input.district, input.bookingMode === 'request' ? 'Request to Book' : 'Instant Book'].filter(Boolean).join(' · ')}</p><p className={`mt-2 wrap-break-word whitespace-pre-wrap ${detailText}`}>{input.description || 'No description yet.'}</p></div>
          <div className="grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-icon p-3"><h4 className="text-sm font-bold">Booking options</h4><ul className="mt-2 space-y-1 text-sm">{unitRows(input).map((unit) => <li key={unit.id}>{unit.name || 'Unnamed room'} · {unit.guests} guests · {money(unit.usd, currency, 2)}/night</li>)}</ul><p className={`mt-2 ${detailText}`}>{input.availableFrom ? `Available from ${dateLabel(input.availableFrom)}` : 'Available starting today'}</p></div><div className="space-y-2 rounded-xl bg-icon p-3"><h4 className="text-sm font-bold">Amenities and rules</h4><p className={detailText}>{input.amenities.join(', ') || 'No amenities selected'}</p><p className={`wrap-break-word whitespace-pre-wrap ${detailText}`}>{input.houseRules || 'No house rules yet.'}</p><p className={detailText}>{refundRule(input)}</p></div></div>
        </div>}
        {step === 6 && substep === 1 && <div className="space-y-4">
          {issues.length ? <div className="space-y-3" role="status">
            <p className="text-sm font-semibold text-ink">{issues.length} {issues.length === 1 ? 'item needs' : 'items need'} attention before publishing</p>
            <ul className="divide-y divide-line rounded-xl border border-line">{issues.map((issue) => <li key={issue.text}>
              <button type="button" onClick={() => go(issue.step, issue.section)} className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm text-ink hover:text-accent">
                <span><span className="block font-semibold text-accent">{sections[issue.step][issue.section]}</span><span className="text-muted">{issue.text}</span></span><Icon name="arrow" className="size-4 shrink-0" />
              </button>
            </li>)}</ul>
          </div> : <p role="status" className="text-sm font-semibold text-accent">All required details are ready.</p>}
          <Note>Your listing will be visible to travelers after it is published.</Note>
        </div>}
        {attempted && step !== 6 && issues.filter((issue) => issue.step === step && issue.section === substep).map((issue) => <p key={issue.text} role="alert" className="text-sm text-red-700">{issue.text}</p>)}
        {error && <ErrorState>{error}</ErrorState>}
        </div>
        </div>
        <footer className="shrink-0 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-9">
          <nav aria-label="Listing progress" className="mx-auto flex max-w-[1040px] gap-1">
            {steps.map((item, index) => <button key={item} type="button" aria-label={`Go to ${item}`} title={item} aria-current={index === step ? 'step' : undefined} onClick={() => go(index)} className="flex h-7 flex-1 cursor-pointer items-center rounded-sm">
              <span className="h-[3px] w-full overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full bg-accent transition-[width]" style={{ width: `${index < step ? 100 : index === step ? (substep + 1) / sections[step].length * 100 : 0}%` }} /></span>
            </button>)}
          </nav>
          <div className="mx-auto flex max-w-[1040px] items-center justify-between gap-3">
            {step > 0 || substep > 0 ? <button type="button" onClick={previousSection} className="min-h-12 cursor-pointer rounded-full px-4 text-sm font-semibold text-ink underline underline-offset-4 hover:bg-icon">Back</button> : <span />}
            <div className={actions}>
              {step === 2 && !input.photoSpaces?.length && <button type="button" disabled={reading} onClick={nextSection} className="min-h-12 cursor-pointer rounded-full px-4 text-sm font-semibold text-ink underline underline-offset-4">Skip</button>}
              {step < steps.length - 1 || substep < sections[step].length - 1
                ? <button type="button" disabled={reading} onClick={nextSection} className="listing-flow-action min-h-12 cursor-pointer rounded-full bg-accent px-7 text-sm font-semibold hover:brightness-95 disabled:opacity-50">Next</button>
                : <button type="button" disabled={reading} onClick={() => save(true)} className="listing-flow-action min-h-12 cursor-pointer rounded-full bg-accent px-7 text-sm font-semibold hover:brightness-95 disabled:opacity-50">{existing?.status === 'Published' ? 'Save changes' : 'Publish listing'}</button>}
            </div>
          </div>
        </footer>
      </section>
    </div>
  </>
  return <ListingPage editing={Boolean(existing)} backTo={back.to} reading={reading} onSave={() => save(false)}>{content}
    {blocker.state === 'blocked' && <Modal title="Leave without saving?" onClose={() => blocker.reset()}>
      <p className={detailText}>Your changes will be lost if you leave this page.</p>
      <div className={`${actions} mt-5`}><Button variant="secondary" onClick={() => blocker.reset()}>Keep editing</Button><Button onClick={() => blocker.proceed()}>Discard changes</Button></div>
    </Modal>}
  </ListingPage>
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
