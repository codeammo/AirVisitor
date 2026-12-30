import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { textLink } from './auth-pages'
import { useDemo } from './demo-account'
import { HostListingControls } from './host-workspace'
import { editListingPath, toProperty, type HostListing } from './host-data'
import { PhotoTour } from './photo-tour'
import { PhotoViewer } from './photo-viewer'
import { scrollToElement } from './motion'
import SouthernMap, { fullMap } from './southern-map'
import { addDays, bookingConfig, dateKey, dateLabel, isAvailable, linkedSelection, money, nightsBetween, offers, priceTotal, propertyRating, refundRule, selectionInfo, serviceFeeLabel, staySubtotal, type Property, type Trip } from './traveler-data'
import { linkButton, SaveStay, StayPhoto, TravelIcon } from './traveler-discover'
import { actions, formValue, TextArea } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Input, Modal, selectStyle } from './ui'

function DetailSection({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return <section id={id} className="scroll-mt-36 space-y-4 border-t border-line py-6 lg:scroll-mt-24" aria-labelledby={`${id}-heading`}><h2 id={`${id}-heading`} className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>{children}</section>
}

function Gallery({ property }: { property: Property }) {
  const [current, setCurrent] = useState<number | null>(null)
  const count = property.photos.length
  if (!count) return <div className="grid aspect-[2.35] max-h-[500px] place-items-center rounded-2xl bg-icon text-sm text-muted">No property photos yet</div>
  const photos = [...property.photos, ...(property.photoSpaces ?? []).flatMap((space) => space.photos)]
    .filter((photo, index, all) => all.findIndex((item) => item.src === photo.src) === index)
  return <>
    <div className={`relative grid aspect-[1.35] max-h-[500px] min-h-0 gap-2 overflow-hidden rounded-2xl sm:aspect-[2.35] ${count > 1 ? 'sm:grid-cols-4 sm:grid-rows-2' : 'sm:grid-cols-1'}`}>
      <button type="button" onClick={() => setCurrent(0)} aria-label="Enlarge main property photo" className={`min-h-0 cursor-pointer focus-visible:!outline-offset-[-4px] ${count > 1 ? 'sm:col-span-2 sm:row-span-2' : ''}`}><StayPhoto priority photo={property.photos[0]} className="size-full" /></button>
      {property.photos.slice(1, 5).map((photo, i) => <button key={`${photo.src}-${i}`} type="button" onClick={() => setCurrent(i + 1)} aria-label={`Enlarge photo: ${photo.alt}`} className={`hidden min-h-0 cursor-pointer focus-visible:!outline-offset-[-4px] sm:block ${count <= 3 || (count === 4 && i === 2) ? 'sm:col-span-2' : ''} ${count === 2 ? 'sm:row-span-2' : ''}`}><StayPhoto photo={photo} className="size-full" /></button>)}
      <Button variant="secondary" className="absolute right-3 bottom-3 z-[2] shadow-sm sm:right-4 sm:bottom-4" onClick={() => setCurrent(0)}><TravelIcon name="grid" className="size-4" /> Show all photos</Button>
    </div>
    {current !== null && <PhotoViewer photos={photos} index={current} onChange={setCurrent} onClose={() => setCurrent(null)} />}
  </>
}

function availabilityMessage(property: Property, selection: string[], start: string, end: string, trips: Trip[]) {
  const overlap = trips.filter((trip) => !trip.cancelled && trip.propertyId === property.id && start < trip.end && end > trip.start && linkedSelection(selection, trip.selection))
  if (selection.includes('whole') && overlap.some((trip) => !trip.selection.includes('whole'))) return 'A room is booked or held during these dates, so the entire property is unavailable.'
  if (!selection.includes('whole') && overlap.some((trip) => trip.selection.includes('whole'))) return 'The entire property is booked or held during these dates, including this room.'
  return 'This selection is unavailable for these dates. Choose another room or date range.'
}

function Calendar({ start, end, choose, reset, property, selection, trips, preview = false }: { start: string; end: string; choose: (date: string) => void; reset: () => void; property: Property; selection: string[]; trips: Trip[]; preview?: boolean }) {
  const initial = start || dateKey()
  const [month, setMonth] = useState(() => new Date(Number(initial.slice(0, 4)), Number(initial.slice(5, 7)) - 1, 1))
  const today = dateKey()
  const offset = (month.getDay() + 6) % 7
  const monthTitle = month.toLocaleDateString('en', { month: 'long', year: 'numeric' })
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  return <div className="max-w-[440px] rounded-xl border border-line p-3 sm:p-4">
    <div className="mb-2 flex items-center justify-between gap-1">
      <Button variant="quiet" className="size-11 !px-0" aria-label="Previous month" disabled={dateKey(month).slice(0, 7) <= today.slice(0, 7)} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><Icon name="back" className="size-[18px]" /></Button>
      <p aria-live="polite" className="text-center text-sm font-bold">{monthTitle}</p>
      <Button variant="quiet" className="size-11 !px-0" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><Icon name="arrow" className="size-[18px]" /></Button>
    </div>
    <div className="grid grid-cols-7 text-center">
      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => <span key={day} className="pb-2 text-xs font-bold text-muted">{day}</span>)}
      {Array.from({ length: offset }, (_, i) => <span aria-hidden="true" key={`blank-${i}`} />)}
      {Array.from({ length: days }, (_, index) => {
        const day = index + 1
        const date = dateKey(new Date(month.getFullYear(), month.getMonth(), day))
        const blocked = selection.length > 0 && !isAvailable(property, selection, date, addDays(date, 1), trips)
        const checkout = Boolean(start && !end && date > start)
        const rangeBlocked = checkout && !isAvailable(property, selection, start, date, trips)
        const disabled = date < today || (checkout ? rangeBlocked : blocked) || !selection.length
        const chosen = date === start || date === end
        const inRange = Boolean(start && end && start < date && date < end)
        return <button type="button" key={date} disabled={disabled || preview} aria-pressed={chosen} aria-label={`${dateLabel(date)}${disabled ? ', unavailable' : ''}${date === start ? ', check-in' : date === end ? ', check-out' : ''}`} onClick={() => choose(date)}
          className={`min-h-11 cursor-pointer rounded-lg text-sm font-bold focus-visible:z-[1] disabled:cursor-not-allowed disabled:text-muted ${chosen ? 'bg-accent text-on-accent' : disabled && date >= today ? 'text-muted line-through' : inRange ? 'bg-icon text-ink' : 'hover:bg-icon'}`}>{day}</button>
      })}
    </div>
    <p className="mt-2 border-t border-line pt-3 text-xs leading-relaxed text-muted">{!selection.length ? 'Choose a room or the entire property to see availability.' : !end && start ? 'Select your check-out date. A blocked night can still be a valid check-out day.' : 'Select a check-in, then a check-out. Crossed-out dates are unavailable overnight.'}</p>
    {!preview && (start || end) && <button type="button" onClick={reset} className="mt-2 min-h-9 text-xs font-semibold text-accent underline underline-offset-4">Clear dates</button>}
  </div>
}

function BookingCard({ property, start, end, guests, selection, setStart, setEnd, setGuests, setSelection, preview = false }: {
  property: Property; start: string; end: string; guests: number; selection: string[]
  setStart: (date: string) => void; setEnd: (date: string) => void; setGuests: (guests: number) => void; setSelection: (rooms: string[]) => void; preview?: boolean
}) {
  const navigate = useNavigate()
  const { currency } = useDemo()
  const traveler = useTraveler()
  const nights = nightsBetween(start, end)
  const today = dateKey()
  const validDates = nights > 0 && start >= today
  const info = selectionInfo(property, selection)
  const available = validDates && selection.length > 0 && isAvailable(property, selection, start, end, traveler.trips)
  const subtotal = staySubtotal(property, selection, start, end)
  const average = nights > 0 ? subtotal / nights : info.usd
  const total = priceTotal(subtotal)
  const error = !validDates ? 'Choose a check-in and a later check-out date.' : !Number.isInteger(guests) || guests < 1 ? 'Enter at least one guest.' : !selection.length ? 'Select at least one room or the entire property.' : !available ? availabilityMessage(property, selection, start, end, traveler.trips) : guests > info.guests ? `This selection accommodates up to ${info.guests} guests. Add a room or reduce the guest count.` : ''

  function toggle(id: string) {
    if (id === 'whole') setSelection(selection.includes('whole') ? [] : ['whole'])
    else setSelection(selection.includes(id) ? selection.filter((item) => item !== id) : [...selection.filter((item) => item !== 'whole'), id])
  }
  const options = [
    ...(property.whole ? [{ id: 'whole', name: 'Entire property', type: 'All rooms', ...property.whole }] : []),
    ...property.rooms,
  ]
  return <><aside id="booking" aria-labelledby="booking-heading" className="booking-card w-full min-w-0 scroll-mt-36 rounded-2xl border border-line bg-white p-4 shadow-[0_6px_24px_#25334a0d] sm:p-5 lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
    <h2 id="booking-heading" tabIndex={-1} className="text-lg leading-tight font-bold tracking-tight">{property.bookingMode === 'request' ? 'Request to book' : 'Instant Book'}</h2>
    <p className="mt-2 text-xs leading-relaxed text-muted sm:text-sm">{info.usd > 0 ? <><strong className="text-xl text-ink">{money(average, currency, 2)}</strong> / night {nights > 1 ? ' on average' : ''}</> : 'Select an option for pricing'}</p>
    <fieldset disabled={preview} className="min-w-0"><legend className="sr-only">Booking options</legend>
    <div className="booking-fields mt-5 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2.5">
      <Field id="booking-in" label="Check-in"><Input id="booking-in" type="date" min={today} value={start} onChange={(event) => setStart(event.target.value)} className="!px-2 !text-sm" /></Field>
      <Field id="booking-out" label="Check-out"><Input id="booking-out" type="date" min={start && start >= today ? addDays(start, 1) : addDays(today, 1)} value={end} onChange={(event) => setEnd(event.target.value)} className="!px-2 !text-sm" /></Field>
    </div>
    <div className="booking-fields mt-3"><Field id="booking-guests" label="Guests"><Input id="booking-guests" type="number" min={1} max={Math.max(property.whole?.guests ?? 0, property.rooms.reduce((sum, room) => sum + room.guests, 0), 1)} step={1} value={guests || ''} onChange={(event) => setGuests(Number(event.target.value))} onBlur={() => { if (!guests) setGuests(1) }} /></Field></div>
    <fieldset className="mt-5 space-y-2">
      <legend className="mb-2 text-[13px] font-bold">Choose what to book</legend>
      {options.map((option) => {
        const selected = selection.includes(option.id)
        const blocked = validDates && !isAvailable(property, [option.id], start, end, traveler.trips)
        return <label key={option.id} className="relative block">
          <input type="checkbox" checked={selected} disabled={blocked && !selected} onChange={() => toggle(option.id)} className="peer sr-only" />
          <span data-selected={selected} data-blocked={blocked && !selected} className={`booking-option flex min-h-14 items-center gap-2.5 rounded-xl border px-2.5 py-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${blocked && !selected ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
            <span aria-hidden="true" className={`grid size-[18px] shrink-0 place-items-center rounded-[4px] border ${selected ? 'border-accent bg-accent text-on-accent' : 'border-muted bg-white'}`}>{selected && <Icon name="check" className="size-3.5" />}</span>
            <span className="min-w-0 flex-1"><strong className="block text-sm leading-snug text-ink">{option.name}</strong><span className="mt-0.5 block text-xs leading-snug text-muted">{blocked ? availabilityMessage(property, [option.id], start, end, traveler.trips) : `${option.type} · ${option.guests} guests`}</span></span>
            <span className="shrink-0 text-[13px] font-bold text-ink">{money(nights ? staySubtotal(property, [option.id], start, end) / nights : option.usd, currency)}</span>
          </span>
        </label>
      })}
    </fieldset>
    <dl className="mt-5 space-y-2 border-t border-line pt-4 text-[13px] leading-relaxed text-muted">
      <div className="flex justify-between gap-2"><dt>Stay · {nights} {nights === 1 ? 'night' : 'nights'}</dt><dd>{money(subtotal, currency, 2)}</dd></div>
      <div className="flex justify-between gap-2"><dt>{serviceFeeLabel}</dt><dd>{bookingConfig.serviceFee === null ? 'Not included' : money(bookingConfig.serviceFee, currency, 2)}</dd></div>
      <div className="flex justify-between gap-2 border-t border-line pt-3 text-base font-bold text-ink"><dt>Total ({currency})</dt><dd>{money(total, currency, 2)}</dd></div>
    </dl>
    {error && <p role="status" className="mt-3 text-sm leading-relaxed text-muted">{error}</p>}
    <Button disabled={Boolean(error)} className={`mt-4 w-full ${error ? '!bg-icon !text-muted' : ''}`} onClick={() => {
      if (property.bookingMode === 'request') navigate(`/stays/${property.id}/request?${new URLSearchParams({ in: start, out: end, guests: String(guests), rooms: selection.join(',') })}`)
      else { const id = traveler.createDraft({ propertyId: property.id, start, end, guests, selection }); if (id) navigate(`/checkout/${id}`) }
    }}>{property.bookingMode === 'request' ? 'Write a booking request' : 'Continue to checkout'} <Icon name="arrow" className="size-4" /></Button>
    <p className="mt-2 text-center text-xs leading-relaxed text-muted">{property.bookingMode === 'request' ? 'Pay only if the host approves.' : 'No real payments are taken.'}</p>
    </fieldset>
  </aside>
    {!preview && <div className="fixed inset-x-0 bottom-[calc(64px+env(safe-area-inset-bottom))] z-40 flex min-h-[72px] items-center justify-between gap-3 border-t border-line bg-white px-5 py-2.5 shadow-lg lg:hidden">
      <p className="text-sm text-muted">{info.usd > 0 ? <><strong className="text-base text-ink">{money(average, currency, 2)}</strong> / night{nights > 1 ? ' on average' : ''}</> : 'Select an option for pricing'}</p>
      <Button className="shrink-0" aria-controls="booking" onClick={() => {
        scrollToElement(document.getElementById('booking'))
        document.getElementById('booking-heading')?.focus({ preventScroll: true })
      }}>{property.bookingMode === 'request' ? 'Request to book' : 'Reserve'}</Button>
    </div>}
  </>
}

function PropertyDetail({ property, hostListing }: { property: Property; hostListing?: HostListing }) {
  const [params] = useSearchParams()
  const { mode } = useDemo()
  const { trips, reviews: guestReviews, openConversation, reportListing, can, published } = useTraveler()
  const [reportOpen, setReportOpen] = useState(false)
  const [reportError, setReportError] = useState('')
  const reviews = [...property.reviews, ...guestReviews.filter((review) => review.propertyId === property.id)]
  const rating = propertyRating(property, guestReviews)
  const hostStays = published.filter((stay) => stay.host === property.host)
  const hostRatings = hostStays.map((stay) => ({ rating: Number(propertyRating(stay, guestReviews)), count: stay.reviews.length + guestReviews.filter((review) => review.propertyId === stay.id).length })).filter((entry) => entry.count > 0 && Number.isFinite(entry.rating))
  const hostReviewCount = hostRatings.reduce((total, entry) => total + entry.count, 0)
  const hostRating = hostReviewCount ? (hostRatings.reduce((total, entry) => total + entry.rating * entry.count, 0) / hostReviewCount).toFixed(2) : null
  const today = dateKey()
  const queryStart = params.get('in') ?? ''
  const queryEnd = params.get('out') ?? ''
  const hasDates = queryStart >= today && nightsBetween(queryStart, queryEnd) > 0
  const [start, setStart] = useState(hasDates ? queryStart : today)
  const [end, setEnd] = useState(hasDates ? queryEnd : addDays(today, 2))
  const [guests, setGuests] = useState(Math.min(6, Math.max(1, Number(params.get('guests')) || 1)))
  const [selection, setSelection] = useState(() => {
    const requested = [...new Set((params.get('rooms') ?? '').split(',').filter(Boolean))]
    if (requested.length && (requested.length === 1 && requested[0] === 'whole' ? Boolean(property.whole) : requested.every((id) => property.rooms.some((room) => room.id === id)))) return requested
    return offers(property, params.get('type') ?? '', guests, start, end, trips)[0]?.selection ?? (property.rooms[0] ? [property.rooms[0].id] : property.whole ? ['whole'] : [])
  })
  const [camera, setCamera] = useState(fullMap)

  function choose(date: string) {
    if (!start || end || date <= start) { setStart(date); setEnd('') }
    else setEnd(date)
  }

  return <main className="mx-auto w-full max-w-[1220px] flex-1 px-5 py-6 sm:px-9 lg:px-12">
    <Link className={`${textLink} gap-2`} to={hostListing ? mode === 'Co-host' ? '/workspace/properties' : '/workspace/listings' : `/workspace/stays?${params.toString()}`}><Icon name="back" className="size-4" /> {hostListing ? 'Back to listings' : 'Back to stays'}</Link>
    <div className="mt-1 mb-4 flex items-start justify-between gap-3">
      <div><h1 tabIndex={-1} className="text-[clamp(1.8rem,4vw,3.1rem)] leading-tight font-bold tracking-[-.06em]">{property.name}</h1>
        <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted"><Icon name="pin" className="size-4" />{property.town}, {property.district} district <span aria-hidden="true">·</span><a href="#reviews" className={`${textLink} min-h-11 gap-1 underline`}><TravelIcon name="star" filled className="size-4" />{rating} ({reviews.length} reviews)</a></p>
      </div>
      {hostListing ? <HostListingControls listing={hostListing} /> : <SaveStay property={property} />}
    </div>
    <Gallery property={property} />
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(330px,36%)] lg:gap-14">
      <div className="min-w-0">
        <section className="pb-6" aria-label="Property overview">
          <h2 className="mb-3 text-xl font-bold tracking-tight sm:text-2xl">About this stay</h2>
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-muted">{property.description}</p>
        </section>
        <DetailSection id="amenities" title="What this place offers"><ul className="grid gap-3 sm:grid-cols-2">{property.amenities.map((item) => <li key={item} className="flex items-center gap-2 text-sm"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-icon"><Icon name="check" className="size-4" /></span>{item}</li>)}</ul></DetailSection>
        {(hostListing || property.photoSpaces?.some((space) => space.photos.length)) && <DetailSection id="rooms-and-spaces" title="Rooms and spaces">
          {property.photoSpaces?.some((space) => space.photos.length) ? <PhotoTour spaces={property.photoSpaces} /> : <p className="text-sm text-muted">Organize photos by room or space to help guests explore your property.</p>}
          {hostListing && can(hostListing.id, 'Full Control') && <Link className={linkButton} to={`${editListingPath(hostListing.id)}?section=spaces`} target="_blank" rel="noopener noreferrer"><Icon name="pencil" className="size-4" /> Manage rooms and spaces</Link>}
        </DetailSection>}
        <DetailSection id="availability" title="Availability calendar">
          <p className="text-sm leading-relaxed text-muted">{hostListing ? 'Availability is shown for reference. Use the calendar control above to manage dates.' : 'Select a check-in and check-out on the calendar or in the booking card. An entire-property booking blocks every room. A room booking blocks the entire property but leaves other free rooms available.'}</p>
          <Calendar property={property} trips={trips} selection={selection} start={start} end={end} choose={choose} reset={() => { setStart(''); setEnd('') }} preview={Boolean(hostListing)} />
        </DetailSection>
        <DetailSection id="host" title="A stay hosted by">
          <div className="flex flex-wrap items-center gap-4">
            <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-icon text-xl font-semibold text-accent">{property.host.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><h3 className="text-lg font-semibold">{property.host}</h3>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">{hostRating ? <><TravelIcon name="star" filled className="size-4 text-accent" /> {hostRating} · {hostReviewCount} {hostReviewCount === 1 ? 'review' : 'reviews'}</> : 'New host'}</p>
            </div>
            {!hostListing && <Link to={`/messages/${property.id}`} className={linkButton} onClick={() => openConversation(property.id)}><Icon name="mail" className="size-4" /> Message {property.host}</Link>}
          </div>
        </DetailSection>
        <DetailSection id="location" title="Where you’ll be">
          <p className="text-sm text-muted">{property.town}, {property.district} district, Southern Province</p>
          <SouthernMap camera={camera} onCamera={setCamera} className="min-h-[350px]" pins={[{ ...property, label: property.town, caption: `${property.name} approximate location` }]} />
        </DetailSection>
        <DetailSection id="reviews" title="Ratings and reviews">
          <p className="flex items-center gap-2 text-sm font-bold"><TravelIcon name="star" filled className="size-4" /> {rating} average · {reviews.length} reviews</p>
          <div className="grid gap-3 sm:grid-cols-2">{reviews.map((review, index) => <article key={index} className="rounded-xl border border-line p-4"><h3 className="text-sm font-bold">{review.name} · {review.rating}</h3><p className="mt-2 text-sm leading-relaxed text-muted">{review.text}</p></article>)}</div>
        </DetailSection>
        <DetailSection id="house-rules" title="House rules and cancellation">
          <div className="grid gap-4 sm:grid-cols-2">
            <div><h3 className="text-sm font-bold">House rules</h3><p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-muted">{property.houseRules}</p></div>
            <div><h3 className="text-sm font-bold">Cancellation policy</h3><p className="mt-2 text-sm leading-relaxed text-muted">{refundRule(property)}</p></div>
          </div>
        </DetailSection>
        {!hostListing && <Button variant="quiet" className="!bg-transparent !text-xs !text-red-700 !font-medium underline-offset-4 hover:underline" onClick={() => { setReportError(''); setReportOpen(true) }}>Report listing</Button>}
      </div>
      <BookingCard property={property} start={start} end={end} guests={guests} selection={selection} setStart={setStart} setEnd={setEnd} setGuests={setGuests} setSelection={setSelection} preview={Boolean(hostListing)} />
    </div>
    {reportOpen && <Modal title="Report this listing" onClose={() => setReportOpen(false)}><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); const issue = reportListing(property.id, formValue(new FormData(event.currentTarget), 'reason')); if (issue) setReportError(issue); else setReportOpen(false) }}>
      <Field id="listing-report" label="Why are you reporting this listing?"><TextArea id="listing-report" name="reason" required rows={3} /></Field>{reportError && <ErrorState>{reportError}</ErrorState>}<div className={actions}><Button type="submit">Submit report</Button><Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button></div>
    </form></Modal>}
  </main>
}

export default function PropertyPage() {
  const { id } = useParams()
  const { published } = useTraveler()
  const property = published.find((item) => item.id === id)
  return property ? <PropertyDetail key={id} property={property} /> : <main className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-5 py-8"><EmptyState title="Stay not found">This property may have been removed or the link may be out of date.</EmptyState><Link className={linkButton} to="/workspace/stays">Browse stays</Link></main>
}

export function HostPropertyPage() {
  const { id } = useParams()
  const { managed } = useTraveler()
  const listing = managed.find((item) => item.id === id)
  if (!listing) return <main className="mx-auto w-full max-w-3xl space-y-4 px-5 py-8"><EmptyState title="Listing unavailable">This listing is not available in your workspace.</EmptyState><Link className={linkButton} to="/workspace">Back to workspace</Link></main>
  const property = toProperty(listing) ?? {
    ...listing.input, id: listing.id, district: listing.input.district as Property['district'],
    host: listing.hostName ?? 'Host', rating: 'New', reviews: [], calendar: listing.calendar,
  }
  return <PropertyDetail key={listing.id} property={{ ...property, name: property.name || 'Untitled listing' }} hostListing={listing} />
}
