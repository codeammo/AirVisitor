import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { addDays, bookingConfig, dateKey, dateLabel, money, nightsBetween, priceTotal, selectionInfo, serviceFeeLabel, staySubtotal, type StaySelection } from './traveler-data'
import { linkButton, StayPhoto } from './traveler-discover'
import { actions, detailText, formValue, panel, primaryLink, sectionTitle, TextArea, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, ErrorState, Field, Icon, Input, Note, selectStyle, StatusBadge } from './ui'

const backBookings = { to: '/workspace/trips', label: 'My bookings' }

export function StayFacts({ stay }: { stay: StaySelection }) {
  const property = useTraveler().propertyById(stay.propertyId)
  return <div className="space-y-1 text-sm leading-relaxed text-muted">
    <p>{property ? selectionInfo(property, stay.selection).name : 'Stay'} · {stay.guests} {stay.guests === 1 ? 'guest' : 'guests'}</p>
    <p>{dateLabel(stay.start)} – {dateLabel(stay.end)} · {nightsBetween(stay.start, stay.end)} {nightsBetween(stay.start, stay.end) === 1 ? 'night' : 'nights'}</p>
  </div>
}

export function CheckoutPage() {
  const { id } = useParams()
  const traveler = useTraveler()
  const demo = useDemo()
  const [retry, setRetry] = useState(false)
  const [addOn, setAddOn] = useState(false)
  const [error, setError] = useState('')
  const [acceptedQuote, setAcceptedQuote] = useState<number | null>(null)
  const draft = traveler.drafts.find((item) => item.id === id)
  const transaction = traveler.transactions.find((item) => item.id === draft?.transactionId)
  const previousStatus = useRef(draft?.status)
  useEffect(() => {
    if (previousStatus.current === 'Pending' && draft?.status === 'Confirmed') demo.setToast('Payment successful. Your booking is confirmed.')
    previousStatus.current = draft?.status
  }, [draft?.status, demo.setToast])
  useEffect(() => {
    if (draft?.status !== 'Pending' || !transaction) return
    const timer = window.setTimeout(() => traveler.pay(draft.id, 'success', transaction.currency), 1500)
    return () => window.clearTimeout(timer)
  }, [draft?.id, draft?.status, transaction?.id, transaction?.currency])
  if (!draft) return <TravelerPage title="Checkout not found" description="This checkout may have expired or the link may be out of date." back={backBookings}><Link className={primaryLink} to="/workspace/stays">Browse stays</Link></TravelerPage>
  const property = traveler.propertyById(draft.stay?.propertyId)
  const activity = traveler.experienceById(draft.experience?.experienceId)
  const editTo = property && draft.stay ? `/stays/${property.id}?${new URLSearchParams({ in: draft.stay.start, out: draft.stay.end, guests: String(draft.stay.guests), rooms: draft.stay.selection.join(',') })}` : activity ? `/experiences/${activity.id}` : '/workspace/stays'
  if (draft.status === 'Confirmed') return <TravelerPage title="Booking confirmed" description="Your reservation is confirmed." eyebrow="Checkout complete">
    <div className={`${panel} max-w-2xl space-y-4`}><span className="grid size-12 place-items-center rounded-full bg-icon"><Icon name="check" /></span><h2 className={sectionTitle}>{[property?.name, activity?.title].filter(Boolean).join(' + ')}</h2>{draft.stay && <StayFacts stay={draft.stay} />}{draft.experience && <p className={detailText}>{dateLabel(draft.experience.day)} · {draft.experience.guests} participants</p>}
      {transaction && <dl className="space-y-2 border-t border-line pt-3 text-sm"><div className="flex justify-between gap-3"><dt>Amount paid</dt><dd className="font-semibold">{money(transaction.total, transaction.currency, 2)} {transaction.currency}</dd></div><div className="flex justify-between gap-3"><dt>Payment status</dt><dd><StatusBadge status="Succeeded" /></dd></div></dl>}
      <div className={actions}><Link className={primaryLink} to={draft.bookingId ? `/bookings/${draft.bookingId}` : backBookings.to}>{draft.bookingId ? 'View booking' : 'View my bookings'}</Link>{transaction && <Link className={linkButton} to={`/payments/${transaction.id}`}>View receipt</Link>}</div>
    </div>
  </TravelerPage>
  if (draft.status === 'Unavailable' || traveler.now >= draft.holdUntil) return <TravelerPage title={property ? 'These dates are unavailable' : 'This checkout is unavailable'} description={property ? 'The dates may have just been taken or your hold may have expired. No booking was confirmed and no payment was taken.' : 'This checkout expired or was released. No booking was confirmed.'} eyebrow="Checkout">
    <div className={actions}><Link className={primaryLink} to={editTo}>{property ? 'Choose other dates' : 'Start again'}</Link><Link className={linkButton} to="/workspace/stays">Explore stays</Link></div>
  </TravelerPage>
  if (draft.status === 'Pending') return <TravelerPage title="Payment processing" description="Your payment is being processed. Your booking will be confirmed once the payment succeeds." eyebrow="Checkout status" back={{ to: '/workspace/payments', label: 'Payment history' }}>
    <div className={`${panel} max-w-2xl space-y-3`} role="status"><StatusBadge status="Pending" /><p className={detailText}>Please don’t submit another payment for this checkout.</p>{transaction && <p className="text-sm font-semibold">{money(transaction.total, transaction.currency, 2)} {transaction.currency}</p>}</div>
  </TravelerPage>
  const failed = draft.status === 'Failed' && !retry
  const amount = draft.stay && property ? staySubtotal(property, draft.stay.selection, draft.stay.start, draft.stay.end) : 0
  const priceChanged = draft.quotedStaySubtotal !== undefined && draft.quotedStaySubtotal !== amount && acceptedQuote !== amount
  const secondsLeft = Math.max(0, Math.ceil((draft.holdUntil - traveler.now) / 1000))
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`
  const activityAmount = (activity?.usd ?? 0) * (draft.experience?.guests ?? 0)
  return <TravelerPage title={failed ? 'Payment failed' : 'Confirm and pay'} description={failed ? 'Your booking is not confirmed. No money was taken. You can retry before checkout expires.' : 'Review your trip and confirm your booking.'} eyebrow={draft.requestId ? 'Approved request · Checkout' : property ? 'Instant Book · Checkout' : 'Experience · Checkout'}>
    <div className="grid items-start gap-5 md:grid-cols-[1.15fr_1fr]">
      <section className={`${panel} space-y-4`}>
        <h2 className={sectionTitle}>{failed ? 'Try again' : 'Payment details'}</h2>
        <Note secure><span className="block">{property ? 'Your dates are held while you pay' : 'Complete your experience checkout'}.</span><span className="mt-1 block text-xs">Time remaining <strong className="tabular-nums">{countdown}</strong> · Until {timestamp(draft.holdUntil)}</span></Note>
        {priceChanged && <div role="status" className="space-y-2 rounded-xl border border-line p-3"><p className={detailText}>The stay price has changed from {money(draft.quotedStaySubtotal!, demo.currency, 2)} to {money(amount, demo.currency, 2)}. Review the updated total before paying.</p><Button variant="secondary" onClick={() => setAcceptedQuote(amount)}>Accept updated price</Button></div>}
        {failed ? <div className="space-y-3"><p role="alert" className="flex items-start gap-2 text-sm text-red-700"><Icon name="info" className="mt-0.5 size-4 shrink-0" />The payment didn’t go through. Check your payment method and try again.</p><Button onClick={() => setRetry(true)}>Retry payment</Button></div> : <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault()
          setRetry(false)
          if (!priceChanged) traveler.pay(draft.id, 'pending', demo.currency)
        }}>
          <Field id="checkout-currency" label="Currency"><select id="checkout-currency" className={`${selectStyle} w-full`} value={demo.currency} onChange={(event) => demo.setCurrency(event.target.value === 'EUR' ? 'EUR' : 'USD')}><option>USD</option><option>EUR</option></select></Field>
          <Field id="payment-method" label="Payment method"><select id="payment-method" className={`${selectStyle} w-full`}><option>Credit or debit card</option></select></Field>
          <Button type="submit" disabled={priceChanged} className="w-full">Pay {money(priceTotal(amount + activityAmount), demo.currency, 2)} <Icon name="arrow" className="size-4" /></Button>
        </form>}
        <Link className={linkButton} to={editTo} onClick={() => traveler.releaseDraft(draft.id)}>Cancel checkout</Link>
      </section>
      <aside className={`${panel} space-y-4`}>
        <h2 className={sectionTitle}>Trip summary</h2>
        {property && draft.stay && <div className="flex flex-wrap items-center gap-3"><StayPhoto photo={property.photos[0]} className="h-20 !w-24 rounded-xl" /><div className="min-w-0"><p className="font-bold">{property.name}</p><StayFacts stay={draft.stay} /></div></div>}
        {activity && draft.experience && <div className="border-t border-line pt-3"><p className="font-bold">{activity.title}</p><p className={detailText}>{dateLabel(draft.experience.day)} · {draft.experience.guests} participants</p>{draft.stay && <Button variant="quiet" onClick={() => traveler.attachExperience(draft.id)}>Remove experience</Button>}</div>}
        {draft.stay && !activity && traveler.publicExperiences.length > 0 && (!addOn ? <Button variant="secondary" onClick={() => setAddOn(true)}>Add a local experience</Button> : <form className="space-y-3 rounded-xl border border-line p-3" onSubmit={(event) => {
          event.preventDefault()
          const form = new FormData(event.currentTarget)
          if (traveler.attachExperience(draft.id, { experienceId: formValue(form, 'experience'), day: formValue(form, 'day'), guests: Number(formValue(form, 'people')) })) { setAddOn(false); setError('') }
          else setError('Choose a date during your stay and a group size within the experience and stay limits.')
        }}>
          <Field id="addon-experience" label="Experience"><select id="addon-experience" name="experience" className={`${selectStyle} w-full`}>{traveler.publicExperiences.map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}</select></Field>
          <Field id="addon-date" label="Date"><Input id="addon-date" name="day" type="date" required min={draft.stay.start} max={draft.stay.end} defaultValue={draft.stay.start} /></Field>
          <Field id="addon-guests" label="Participants"><Input id="addon-guests" name="people" type="number" required min={1} max={draft.stay.guests} defaultValue={1} /></Field>
          {error && <ErrorState>{error}</ErrorState>}
          <div className={actions}><Button type="submit">Add to checkout</Button><Button variant="quiet" onClick={() => { setAddOn(false); setError('') }}>Close</Button></div>
        </form>)}
        <dl className="space-y-2 border-t border-line pt-3 text-sm">
          {draft.stay && property && <div className="flex justify-between gap-3"><dt>Stay · {nightsBetween(draft.stay.start, draft.stay.end)} nights</dt><dd>{money(amount, demo.currency, 2)}</dd></div>}
          {activity && <div className="flex justify-between gap-3"><dt>{money(activity.usd, demo.currency, 2)} × {draft.experience?.guests} participants</dt><dd>{money(activityAmount, demo.currency, 2)}</dd></div>}
          <div className="flex justify-between gap-3"><dt>{serviceFeeLabel}</dt><dd>{bookingConfig.serviceFee === null ? 'Not included' : money(bookingConfig.serviceFee, demo.currency, 2)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-line pt-3 text-base font-bold"><dt>Total ({demo.currency})</dt><dd>{money(priceTotal(amount + activityAmount), demo.currency, 2)}</dd></div>
        </dl>
      </aside>
    </div>
  </TravelerPage>
}

export function RequestForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const [start, setStart] = useState(params.get('in') ?? dateKey())
  const [end, setEnd] = useState(params.get('out') ?? addDays(dateKey(), 2))
  const [error, setError] = useState('')
  const traveler = useTraveler()
  const { currency } = useDemo()
  const navigate = useNavigate()
  const property = traveler.published.find((item) => item.id === id && item.bookingMode === 'request')
  if (!property) return <TravelerPage title="Stay not found" description="This stay doesn’t accept booking requests."><Link className={linkButton} to="/workspace/stays">Explore stays</Link></TravelerPage>
  const stay = property
  const allowed = (params.get('rooms') ?? '').split(',').filter((room) => stay.rooms.some((item) => item.id === room))
  const selection = stay.whole && (params.get('rooms') === 'whole' || !stay.rooms.length) ? ['whole'] : allowed.length ? [...new Set(allowed)] : [stay.rooms[0].id]
  const option = selectionInfo(stay, selection)
  const estimate = priceTotal(staySubtotal(stay, selection, start, end))
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const requestId = traveler.sendRequest({ propertyId: stay.id, start: formValue(data, 'start'), end: formValue(data, 'end'), guests: Number(formValue(data, 'guests')), selection }, formValue(data, 'message'))
    if (requestId) navigate(`/requests/${requestId}`, { replace: true })
    else setError('Check your dates, guest count and message. Your selected rooms must still be available.')
  }
  return <TravelerPage title="Request to book" description={`Ask ${stay.host} about staying at ${stay.name}. No payment is taken unless the host approves and you complete checkout.`} eyebrow="Host approval required" back={{ to: `/stays/${stay.id}`, label: 'Back to stay' }}>
    <form className={`${panel} max-w-2xl space-y-4`} onSubmit={submit}>
      <h2 className={sectionTitle}>{option.name}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="request-start" label="Check-in"><Input id="request-start" name="start" type="date" required min={dateKey()} value={start} onChange={(event) => setStart(event.target.value)} /></Field>
        <Field id="request-end" label="Check-out"><Input id="request-end" name="end" type="date" required min={start && start >= dateKey() ? addDays(start, 1) : addDays(dateKey(), 1)} value={end} onChange={(event) => setEnd(event.target.value)} /></Field>
      </div>
      <Field id="request-guests" label="Guests"><Input id="request-guests" name="guests" type="number" required min={1} max={option.guests} defaultValue={Math.min(option.guests, Number(params.get('guests')) || 1)} /></Field>
      <Field id="request-message" label={`Message ${stay.host}`}><TextArea id="request-message" name="message" maxLength={2000} required placeholder="Tell your host a little about your trip." /></Field>
      <p className="border-t border-line pt-3 text-sm text-muted">Estimated total <strong className="ml-1 text-ink">{money(estimate, currency, 2)} {currency}</strong></p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button type="submit">Send booking request <Icon name="arrow" className="size-4" /></Button>
    </form>
  </TravelerPage>
}

export function RequestDetail() {
  const { id } = useParams()
  const traveler = useTraveler()
  const { currency } = useDemo()
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const request = traveler.requests.find((item) => item.id === id)
  if (!request) return <TravelerPage title="Request not found" description="This request may have expired or the link may be out of date." back={backBookings} />
  const property = traveler.propertyById(request.propertyId)
  if (!property) return <TravelerPage title="Stay unavailable" description="This stay is no longer available." back={backBookings}><Link className={linkButton} to="/workspace/stays">Explore stays</Link></TravelerPage>
  const available = traveler.checkAvailability(request)
  const editTo = `/stays/${property.id}?${new URLSearchParams({ in: request.start, out: request.end, guests: String(request.guests), rooms: request.selection.join(',') })}`
  const total = priceTotal(staySubtotal(property, request.selection, request.start, request.end))
  const explanations = { Pending: 'Your request is waiting for the host. The dates aren’t held and no payment has been taken.', Approved: 'Your host approved the request. Pay to confirm, subject to availability.', Declined: 'Your host declined the request. No booking was made or payment taken.', Expired: 'The response or payment window closed. No booking was made or payment taken.', Booked: 'You completed payment and confirmed your stay.' }
  return <TravelerPage title={`Request ${request.status.toLowerCase()}`} description={explanations[request.status]} back={{ to: '/workspace/trips?tab=requests', label: 'Back to requests' }}>
    <div className={`${panel} max-w-2xl space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className={sectionTitle}>{property.name}</h2><StatusBadge status={request.status} /></div>
      <StayFacts stay={request} />
      {request.status !== 'Booked' && <p className={detailText}>Current estimate <strong className="text-ink">{money(total, currency, 2)} {currency}</strong></p>}
      <div className="rounded-xl bg-icon p-4 text-sm"><p className="font-bold">Message to {property.host}</p><p className="mt-2 wrap-break-word whitespace-pre-wrap">{request.message}</p></div>
      {traveler.messages.filter((item) => item.requestId === request.id).map((item) => <div key={item.id} className="rounded-xl border border-line p-4 text-sm"><p className="font-bold">Host reply · {timestamp(item.at)}</p><p className="mt-2 wrap-break-word whitespace-pre-wrap">{item.text}</p></div>)}
      {(request.status === 'Pending' || request.status === 'Approved') && <p className={detailText}>{request.status === 'Pending' ? 'Host response due' : 'Pay by'} {timestamp(request.expires)}.</p>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {request.status === 'Approved' && (available ? <Button onClick={() => { const checkout = traveler.createDraft(undefined, undefined, request.id); if (checkout) navigate(`/checkout/${checkout}`); else setError('These dates are no longer available. Choose another date range.') }}>Proceed to payment <Icon name="arrow" className="size-4" /></Button> : <div className="space-y-2"><p role="status" className="text-sm text-red-700">These dates are no longer available. No payment has been taken.</p><Link className={linkButton} to={editTo}>Choose other dates</Link></div>)}
      {request.status === 'Booked' && request.bookingId && <Link className={primaryLink} to={`/bookings/${request.bookingId}`}>View booking</Link>}
      {(request.status === 'Expired' || request.status === 'Declined') && <Link className={linkButton} to="/workspace/stays">Find another stay</Link>}
    </div>
  </TravelerPage>
}
