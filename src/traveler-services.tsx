import { useState } from 'react'
import BrandMark from './brand-mark'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { ExperienceActions } from './experience-actions'
import { dateKey, dateLabel, districts, money, nightsBetween, selectionInfo } from './traveler-data'
import { linkButton, StayPhoto } from './traveler-discover'
import { actions, detailText, formValue, MessageTime, panel, primaryLink, sectionTitle, TextArea, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Input, Modal, Note, Password, selectStyle, StatusBadge } from './ui'

export function MessagesPage() {
  const { id } = useParams()
  const traveler = useTraveler()
  const [error, setError] = useState('')
  const property = traveler.propertyById(id)
  const list = traveler.catalog.filter((item) => item.id === id || traveler.conversations.includes(item.id)).sort((a, b) => {
    const latest = (propertyId: string) => traveler.messages.filter((message) => message.propertyId === propertyId).at(-1)?.at ?? 0
    return latest(b.id) - latest(a.id)
  })
  const chat = traveler.messages.filter((item) => item.propertyId === id)
  return <TravelerPage title="Messages" description="Ask a host a question before you book, or keep in touch about an existing stay.">
    <div className="grid items-start gap-4 md:grid-cols-[280px_1fr]">
      <aside className={`${panel} space-y-2`}><h2 className={sectionTitle}>Conversations</h2>
        {list.length ? list.map((item) => {
          const last = traveler.messages.filter((message) => message.propertyId === item.id).at(-1)
          return <Link key={item.id} to={`/messages/${item.id}`} aria-current={id === item.id ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl p-2.5 hover:bg-icon ${id === item.id ? 'bg-icon ring-1 ring-inset ring-line' : ''}`}><span className="grid size-9 shrink-0 place-items-center rounded-full bg-white text-sm font-bold ring-1 ring-line">{item.host[0]}</span><span className="min-w-0"><strong className="block text-sm">{item.host}</strong><span className="block truncate text-sm text-muted">{last ? last.text : item.name}</span></span></Link>
        }) : <p className={detailText}>Start a conversation from a property page.</p>}
      </aside>
      {property ? <section className={`${panel} space-y-4`} aria-label={`Conversation with ${property.host}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3"><div><h2 className={sectionTitle}>{property.host}</h2><p className={detailText}>{property.name}</p></div><Link className={linkButton} to={`/stays/${property.id}`} target="_blank" rel="noopener noreferrer">View stay</Link></div>
        <div role="log" aria-label="Chat messages" className="max-h-96 min-h-36 space-y-3 overflow-y-auto rounded-lg p-1">
          {chat.length ? chat.map((item) => <div key={item.id} className={`flex ${item.from === 'you' ? 'justify-end' : ''}`}><div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm ${item.from === 'you' ? 'bg-accent text-on-accent' : 'bg-icon'}`}><p className="font-bold">{item.from === 'you' ? 'You' : property.host}</p><p className="my-1 wrap-break-word whitespace-pre-wrap">{item.text}</p><MessageTime value={item.at} outgoing={item.from === 'you'} /></div></div>) : <p className={detailText}>No messages yet. Say hello to {property.host}.</p>}
        </div>
        <form key={property.id} className="space-y-3" onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const text = formValue(new FormData(form), 'message')
          if (text && traveler.sendMessage(property.id, text)) { setError(''); form.reset(); form.querySelector('textarea')?.focus() }
          else setError(text ? 'This message could not be sent. Check the conversation and try again.' : 'Write a message before sending.')
        }}>
          <Field id="chat-message" label="Your message"><TextArea id="chat-message" name="message" rows={2} maxLength={2000} required placeholder={`Write to ${property.host}…`} /></Field>
          {error && <ErrorState>{error}</ErrorState>}
          <div className={actions}><Button type="submit">Send message <Icon name="arrow" className="size-4" /></Button></div>
        </form>
      </section> : <div><EmptyState title={id ? 'Conversation not found' : 'Choose a conversation'}>Open a chat from the list or message a host from a stay page.</EmptyState><Link className={`${linkButton} mt-3`} to="/workspace/stays">Explore stays</Link></div>}
    </div>
  </TravelerPage>
}

export function PaymentsPage() {
  const { transactions } = useTraveler()
  return <TravelerPage title="Payments" description="View your payments, refunds and receipts.">
    {transactions.length ? <ul className="divide-y divide-line rounded-2xl border border-line bg-white shadow-sm">{transactions.map((item) => <li key={item.id} className="grid gap-2 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:px-6">
      <div className="min-w-0"><Link to={`/payments/${item.id}`} className="font-bold hover:underline">{item.title}</Link><time className={detailText} dateTime={new Date(item.at).toISOString()}>{timestamp(item.at)}</time></div>
      <div className="flex flex-wrap items-center gap-3 sm:justify-end"><StatusBadge status={item.status} /><span className="text-sm font-bold">{money(item.total, item.currency, 2)} {item.currency}</span><Link className={linkButton} to={`/payments/${item.id}`}>Details <Icon name="arrow" className="size-4" /></Link></div>
    </li>)}</ul> : <EmptyState title="No payments yet">Payment attempts and refunds will appear here.</EmptyState>}
  </TravelerPage>
}

export function PaymentDetail() {
  const { id } = useParams()
  const traveler = useTraveler()
  const payment = traveler.transactions.find((item) => item.id === id)
  if (!payment) return <TravelerPage title="Payment not found" description="This payment is unavailable or the link may have changed." back={{ to: '/workspace/payments', label: 'Payment history' }} />
  const amount = (value: number) => `${money(value, payment.currency, 2)} ${payment.currency}`
  const trip = traveler.myTrips.find((item) => item.id === payment.bookingId || item.id === payment.id)
  const draft = traveler.drafts.find((item) => item.id === payment.checkoutId)
  const stay = trip ?? draft?.stay
  const property = stay ? traveler.propertyById(stay.propertyId) : undefined
  const experienceChoice = draft?.experience
  const experience = experienceChoice ? traveler.experienceById(experienceChoice.experienceId) : undefined
  const unitName = property && stay ? selectionInfo(property, stay.selection).name : ''
  const receiptNumber = `AV-${payment.id.slice(0, 8).toUpperCase()}`
  const title = payment.status === 'Refunded' ? 'Refund details' : payment.status === 'Succeeded' ? 'Payment receipt' : 'Payment details'
  const priceSubtotal = payment.subtotal ?? Math.max(0, payment.total - (payment.fee ?? 0))
  return <TravelerPage title={title} description={payment.title || 'Air Visitor booking'} eyebrow="Payment history" back={{ to: '/workspace/payments', label: 'Payment history' }} headerActions={
    <Button variant="secondary" className="receipt-no-print" onClick={() => window.print()}><Icon name="printer" className="size-4" /> Print receipt</Button>
  }>
    <article className="receipt-print-area mx-auto max-w-4xl overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-line px-5 py-5 sm:px-8">
        <div className="flex items-center gap-3"><BrandMark /><div><p className="text-lg font-semibold tracking-tight text-accent">Air Visitor</p><p className="text-xs text-muted">Southern Sri Lanka stays & experiences</p></div></div>
        <div className="text-left sm:text-right"><p className="text-sm font-semibold text-accent">{payment.status === 'Refunded' ? 'Refund record' : 'Payment receipt'}</p><p className="mt-1 text-xs text-muted">Receipt no. <span className="font-medium text-ink">{receiptNumber}</span></p><p className="mt-0.5 text-xs text-muted">Payment ref. <span className="font-medium text-ink">{payment.id}</span></p></div>
      </header>

      <section className="receipt-section border-b border-line px-5 py-5 sm:px-8" aria-label="Booking details">
        <div className="flex flex-wrap items-start gap-4">
          {property && <StayPhoto photo={property.photos[0]} className="h-24 !w-32 shrink-0 rounded-xl sm:h-28 sm:!w-40" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold tracking-tight text-accent">{property?.name ?? experience?.title ?? payment.title ?? 'Air Visitor booking'}</h2><StatusBadge status={payment.status} /></div>
            {property && <p className="mt-1 text-sm text-muted">{property.town}, {property.district}, Sri Lanka</p>}
            {experience && <p className="mt-1 text-sm text-muted">Experience · {experience.town}, {experience.district}</p>}
            {(trip?.id || payment.bookingId) && <p className="mt-2 text-xs text-muted">Booking reference <span className="font-medium text-ink">{trip?.id ?? payment.bookingId}</span></p>}
          </div>
        </div>
        {stay && <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-icon/60 p-4 text-sm sm:grid-cols-4">
          <div><dt className="text-xs text-muted">Check-in</dt><dd className="mt-1 font-semibold">{dateLabel(stay.start)}</dd><dd className="text-xs text-muted">After 2:00 PM</dd></div>
          <div><dt className="text-xs text-muted">Check-out</dt><dd className="mt-1 font-semibold">{dateLabel(stay.end)}</dd><dd className="text-xs text-muted">By 11:00 AM</dd></div>
          <div><dt className="text-xs text-muted">Guests</dt><dd className="mt-1 font-semibold">{stay.guests} {stay.guests === 1 ? 'guest' : 'guests'}</dd><dd className="text-xs text-muted">{stay.selection.length} {stay.selection.length === 1 ? 'unit' : 'units'}</dd></div>
          <div><dt className="text-xs text-muted">Stay length</dt><dd className="mt-1 font-semibold">{nightsBetween(stay.start, stay.end)} {nightsBetween(stay.start, stay.end) === 1 ? 'night' : 'nights'}</dd><dd className="truncate text-xs text-muted" title={unitName}>{unitName}</dd></div>
        </dl>}
        {experienceChoice && <p className="mt-4 text-sm text-muted">Experience date: <span className="font-medium text-ink">{dateLabel(experienceChoice.day)}</span> · {experienceChoice.guests} {experienceChoice.guests === 1 ? 'participant' : 'participants'}</p>}
      </section>

      <section className="receipt-section px-5 py-5 sm:px-8" aria-labelledby="receipt-price-title">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[11px] font-semibold tracking-[.16em] text-muted uppercase">Price</p><h2 id="receipt-price-title" className="mt-1 text-lg font-semibold tracking-tight text-accent">Your price summary</h2><p className="mt-1 text-xs text-muted">Final total recorded at checkout.</p></div><p className="text-xs text-muted">{timestamp(payment.at)}</p></div>
        <div className="overflow-hidden rounded-xl border border-line">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-icon/60 px-4 py-4 sm:px-5"><div><p className="font-semibold">{payment.status === 'Refunded' ? 'Refund total' : 'Total paid'}</p><p className="mt-0.5 text-xs text-muted">{payment.status === 'Succeeded' ? 'Payment completed' : payment.status}</p></div><p className="text-xl font-semibold tabular-nums text-accent">{amount(payment.total)}</p></div>
          <dl className="space-y-3 px-4 py-4 text-sm sm:px-5">
            <div className="flex justify-between gap-4"><dt className="text-muted">{property && experience ? 'Stay and experience subtotal' : property ? `Stay${stay ? ` · ${nightsBetween(stay.start, stay.end)} ${nightsBetween(stay.start, stay.end) === 1 ? 'night' : 'nights'}` : ''}` : experience ? 'Experience tickets' : 'Subtotal'}</dt><dd className="shrink-0 tabular-nums">{amount(priceSubtotal)}</dd></div>
            {payment.fee !== undefined && <div className="flex justify-between gap-4"><dt className="text-muted">Service fee</dt><dd className="shrink-0 tabular-nums">{amount(payment.fee)}</dd></div>}
            <div className="flex justify-between gap-4 border-t border-line pt-3 font-semibold"><dt>{payment.status === 'Refunded' ? 'Refund amount' : 'Total'}</dt><dd className="shrink-0 tabular-nums">{amount(payment.total)}</dd></div>
          </dl>
        </div>
      </section>

      <section className="receipt-section grid gap-x-8 gap-y-7 border-t border-line px-5 py-6 text-sm sm:grid-cols-2 sm:px-8">
        <div><h2 className="font-semibold text-accent">Payment information</h2><dl className="mt-2 space-y-1.5 text-muted"><div className="flex justify-between gap-3"><dt>Status</dt><dd className="text-right font-medium text-ink">{payment.status}</dd></div><div className="flex justify-between gap-3"><dt>Payment method</dt><dd className="text-right font-medium text-ink">Credit or debit card · preview</dd></div><div className="flex justify-between gap-3"><dt>Currency</dt><dd className="text-right font-medium text-ink">{payment.currency}</dd></div></dl></div>
        <div><h2 className="font-semibold text-accent">Currency & exchange rate information</h2><p className="mt-2 leading-relaxed text-muted">Amounts are shown in {payment.currency} as recorded at checkout. Your card issuer may apply its own exchange rate or foreign transaction fee.</p></div>
        <div className="sm:col-span-2"><h2 className="font-semibold text-accent">Additional information</h2><p className="mt-2 leading-relaxed text-muted">Keep this receipt with your booking details. For help with this payment, contact your host or report a problem from the booking page.</p><p className="mt-2 text-xs text-muted">Air Visitor · Southern Province, Sri Lanka</p></div>
      </section>
      <footer className="receipt-no-print flex flex-wrap gap-2 border-t border-line bg-white px-5 py-4 sm:px-8">
        {payment.bookingId && <Link className={linkButton} to={`/bookings/${payment.bookingId}`}>View booking</Link>}
        {payment.checkoutId && (payment.status === 'Pending' || payment.status === 'Failed') && <Link className={linkButton} to={`/checkout/${payment.checkoutId}`}>Return to checkout</Link>}
        {payment.refundOf && <Link className={linkButton} to={`/payments/${payment.refundOf}`}>Original payment</Link>}
      </footer>
    </article>
  </TravelerPage>
}

export function NotificationsPage() {
  const { notices, markNotices, incomingInvites } = useTraveler()
  const demo = useDemo()
  const waiting = incomingInvites.some((invite) => invite.status === 'Pending')
  const unread = notices.filter((item) => !item.read).length
  return <TravelerPage title="Notifications" description="Booking updates, payment results, reminders, and host messages.">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className={detailText} role="status">{unread} unread {unread === 1 ? 'update' : 'updates'}</p><Button variant="secondary" disabled={!unread} onClick={markNotices}>Mark all as read</Button></div>
    {waiting && <div className={`${panel} mb-3 space-y-3`}><StatusBadge status="New invitation" /><h2 className={sectionTitle}>Co-host invitations</h2><p className={detailText}>Review which properties and permissions were shared with you.</p><Link to="/workspace/invitations" className={linkButton}>Review invitations</Link></div>}
    {notices.length ? <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line shadow-sm">{notices.map((item) => <li key={item.id}><Link to={item.to} onClick={() => demo.setMode('Traveler')} className={`flex min-h-11 items-start gap-3 p-4 hover:bg-icon focus-visible:outline-offset-[-3px] sm:p-5 ${item.read ? 'bg-white' : 'bg-icon/55'}`}><span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white"><Icon name="bell" className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="font-bold">{item.title}</p>{!item.read && <StatusBadge status="Unread" />}</div><p className={`mt-1 ${detailText}`}>{item.text}</p><time dateTime={new Date(item.at).toISOString()} className={detailText}>{timestamp(item.at)}</time></div><Icon name="arrow" className="mt-2 size-4 shrink-0" /></Link></li>)}</ul> : !waiting && <EmptyState title="You’re all caught up">New updates will appear here.</EmptyState>}
  </TravelerPage>
}

export function ProfilePage() {
  const demo = useDemo()
  const [confirm, setConfirm] = useState(false)
  const [profileError, setProfileError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const account = demo.account
  if (!account) return null
  return <TravelerPage title="Profile and settings" description="Manage your personal information, password, and preferences." eyebrow="Your Air Visitor account">
    <div className="grid items-start gap-4 md:grid-cols-2">
      <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Personal information</h2>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          if (!demo.updateProfile(formValue(data, 'name'), formValue(data, 'phone'))) return setProfileError('Enter your name and a valid mobile number.')
          setProfileError(''); demo.setToast('Profile updated.')
        }}>
          <Field id="profile-name" label="Full name"><Input id="profile-name" name="name" defaultValue={account.name} required maxLength={80} /></Field>
          <Field id="profile-phone" label="Mobile number"><Input id="profile-phone" type="tel" name="phone" defaultValue={account.phone} required /></Field>
          <Field id="profile-email" label="Sign-in email (read only)"><Input id="profile-email" value={account.email} readOnly /></Field>
          {profileError && <ErrorState>{profileError}</ErrorState>}<Button type="submit">Save profile</Button>
        </form>
      </section>
      <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Change password</h2>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault()
          const form = event.currentTarget
          const data = new FormData(form)
          const next = String(data.get('new-password'))
          if (next !== data.get('confirm-password')) return setPasswordError('The new passwords don’t match.')
          if (!demo.changePassword(String(data.get('current-password')), next)) return setPasswordError('Check your current password and choose at least 8 characters.')
          setPasswordError(''); form.reset(); demo.setToast('Password updated.')
        }}>
          <Password name="current-password" label="Current password" /><Password name="new-password" label="New password" minLength={8} /><Password name="confirm-password" label="Confirm new password" minLength={8} />
          {passwordError && <ErrorState>{passwordError}</ErrorState>}<Button type="submit">Update password</Button>
        </form>
      </section>
      <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Preferences and verification</h2>
        <Field id="profile-currency" label="Preferred currency"><select id="profile-currency" className={`${selectStyle} w-full`} value={demo.currency} onChange={(event) => demo.setCurrency(event.target.value === 'EUR' ? 'EUR' : 'USD')}><option>USD</option><option>EUR</option></select></Field>
        <div className="flex flex-wrap items-center justify-between gap-2"><StatusBadge status={account.verification} /><Link className={linkButton} to="/verify">View verification</Link></div>
      </section>
      <section className={`${panel} space-y-3`}><h2 className={sectionTitle}>Account deletion</h2><p className={detailText}>Request permanent deletion of your account and personal information.</p>
        {account.deletionRequested || account.deletionReviewedAt ? <div className="space-y-2"><StatusBadge status={account.deletionRequested ? 'Pending review' : 'Reviewed'} />
          {account.deletionRequestedAt && <p className={detailText}>Requested {timestamp(account.deletionRequestedAt)}</p>}
          {account.deletionReviewedAt && <p className={detailText}>Reviewed {timestamp(account.deletionReviewedAt)}. Contact your administrator for the outcome.</p>}
        </div> : <Button variant="secondary" onClick={() => setConfirm(true)}>Request account deletion</Button>}
      </section>
    </div>
    {confirm && <Modal title="Request account deletion?" onClose={() => setConfirm(false)}><div className="space-y-4"><p className={detailText}>Your request will be reviewed before any account data is deleted.</p><div className={actions}><Button variant="secondary" onClick={() => setConfirm(false)}>Keep account</Button><Button onClick={() => { demo.requestDeletion(); setConfirm(false); demo.setToast('Your deletion request has been submitted.') }}>Confirm request</Button></div></div></Modal>}
  </TravelerPage>
}

export function ExperiencesPage() {
  const [district, setDistrict] = useState('')
  const [params] = useSearchParams()
  const { currency } = useDemo()
  const traveler = useTraveler()
  const stay = traveler.myTrips.find((trip) => trip.id === params.get('stay') && !trip.cancelled && trip.end > dateKey())
  const listed = traveler.publicExperiences.filter((item) => !district || item.district === district)
  return <TravelerPage title="Experiences in the south" description="See a familiar place differently with a local guide. Book on its own or add it to a stay." eyebrow="Explore beyond your stay" back={stay ? { to: `/bookings/${stay.id}`, label: 'Back to stay booking' } : undefined}>
    {stay && <div className="mb-4"><Note>Choose an experience to add to your stay at {traveler.propertyById(stay.propertyId)?.name}.</Note></div>}
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"><div className={actions} aria-label="Filter experiences by district">{['', ...districts].map((item) => <Button key={item} variant={district === item ? 'primary' : 'secondary'} className="!rounded-full" aria-pressed={district === item} onClick={() => setDistrict(item)}>{item || 'All districts'}</Button>)}</div><p className={detailText} role="status">{listed.length} {listed.length === 1 ? 'experience' : 'experiences'}</p></div>
    {!listed.length && <EmptyState title="No experiences in this district">Try another district or check back later.</EmptyState>}
    <div className="grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {listed.map((item) => {
        const href = `/experiences/${item.id}${stay ? `?stay=${stay.id}` : ''}`
        return <article key={item.id} className="overflow-hidden rounded-2xl border border-line shadow-sm">
          <Link to={href} target="_blank" rel="noopener noreferrer" aria-label={`View ${item.title} in a new tab`} className="relative block focus-visible:!outline-offset-[-4px]"><StayPhoto photo={item.photo} className="aspect-[1.5] object-[center_48%]" /><span className="absolute top-3 left-3 rounded-full bg-white px-3 py-1.5 text-xs font-bold">{item.kind}</span></Link>
          <div className="space-y-3 p-4 sm:p-5"><p className={`${detailText} flex items-center gap-2`}><Icon name="pin" className="size-4" />{item.town}, {item.district} · {item.duration}</p><h2 className={sectionTitle}><Link className="hover:underline" to={href} target="_blank" rel="noopener noreferrer">{item.title}</Link></h2><p className={detailText}>{item.description}</p><div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3"><p className="text-sm">{item.ticketing === 'free' ? <strong className="text-base text-accent">Free</strong> : <><strong className="text-base">{money(item.usd, currency)}</strong> / ticket</>}</p><Link className={linkButton} to={href} target="_blank" rel="noopener noreferrer">View experience <Icon name="arrow" className="size-4" /></Link></div></div>
        </article>
      })}
    </div>
  </TravelerPage>
}

export function ExperienceDetail({ hostPreview = false }: { hostPreview?: boolean }) {
  const { id } = useParams()
  const [params] = useSearchParams()
  const traveler = useTraveler()
  const { currency } = useDemo()
  const navigate = useNavigate()
  const [linked, setLinked] = useState(params.get('stay') ?? '')
  const [error, setError] = useState('')
  const upcoming = traveler.myTrips.filter((trip) => !trip.cancelled && trip.end > dateKey())
  const trip = upcoming.find((entry) => entry.id === linked)
  const item = (hostPreview ? traveler.hostExperiences : traveler.publicExperiences).find((entry) => entry.id === id)
  if (!item) return hostPreview
    ? <TravelerPage title="Experience unavailable" description="This experience isn’t available in your workspace."><Link to="/workspace/host-experiences" className={linkButton}>Back to experiences</Link></TravelerPage>
    : <TravelerPage title="Experience unavailable" description="This experience isn’t accepting new bookings. Existing reservations are still in My bookings."><Link to="/workspace/experiences" className={linkButton}>Browse experiences</Link></TravelerPage>
  const min = trip && trip.start > dateKey() ? trip.start : dateKey()
  const participantMax = item.max === null ? trip?.guests : Math.min(item.max, trip?.guests ?? Infinity)
  return <TravelerPage title={item.title || 'Untitled experience'} description={`${item.town}, ${item.district} · ${item.duration} · Hosted by ${item.host}`} eyebrow={`${item.kind} · Southern Province`} headerActions={hostPreview ? <ExperienceActions item={item} detail /> : undefined} back={{ to: hostPreview ? '/workspace/host-experiences' : `/workspace/experiences${params.get('stay') ? `?stay=${params.get('stay')}` : ''}`, label: 'Back to experiences' }}>
    <div className="grid items-start gap-5 md:grid-cols-[1.25fr_1fr]">
      <article className="overflow-hidden rounded-2xl border border-line shadow-sm"><StayPhoto key={item.id} photo={item.photo} className="aspect-[1.4] object-[center_45%]" /><div className="space-y-3 p-5"><h2 className={sectionTitle}>What you’ll do</h2><p className={detailText}>{item.description}</p><p className={detailText}>{item.max === null ? 'No participant limit' : `Up to ${item.max} participants`}</p></div></article>
      <form className={`${panel} space-y-4`} onSubmit={(event) => {
        event.preventDefault()
        if (hostPreview) return
        const data = new FormData(event.currentTarget)
        const choice = { experienceId: item.id, day: formValue(data, 'day'), guests: Number(formValue(data, 'guests')), tripId: trip?.id }
        if (!traveler.validExperience(choice)) return setError('Choose a valid date and group size. For a linked stay, the experience must fall within your booking dates.')
        if (item.ticketing === 'free') {
          if (!traveler.reserveFreeExperience(choice, currency)) return setError('This spot could not be reserved. Check the date and group size, then try again.')
          navigate('/workspace/trips')
          return
        }
        const checkout = traveler.createDraft(undefined, choice)
        if (checkout) navigate(`/checkout/${checkout}`)
      }}>
        <fieldset disabled={hostPreview} className="space-y-4"><legend className="sr-only">Experience booking</legend>
        <h2 className={sectionTitle}>{item.ticketing === 'free' ? 'Reserve a spot' : 'Book this experience'}</h2><p className={detailText}>{item.ticketing === 'free' ? <strong className="text-lg text-accent">Free</strong> : <><strong className="text-lg text-ink">{money(item.usd, currency)}</strong> / ticket</>}</p>
        <Field id="experience-stay" label="Booking type"><select id="experience-stay" className={`${selectStyle} w-full`} value={trip?.id ?? ''} onChange={(event) => { setLinked(event.target.value); setError('') }}><option value="">Book on its own</option>{upcoming.map((entry) => <option key={entry.id} value={entry.id}>Add to {traveler.propertyById(entry.propertyId)?.name} · {dateLabel(entry.start)}</option>)}</select></Field>
        <Field id="experience-date" label="Date"><Input key={trip?.id ?? 'standalone'} id="experience-date" name="day" type="date" min={min} max={trip?.end} defaultValue={min} required /></Field>
        <Field id="experience-guests" label="Participants"><Input id="experience-guests" name="guests" type="number" min={1} {...(participantMax === undefined ? {} : { max: participantMax })} defaultValue={1} required /></Field>
        {error && <ErrorState>{error}</ErrorState>}<Button type="submit" className="w-full">{item.ticketing === 'free' ? 'Reserve a spot' : 'Continue to checkout'} <Icon name="arrow" className="size-4" /></Button>
        </fieldset>
      </form>
    </div>
  </TravelerPage>
}
