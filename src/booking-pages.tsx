import { useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { StayFacts } from './checkout-pages'
import { useDemo } from './demo-account'
import { dateKey, dateLabel, money, nightsBetween, refundRule, selectionInfo, staySubtotal } from './traveler-data'
import { linkButton, StayPhoto, TravelIcon } from './traveler-discover'
import { actions, detailText, formValue, panel, primaryLink, sectionTitle, TextArea, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Modal, Note, StatusBadge } from './ui'

const tabs = ['Upcoming', 'Past', 'Cancelled', 'Requests'] as const
const bookingHome = '/workspace/trips'

export function BookingsPage() {
  const { currency } = useDemo()
  const [params, setParams] = useSearchParams()
  const traveler = useTraveler()
  const tab = tabs.find((item) => item.toLowerCase() === params.get('tab')) ?? 'Upcoming'
  const today = dateKey()
  const groups = {
    Upcoming: traveler.myTrips.filter((trip) => !trip.cancelled && trip.end > today).sort((a, b) => a.start.localeCompare(b.start)),
    Past: traveler.myTrips.filter((trip) => !trip.cancelled && trip.end <= today).sort((a, b) => b.end.localeCompare(a.end)),
    Cancelled: traveler.myTrips.filter((trip) => trip.cancelled),
    Requests: traveler.requests,
  }
  const activities = traveler.activities.filter((item) => tab === 'Upcoming' ? item.day >= today : tab === 'Past' && item.day < today)
  return <TravelerPage title="My bookings" description="Manage your stays, booking requests, and local experiences." eyebrow="Your trips · Southern Province">
    <div className="mb-5 flex flex-wrap items-center gap-2 border-b border-line pb-3" aria-label="Filter bookings">
      {tabs.map((item) => <Button key={item} aria-pressed={tab === item} variant={tab === item ? 'primary' : 'secondary'} className="!rounded-full" onClick={() => setParams(item === 'Upcoming' ? {} : { tab: item.toLowerCase() }, { preventScrollReset: true })}>{item} <span className="text-xs">({groups[item].length + (item === 'Upcoming' || item === 'Past' ? traveler.activities.filter((entry) => item === 'Upcoming' ? entry.day >= today : entry.day < today).length : 0)})</span></Button>)}
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[1fr_280px]">
      <div className="space-y-4">
        {tab === 'Requests' ? groups.Requests.map((request) => {
          const property = traveler.propertyById(request.propertyId)!
          return <article className={`${panel} flex flex-wrap items-center justify-between gap-3`} key={request.id}><div><StatusBadge status={request.status} /><h2 className={`${sectionTitle} my-2`}>{property.name}</h2><StayFacts stay={request} /></div><Link to={`/requests/${request.id}`} className={linkButton}>View request <Icon name="arrow" className="size-4" /></Link></article>
        }) : groups[tab].map((trip) => {
          const property = traveler.propertyById(trip.propertyId)!
          return <article className="booking-summary-card" key={trip.id}>
            <StayPhoto photo={property.photos[0]} className="booking-summary-photo" />
            <div className="booking-summary-content"><div className="flex flex-wrap items-center justify-between gap-3"><p className="booking-summary-location"><Icon name="pin" className="size-4 shrink-0" />{property.town}, {property.district}</p><StatusBadge status={trip.cancelled ? 'Cancelled' : trip.end <= today ? 'Completed' : 'Confirmed'} /></div>
              <div className="space-y-1.5"><h2 className="booking-summary-title">{property.name}</h2><StayFacts stay={trip} /></div>
              <div className={actions}><Link className={linkButton} to={`/bookings/${trip.id}`}>View booking <Icon name="arrow" className="size-4" /></Link>{tab === 'Past' && !traveler.reviews.some((review) => review.tripId === trip.id) && <Link className={primaryLink} to={`/bookings/${trip.id}/review`}>Write a review</Link>}</div>
            </div>
          </article>
        })}
        {activities.map((reservation) => {
          const item = traveler.experienceById(reservation.experienceId)
          const trip = traveler.myTrips.find((entry) => entry.id === reservation.tripId)
          return <article key={reservation.id} className="booking-summary-card booking-experience-card">
            {item && <StayPhoto photo={item.photo} className="booking-summary-photo" />}
            <div className="booking-summary-content"><div className="flex flex-wrap items-center justify-between gap-3"><p className="booking-summary-location">{item?.kind ?? 'Local experience'}</p><StatusBadge status={reservation.day < today ? 'Completed' : 'Confirmed'} /></div><h2 className="booking-summary-title">{item?.title ?? 'Local experience'}</h2><p className="booking-summary-facts">{dateLabel(reservation.day)} <span aria-hidden="true">·</span> {reservation.guests} {reservation.guests === 1 ? 'participant' : 'participants'} <span aria-hidden="true">·</span> {item?.ticketing === 'free' ? 'Free' : money(reservation.total, currency, 2)}</p><div className="booking-summary-links">{trip && <Link to={`/bookings/${trip.id}`}>{trip.cancelled ? 'Originally linked to a cancelled stay' : 'View linked stay'}</Link>}{item?.status === 'Published' && <Link className={linkButton} to={`/experiences/${item.id}`} target="_blank" rel="noopener noreferrer">Experience details <Icon name="arrow" className="size-4" /></Link>}</div></div>
          </article>
        })}
        {!groups[tab].length && !activities.length && <EmptyState title={`No ${tab === 'Requests' ? 'booking requests' : `${tab.toLowerCase()} bookings`} yet`}>Your reservations and requests will appear here.</EmptyState>}
      </div>
      <aside className="space-y-3 rounded-2xl bg-icon p-5"><span className="grid size-10 place-items-center rounded-xl bg-white"><TravelIcon name="map" /></span><h2 className={sectionTitle}>Make more of your trip</h2><p className={detailText}>Explore the south with a local guide in Galle, Matara, or Hambantota.</p><Link to="/workspace/experiences" className={linkButton}>Explore experiences <Icon name="arrow" className="size-4" /></Link></aside>
    </div>
  </TravelerPage>
}

export function BookingDetail() {
  const { id } = useParams()
  const traveler = useTraveler()
  const demo = useDemo()
  const [modal, setModal] = useState<'cancel' | 'report' | null>(null)
  const [error, setError] = useState('')
  const [reportType, setReportType] = useState('')
  const [reportFiles, setReportFiles] = useState<File[]>([])
  const reportFileInput = useRef<HTMLInputElement>(null)
  const trip = traveler.myTrips.find((item) => item.id === id)
  if (!trip) return <TravelerPage title="Booking not found" description="This reservation may have been removed or the link may be out of date." back={{ to: bookingHome, label: 'Back to bookings' }} />
  const property = traveler.propertyById(trip.propertyId)!
  const past = trip.end <= dateKey()
  const status = trip.cancelled ? 'Cancelled' : past ? 'Completed' : 'Confirmed'
  const refund = traveler.refundFor(trip)
  const currency = trip.currency ?? demo.currency
  const payment = traveler.transactions.find((item) => item.status === 'Succeeded' && (item.bookingId === trip.id || item.id === trip.id))
  const refundPayment = traveler.transactions.find((item) => item.status === 'Refunded' && item.bookingId === trip.id)
  const review = traveler.reviews.find((item) => item.tripId === trip.id)
  const activities = traveler.activities.filter((item) => item.tripId === trip.id)
  const stayLength = nightsBetween(trip.start, trip.end)
  const selectedUnits = selectionInfo(property, trip.selection)
  const staySubtotalUsd = staySubtotal(property, trip.selection, trip.start, trip.end)
  return <TravelerPage title={property.name} description={`${property.town}, ${property.district} · Booking reference ${trip.id.slice(0, 8).toUpperCase()}`} eyebrow="Booking details" back={{ to: `${bookingHome}${trip.cancelled ? '?tab=cancelled' : past ? '?tab=past' : ''}`, label: 'Back to bookings' }}>
    <div className="grid items-start gap-5 md:grid-cols-[1.15fr_1fr]">
      <article className="overflow-hidden rounded-2xl border border-line shadow-sm">
        <StayPhoto photo={property.photos[0]} className="aspect-[2.5]" />
        <div className="space-y-5 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className={sectionTitle}>Stay summary</h2><p className={`mt-1 ${detailText}`}>{property.town}, {property.district}, Sri Lanka · Rated {property.rating}/5</p></div><StatusBadge status={status} /></div>
          <StayFacts stay={trip} />
          <dl className="grid gap-3 rounded-xl bg-icon/60 p-4 text-sm sm:grid-cols-2">
            <div><dt className="text-xs text-muted">Check-in</dt><dd className="mt-1 font-medium">{dateLabel(trip.start)} · after 2:00 p.m.</dd></div>
            <div><dt className="text-xs text-muted">Check-out</dt><dd className="mt-1 font-medium">{dateLabel(trip.end)} · by 11:00 a.m.</dd></div>
            <div><dt className="text-xs text-muted">Booked for</dt><dd className="mt-1 font-medium">{demo.account?.name ?? 'Traveler'} · {trip.guests} {trip.guests === 1 ? 'guest' : 'guests'}</dd></div>
            <div><dt className="text-xs text-muted">Booking reference</dt><dd className="mt-1 break-all font-medium">{trip.id}</dd></div>
          </dl>
          {property.houseRules && <div className="border-t border-line pt-4"><h3 className="text-sm font-semibold text-accent">House rules</h3><p className={`mt-1 ${detailText}`}>{property.houseRules}</p></div>}
          <div className={`${actions} border-t border-line pt-4`}><Link to={`/stays/${property.id}`} target="_blank" rel="noopener noreferrer" className={linkButton}>View property</Link><Link to={`/messages/${property.id}`} className={linkButton} onClick={() => traveler.openConversation(property.id)}><Icon name="mail" className="size-4" /> Message {property.host}</Link></div>
        </div>
      </article>
      <div className="space-y-4">
        <section className={`${panel} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className={sectionTitle}>Payment details</h2>{payment && <StatusBadge status={payment.status} />}</div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-muted">{selectedUnits.name || 'Stay'} · {stayLength} {stayLength === 1 ? 'night' : 'nights'}</dt><dd className="shrink-0 tabular-nums">{money(staySubtotalUsd, currency, 2)}</dd></div>
            {payment?.fee !== undefined && payment.fee > 0 && <div className="flex justify-between gap-3"><dt className="text-muted">Service fee</dt><dd className="shrink-0 tabular-nums">{money(payment.fee, currency, 2)}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-line pt-3 text-base font-semibold"><dt>{trip.cancelled ? 'Stay total' : 'Total paid'} ({currency})</dt><dd className="shrink-0 tabular-nums">{money(trip.total, currency, 2)}</dd></div>
            {trip.cancelled && <div className="flex justify-between gap-3"><dt className="text-muted">Refund amount</dt><dd className="shrink-0 font-medium tabular-nums">{money(trip.refund ?? 0, currency, 2)}</dd></div>}
          </dl>
          {payment && <div className="space-y-1 border-t border-line pt-3 text-xs text-muted"><p>Paid {timestamp(payment.at)}</p><p className="break-all">Payment reference: <span className="font-medium text-ink">{payment.id}</span></p></div>}
          <div className="rounded-xl bg-icon/60 p-3.5"><h3 className="text-sm font-semibold text-accent">Cancellation policy</h3><p className={`mt-1 ${detailText}`}>{refundRule(trip.policy ?? property)}</p></div>
          <div className={actions}>{payment && <Link className={linkButton} to={`/payments/${payment.id}`}>Payment receipt</Link>}{refundPayment && <Link className={linkButton} to={`/payments/${refundPayment.id}`}>Refund details</Link>}{!trip.cancelled && trip.start >= dateKey() && <Button variant="secondary" onClick={() => setModal('cancel')}>Cancel booking</Button>}<Button variant="secondary" onClick={() => { setError(''); setReportType(''); setReportFiles([]); setModal('report') }}>{traveler.complaints[trip.id] ? 'View or update report' : 'Report a problem'}</Button></div>
        </section>
        <section className={`${panel} space-y-3`}>
          <h2 className={sectionTitle}>{past && !trip.cancelled ? 'Your review' : 'Local experiences'}</h2>
          {past && !trip.cancelled ? review ? <><p className="text-sm font-bold">{review.rating} / 5</p><p className={`${detailText} wrap-break-word whitespace-pre-wrap`}>{review.text}</p></> : <Link className={primaryLink} to={`/bookings/${trip.id}/review`}>Write a review</Link> : <>
            {activities.length > 0 && <ul className="space-y-3">{activities.map((item) => { const experience = traveler.experienceById(item.experienceId); return <li key={item.id} className="rounded-xl border border-line p-3.5"><p className="font-semibold">{experience?.title ?? 'Local experience'}</p><p className={`mt-1 ${detailText}`}>{experience?.town ?? 'Southern Province'} · {dateLabel(item.day)}</p><p className={`mt-1 ${detailText}`}>{item.guests} {item.guests === 1 ? 'participant' : 'participants'} · {item.total ? money(item.total, item.currency, 2) : 'Free'}</p>{experience?.status === 'Published' && <Link className="mt-2 inline-flex min-h-9 items-center text-sm font-semibold text-accent underline-offset-2 hover:underline" to={`/experiences/${experience.id}`} target="_blank" rel="noopener noreferrer">Experience details <Icon name="arrow" className="ml-1 size-4" /></Link>}</li>})}</ul>}
            {!trip.cancelled && <Link to={`/workspace/experiences?stay=${trip.id}`} className={linkButton}>Add an experience <Icon name="arrow" className="size-4" /></Link>}
          </>}
        </section>
      </div>
    </div>
    {modal === 'cancel' && <Modal title="Cancel this booking?" onClose={() => setModal(null)}><div className="space-y-4"><p className={detailText}>{refundRule(trip.policy ?? property)}</p>
      <dl className="space-y-2 rounded-xl border border-line p-3 text-sm"><div className="flex justify-between gap-3"><dt>Amount paid</dt><dd>{money(trip.total, currency, 2)} {currency}</dd></div><div className="flex justify-between gap-3"><dt>Non-refundable amount</dt><dd>{money(Math.max(0, trip.total - refund), currency, 2)}</dd></div><div className="flex justify-between gap-3 border-t border-line pt-2 font-semibold"><dt>Estimated refund</dt><dd>{money(refund, currency, 2)}</dd></div></dl>
      <Note>Cancelling releases the stay dates. Any separate experience reservation remains confirmed.</Note>
      {error && <ErrorState>{error}</ErrorState>}
      <div className={actions}><Button variant="secondary" onClick={() => setModal(null)}>Keep booking</Button><Button onClick={() => { if (traveler.cancelTrip(trip.id)) setModal(null); else setError('This booking could not be cancelled. Check its status and payment record.') }}>Confirm cancellation</Button></div>
    </div></Modal>}
    {modal === 'report' && <Modal title="Report a problem" onClose={() => setModal(null)}><form className="space-y-4" onSubmit={(event) => { event.preventDefault(); const text = formValue(new FormData(event.currentTarget), 'report'); if (!reportType) return setError('Choose a report type.'); if (!text) return setError('Describe the problem before submitting.'); traveler.reportProblem(trip.id, reportType, text, reportFiles.map((file) => file.name)); demo.setToast('Your report has been submitted.'); setModal(null) }}>
      <Field id="problem-type" label="Report type"><select id="problem-type" name="type" required value={reportType} onChange={(event) => { setReportType(event.target.value); setError('') }} className="min-h-[50px] w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink">
        <option value="">Choose a reason</option><option value="Safety concern">Safety concern</option><option value="Property not as described">Property not as described</option><option value="Cleanliness issue">Cleanliness issue</option><option value="Host or communication issue">Host or communication issue</option><option value="Booking or payment issue">Booking or payment issue</option><option value="Damage or maintenance">Damage or maintenance</option><option value="Other">Other</option>
      </select></Field>
      <Field id="problem-report" label="What happened?"><TextArea id="problem-report" name="report" required defaultValue={traveler.complaints[trip.id]} /></Field>
      <Field id="problem-attachments" label="Attachments (optional)">
        <input ref={reportFileInput} id="problem-attachments" type="file" multiple accept="image/*,.pdf" className="sr-only" onChange={(event) => { const files = Array.from(event.target.files ?? []); setReportFiles((current) => [...current, ...files]); event.target.value = '' }} />
        <div className="flex flex-wrap items-center gap-3"><Button variant="secondary" onClick={() => reportFileInput.current?.click()}><Icon name="upload" className="size-4" /> Add files</Button><span className="text-xs text-muted">Photos or PDF · select one or more</span></div>
        {reportFiles.length > 0 && <ul className="mt-2 space-y-2">{reportFiles.map((file, index) => <li key={`${file.name}-${file.lastModified}-${index}`} className="flex items-center justify-between gap-3 rounded-lg bg-icon px-3 py-2 text-sm">
          <span className="min-w-0 truncate">{file.name}</span><button type="button" className="shrink-0 cursor-pointer text-xs text-muted underline underline-offset-2" onClick={() => setReportFiles((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
        </li>)}</ul>}
      </Field>
      {error && <ErrorState>{error}</ErrorState>}<Button type="submit">Submit report</Button>
    </form></Modal>}
  </TravelerPage>
}

export function ReviewPage() {
  const { id } = useParams()
  const { account } = useDemo()
  const traveler = useTraveler()
  const [rating, setRating] = useState(0)
  const [error, setError] = useState('')
  const trip = traveler.myTrips.find((item) => item.id === id)
  const submitted = traveler.reviews.some((item) => item.tripId === id)
  const allowed = trip && account?.verification === 'Verified' && !trip.cancelled && trip.end <= dateKey()
  return <TravelerPage title={submitted ? 'Review published' : 'Write a review'} description={submitted ? 'Your review now appears on the property page.' : allowed ? `Share how your stay at ${traveler.propertyById(trip.propertyId)?.name} went.` : account?.verification !== 'Verified' ? 'Verify your identity before publishing a review.' : 'You can only review your own completed stays.'} back={{ to: trip ? `/bookings/${trip.id}` : bookingHome, label: trip ? 'Back to booking' : 'Back to bookings' }}>
    {submitted && trip ? <Link className={primaryLink} to={`/stays/${trip.propertyId}#reviews`} target="_blank" rel="noopener noreferrer">View property reviews</Link> : allowed && <form className={`${panel} max-w-2xl space-y-4`} onSubmit={(event) => {
      event.preventDefault()
      if (!traveler.writeReview(trip.id, rating, formValue(new FormData(event.currentTarget), 'review'))) setError('Choose a star rating and enter your review.')
    }}>
      <fieldset><legend className="mb-2 text-sm font-bold">Overall rating</legend><div className="flex flex-wrap gap-1">{[1, 2, 3, 4, 5].map((number) => <label className="relative" key={number}><input className="peer sr-only" type="radio" name="stars" value={number} checked={rating === number} onChange={() => setRating(number)} aria-label={`${number} ${number === 1 ? 'star' : 'stars'}`} /><span className={`grid size-11 cursor-pointer place-items-center rounded-lg border border-line peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 ${rating >= number ? 'bg-icon text-ink' : 'text-muted'}`}><TravelIcon name="star" filled={rating >= number} /></span></label>)}</div></fieldset>
      <Field id="review-text" label="Your review"><TextArea id="review-text" name="review" maxLength={2000} required placeholder="What should other travelers know?" /></Field>{error && <ErrorState>{error}</ErrorState>}<Button type="submit">Publish review</Button>
    </form>}
  </TravelerPage>
}
