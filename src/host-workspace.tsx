import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { calendarPath, editListingPath, newListingPath, unitRows, type HostListing } from './host-data'
import { managementTools } from './host-operations'
import { StayFacts } from './checkout-pages'
import { addDays, dateKey, dateLabel, money, propertyRating, type Trip } from './traveler-data'
import { linkButton, StayPhoto, TravelIcon } from './traveler-discover'
import { actions, detailText, formValue, MessageTime, panel, primaryLink, sectionTitle, TextArea, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Modal, Note, StatusBadge } from './ui'

const iconAction = 'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm hover:bg-white'

function ListingActions({ listing, canEdit, canCalendar, detail = false, onRemove, onVisibility }: {
  listing: HostListing; canEdit: boolean; canCalendar: boolean; detail?: boolean; onRemove: () => void; onVisibility: (visible: boolean) => void
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const units = unitRows(listing.input)
  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])
  return <div className="flex items-center gap-1.5 text-ink">
    {canEdit && <Link to={editListingPath(listing.id)} target="_blank" rel="noopener noreferrer" aria-label="Edit listing" title="Edit listing" className={`${iconAction} listing-flow-action listing-edit-action border-accent bg-accent`}><Icon name="pencil" /></Link>}
    {canCalendar && listing.status !== 'Removed' && units.length > 0 ? <Link to={calendarPath(listing.id)} aria-label="Calendar" title="Calendar" className={iconAction}><Icon name="calendar" /></Link> : <button type="button" aria-label="Calendar" title="Add a booking option to manage dates" disabled className={`${iconAction} cursor-not-allowed opacity-40`}><Icon name="calendar" /></button>}
    {!detail && <Link to={`/workspace/listings/${listing.id}/view`} aria-label="View listing" title="View listing" className={iconAction}><Icon name="eye" /></Link>}
    {canEdit && listing.status !== 'Removed' ? <div ref={root} className="relative" onKeyDown={(event) => { if (event.key === 'Escape' && open) { event.stopPropagation(); setOpen(false); trigger.current?.focus() } }}>
      <button ref={trigger} type="button" aria-label="Listing options" title="Listing options" aria-expanded={open} className={iconAction} onClick={() => setOpen(!open)}><Icon name="info" /></button>
      {open && <div className="absolute top-full right-0 z-20 mt-2 w-36 rounded-xl border border-line bg-white p-1 shadow-lg" aria-label="Listing options">
        {listing.status === 'Published' && <button type="button" className="min-h-9 w-full cursor-pointer rounded-lg px-2.5 text-left text-xs text-ink hover:bg-icon" onClick={() => { setOpen(false); onVisibility(false) }}>Hide property</button>}
        {listing.status === 'Hidden' && <button type="button" className="min-h-9 w-full cursor-pointer rounded-lg px-2.5 text-left text-xs text-ink hover:bg-icon" onClick={() => { setOpen(false); onVisibility(true) }}>Show property</button>}
        <button type="button" className="min-h-9 w-full cursor-pointer rounded-lg px-2.5 text-left text-xs text-red-700 hover:bg-red-50" onClick={() => { setOpen(false); onRemove() }}>Remove listing</button>
      </div>}
    </div> : <button type="button" aria-label="Listing options" title="Listing options" disabled className={`${iconAction} cursor-not-allowed opacity-40`}><Icon name="info" /></button>}
  </div>
}

export function HostListingControls({ listing }: { listing: HostListing }) {
  const { can, removeListing, setListingVisibility } = useTraveler()
  const [removing, setRemoving] = useState(false)
  return <>
    <ListingActions listing={listing} canEdit={can(listing.id, 'Full Control')} canCalendar={can(listing.id, 'Block Calendar')} detail onRemove={() => setRemoving(true)} onVisibility={(visible) => setListingVisibility(listing.id, visible)} />
    {removing && <Modal title="Remove this listing?" onClose={() => setRemoving(false)}><div className="space-y-4"><Note>It will be removed from search. Existing reservations remain in place.</Note><div className={actions}><Button variant="secondary" onClick={() => setRemoving(false)}>Keep listing</Button><Button onClick={() => { removeListing(listing.id); setRemoving(false) }}>Remove listing</Button></div></div></Modal>}
  </>
}

export function HostListings() {
  const { mode, currency } = useDemo()
  const { managed, can, removeListing, setListingVisibility, reviews, propertyById } = useTraveler()
  const [filter, setFilter] = useState('All')
  const [removing, setRemoving] = useState<HostListing | null>(null)
  const shared = mode === 'Co-host'
  const visible = managed.filter((listing) => filter === 'All' || listing.status === filter)
  return <TravelerPage title={shared ? 'Shared properties' : 'My listings'} description={shared ? 'The properties you can help manage through an accepted invitation.' : 'Manage your properties, linked rooms, and listing status.'} eyebrow={`${mode} workspace`}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
      <div className={actions} aria-label="Filter listings">{(shared ? ['All'] : ['All', 'Published', 'Hidden', 'Draft', 'Removed']).map((status) => <Button key={status} className="!rounded-full" variant={status === filter ? 'primary' : 'secondary'} aria-pressed={filter === status} onClick={() => setFilter(status)}>{status} <span className="text-xs">({managed.filter((item) => status === 'All' || item.status === status).length})</span></Button>)}</div>
      {!shared && <div className={actions}><Link to="/workspace/property-management" className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-semibold">Manage properties</Link><Link to={newListingPath} target="_blank" rel="noopener noreferrer" className={primaryLink}>Create listing <Icon name="arrow" className="size-4" /></Link></div>}
    </div>
    {visible.length ? <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">{visible.map((listing) => {
      const property = propertyById(listing.id)
      const rates = [listing.input.whole?.usd, ...listing.input.rooms.map((room) => room.usd)].filter((rate): rate is number => typeof rate === 'number' && rate > 0)
      const nightlyRate = rates.length ? Math.min(...rates) : 0
      const listingType = listing.input.whole ? listing.input.rooms.length ? 'Entire property or private rooms' : 'Entire property' : 'Private or shared room'
      return <article key={listing.id} className="group relative min-w-0">
        <div className="relative rounded-2xl bg-icon"><Link to={`/workspace/listings/${listing.id}/view`} aria-label={`View ${listing.input.name || 'listing'}`} className="block rounded-2xl">{listing.input.photos[0] ? <StayPhoto key={listing.input.photos[0].src} photo={listing.input.photos[0]} className="aspect-square rounded-2xl" /> : <div className="grid aspect-square place-items-center rounded-2xl bg-icon text-sm font-medium text-muted">No cover photo yet</div>}</Link><div className="absolute top-2 left-2"><StatusBadge status={listing.status} /></div><div className="absolute top-2 right-2"><ListingActions listing={listing} canEdit={can(listing.id, 'Full Control')} canCalendar={can(listing.id, 'Block Calendar')}
            onRemove={() => setRemoving(listing)} onVisibility={(visible) => setListingVisibility(listing.id, visible)} /></div></div>
        <div className="pt-3">
          <div className="flex items-start justify-between gap-2 text-sm font-bold"><span className="min-w-0">{listing.input.town || listing.input.district ? [listing.input.town, listing.input.district].filter(Boolean).join(', ') : 'Location not set'}</span><span className="inline-flex shrink-0 items-center gap-1"><TravelIcon name="star" filled className="size-3.5" />{property ? propertyRating(property, reviews) : '—'}</span></div>
          <Link className="mt-0.5 inline-flex text-sm leading-snug text-muted underline-offset-4 hover:underline" to={`/workspace/listings/${listing.id}/view`}>{listing.input.name || 'Untitled listing'}</Link>
          <p className="text-sm leading-snug text-muted">{listingType}</p>
          {nightlyRate > 0 && <p className="mt-1.5 text-sm"><strong>{money(nightlyRate, currency)}</strong> <span className="text-muted">/ night</span></p>}
        </div>
      </article>
    })}</div> : <EmptyState title={shared ? 'No invited properties' : 'No listings in this view'}>{shared ? 'Accept a property invitation to start co-hosting.' : 'Create a listing or choose a different filter.'}</EmptyState>}
    {removing && <Modal title="Remove this listing?" onClose={() => setRemoving(null)}><div className="space-y-4"><Note>It will be removed from search. Existing reservations remain in place.</Note><div className={actions}><Button variant="secondary" onClick={() => setRemoving(null)}>Keep listing</Button><Button onClick={() => { removeListing(removing.id); setRemoving(null) }}>Remove listing</Button></div></div></Modal>}
  </TravelerPage>
}

const shortDay = (day: string) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', day: 'numeric', month: 'short' }).format(new Date(`${day}T00:00:00Z`))
const guestLabel = (owner: string) => owner ? owner.split('@')[0].replace(/[._-]/g, ' ') : 'Guest reservation'
const recentDay = () => addDays(dateKey(), -30)

function CheckInList({ trips }: { trips: Trip[] }) {
  const traveler = useTraveler()
  return trips.length ? <ul className="divide-y divide-line">{trips.map((trip) => <li className="flex min-w-0 items-start gap-3 py-3" key={trip.id}>
    <span className="grid min-h-11 min-w-14 shrink-0 place-items-center rounded-xl bg-icon px-2 text-sm font-bold">{shortDay(trip.start)}</span>
    <div className="min-w-0 flex-1"><p className="font-bold">{traveler.propertyById(trip.propertyId)?.name}</p><p className={detailText}>{guestLabel(trip.owner)} · {trip.guests} {trip.guests === 1 ? 'guest' : 'guests'}</p></div><StatusBadge status="Confirmed" />
  </li>)}</ul> : <p className={detailText}>No upcoming check-ins for these properties.</p>
}

export function HostDashboard() {
  const { mode, account, currency } = useDemo()
  const traveler = useTraveler()
  if (mode === 'Co-host') return <CoHostDashboard />
  const upcoming = traveler.hostTrips.filter((trip) => !trip.cancelled && trip.start >= dateKey()).sort((a, b) => a.start.localeCompare(b.start))
  const pending = traveler.hostRequests.filter((request) => request.status === 'Pending')
  const earnings = traveler.hostTrips.filter((trip) => trip.start >= recentDay()).reduce((sum, trip) => sum + trip.total - (trip.cancelled ? trip.refund ?? 0 : 0), 0)
  const stats = [
    { label: 'Upcoming check-ins', value: upcoming.length, icon: 'calendar', to: '/workspace/reservations', note: 'Confirmed arrivals' },
    { label: 'Pending requests', value: pending.length, icon: 'requests', to: '/workspace/reservations?tab=requests', note: 'Awaiting host response' },
    { label: 'Estimated earnings', value: money(earnings, currency, 2), icon: 'earnings', to: '/workspace/reservations?tab=earnings', note: 'Recent and upcoming · net of refunds' },
    { label: 'Unread messages', value: traveler.hostUnread.length, icon: 'messages', to: '/workspace/host-inbox', note: 'Guest messages to review' },
  ]
  const feature = traveler.managed.find((item) => item.input.whole && item.status === 'Published')
  return <TravelerPage title="Host dashboard" description="Track arrivals, respond to guests, and manage your properties in one place." eyebrow={`${mode} workspace · Southern Province`}>
    <section className="relative mb-5 grid overflow-hidden rounded-2xl border border-line bg-[#f1f7f6] sm:min-h-[310px] sm:grid-cols-[1.05fr_.95fr]">
      <div className="flex flex-col justify-center gap-5 p-5 sm:p-8 lg:p-10">
        <span className="inline-flex items-center gap-2 text-xs font-semibold tracking-[.08em] text-muted uppercase"><Icon name="home" className="size-4 text-accent" /> Hosting overview</span>
        <div><h2 className="text-[1.75rem] leading-tight font-semibold tracking-[-.04em] text-accent sm:text-[2rem]">Welcome, {account?.name.trim().split(/\s+/)[0]}.</h2><p className={`mt-2 max-w-md ${detailText}`}>Manage your listings, reservations, and guest messages.</p></div>
        <div className={actions}><Link to={newListingPath} target="_blank" rel="noopener noreferrer" className={primaryLink}>Create listing <Icon name="arrow" className="size-4" /></Link><Link to={feature ? calendarPath(feature.id) : '/workspace/calendar'} className={linkButton}>Open calendar</Link></div>
      </div>
      <div className="relative min-h-52 sm:min-h-[310px]"><StayPhoto photo={{ src: '/stays/dalawella-villa.webp', alt: 'A white villa with arched doors and a turquoise pool' }} className="absolute inset-0 size-full" /></div>
    </section>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stats.map((stat) => <Link key={stat.label} to={stat.to} className="group min-w-0 rounded-xl border border-line bg-white p-4 transition-colors hover:border-accent/45 sm:p-5">
      <div className="mb-4 flex items-center justify-between gap-2"><span className="grid size-9 place-items-center rounded-lg bg-icon text-accent">{stat.icon === 'calendar' ? <TravelIcon name="calendar" /> : <Icon name={stat.icon === 'messages' ? 'mail' : stat.icon === 'requests' ? 'check' : 'home'} />}</span><Icon name="arrow" className="size-4 text-muted transition-colors group-hover:text-accent" /></div><p className="text-[13px] font-medium text-muted">{stat.label}</p><p className="my-1 text-[1.65rem] leading-tight font-semibold tracking-tight text-accent">{stat.value}</p><p className="text-xs leading-relaxed text-muted">{stat.note}</p>
    </Link>)}</div>
    <div className="mt-5 grid items-start gap-4 lg:grid-cols-[1.3fr_1fr]">
      <section className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-5"><div className="mb-1 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-semibold tracking-tight text-accent sm:text-lg">Upcoming check-ins</h2><Link to="/workspace/reservations" className={linkButton}>View reservations</Link></div><CheckInList trips={upcoming.slice(0, 4)} /></section>
      <section className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-5"><h2 className="mb-3 text-base font-semibold tracking-tight text-accent sm:text-lg">Pending requests</h2>{pending.length ? <ul className="divide-y divide-line">{pending.slice(0, 3).map((request) => <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><div><p className="text-sm font-medium">{traveler.propertyById(request.propertyId)?.name}</p><p className={detailText}>{dateLabel(request.start)} · {guestLabel(request.owner)}</p></div><StatusBadge status={request.status} /></li>)}</ul> : <p className={detailText}>No requests are waiting for a response.</p>}<Link className={`${linkButton} mt-3`} to="/workspace/reservations?tab=requests">View requests</Link></section>
    </div>
  </TravelerPage>
}

function CoHostDashboard() {
  const traveler = useTraveler()
  return <TravelerPage title="Co-host dashboard" description="Manage only the properties and tools shared with you through an accepted invitation." eyebrow="Co-host workspace · Southern Province">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-icon p-4 sm:p-6"><div><h2 className={sectionTitle}>Invited properties</h2><p className={detailText}>{traveler.managed.length} with access · {traveler.incomingInvites.filter((invite) => invite.status === 'Pending').length} pending invitations</p></div><Link to="/workspace/invitations" className={linkButton}>Review invitations</Link></div>
    {traveler.managed.length ? <div className="grid gap-4 md:grid-cols-2">{traveler.managed.map((listing) => <article key={listing.id} className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      {listing.input.photos[0] && <StayPhoto photo={listing.input.photos[0]} className="aspect-[3.3]" />}
      <div className="space-y-4 p-4 sm:p-5"><div><p className={detailText}>{[listing.input.town, listing.input.district].filter(Boolean).join(', ')}</p><h2 className={`${sectionTitle} wrap-break-word`}>{traveler.propertyName(listing.id)}</h2></div>
        <div className={actions}>{[...new Set(traveler.incomingInvites.filter((invite) => invite.propertyId === listing.id && invite.status === 'Accepted').flatMap((invite) => invite.permissions))].map((permission) => <StatusBadge key={permission} status={permission} />)}</div>
        <div className={`${actions} border-t border-line pt-3`}>{managementTools.filter((tool) => traveler.can(listing.id, tool.permission)).map((tool) => <Link key={tool.id} className={linkButton} target={tool.id === 'listings' ? '_blank' : undefined} rel={tool.id === 'listings' ? 'noopener noreferrer' : undefined} to={tool.id === 'listings' ? editListingPath(listing.id) : `/workspace/${tool.id}?${new URLSearchParams({ listing: listing.id })}`}>{tool.id === 'listings' ? 'Edit listing' : tool.name}</Link>)}</div>
      </div>
    </article>)}</div> : <EmptyState title="No invited properties yet">Accept an invitation to unlock the tools shared by that host.</EmptyState>}
  </TravelerPage>
}

function RequestCard({ request }: { request: ReturnType<typeof useTraveler>['hostRequests'][number] }) {
  const traveler = useTraveler()
  const [reply, setReply] = useState(false)
  const [error, setError] = useState('')
  return <article className={`${panel} space-y-3`}>
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2 className={sectionTitle}>{traveler.propertyName(request.propertyId)}</h2><p className={`${detailText} capitalize`}>{guestLabel(request.owner)}</p></div><StatusBadge status={request.status} /></div>
    <StayFacts stay={request} /><p className="wrap-break-word whitespace-pre-wrap rounded-xl bg-icon p-3 text-sm">{request.message}</p>
    {traveler.hostRequestReplies.filter((item) => item.requestId === request.id).map((item) => <div key={item.id} className="rounded-xl border border-line p-3 text-sm"><p className="font-bold">Your reply · {timestamp(item.at)}</p><p className="mt-1 wrap-break-word whitespace-pre-wrap">{item.text}</p></div>)}
    {error && <ErrorState>{error}</ErrorState>}
    <div className={actions}>{request.status === 'Pending' && <><Button onClick={() => setError(traveler.resolveRequest(request.id, 'Approved', true))}>Approve request</Button><Button variant="secondary" onClick={() => setError(traveler.resolveRequest(request.id, 'Declined', true))}>Decline</Button></>}<Button variant="secondary" aria-expanded={reply} aria-controls={`reply-form-${request.id}`} onClick={() => setReply(!reply)}>Reply</Button></div>
    {reply && <form id={`reply-form-${request.id}`} className="space-y-3 border-t border-line pt-3" onSubmit={(event) => {
      event.preventDefault()
      const form = event.currentTarget
      const text = formValue(new FormData(form), 'reply')
      if (text && traveler.replyToRequest(request.id, text)) { setError(''); form.reset(); form.querySelector('textarea')?.focus() }
      else setError(text ? 'Your reply could not be sent. Check the request and try again.' : 'Write a reply before sending.')
    }}><Field id={`request-reply-${request.id}`} label="Reply to traveler"><TextArea id={`request-reply-${request.id}`} name="reply" rows={2} maxLength={2000} required /></Field><Button type="submit">Send reply</Button></form>}
  </article>
}

export function HostReservations() {
  const { mode, currency } = useDemo()
  const traveler = useTraveler()
  const [params, setParams] = useSearchParams()
  const property = params.get('listing')
  const tabs = mode === 'Host' ? ['Check-ins', 'All bookings', 'Requests', 'Earnings'] : ['Check-ins', 'All bookings', 'Requests']
  const tab = tabs.find((item) => item.toLowerCase() === params.get('tab')) ?? 'Check-ins'
  const trips = traveler.hostTrips.filter((trip) => !property || trip.propertyId === property)
  const requests = traveler.hostRequests.filter((request) => !property || request.propertyId === property)
  const upcoming = trips.filter((trip) => !trip.cancelled && trip.start >= dateKey()).sort((a, b) => a.start.localeCompare(b.start))
  const earningsTrips = trips.filter((trip) => trip.start >= recentDay())
  const net = (trip: Trip) => trip.total - (trip.cancelled ? trip.refund ?? 0 : 0)
  return <TravelerPage title="Bookings and requests" description={property ? `Bookings and requests for ${traveler.propertyName(property)}.` : 'See arrivals, review booking requests, and reply to travelers.'} eyebrow={`${mode} workspace`}>
    <div className={`${actions} mb-4`} aria-label="Reservation views">{tabs.map((item) => <Button key={item} variant={tab === item ? 'primary' : 'secondary'} aria-pressed={tab === item} onClick={() => setParams({ ...(property ? { listing: property } : {}), ...(item === 'Check-ins' ? {} : { tab: item.toLowerCase() }) })}>{item}</Button>)}</div>
    {tab === 'All bookings' && (trips.length ? <div className="grid gap-4 md:grid-cols-2">{[...trips].sort((a, b) => b.start.localeCompare(a.start)).map((trip) => <article key={trip.id} className={`${panel} space-y-2`}><div className="flex flex-wrap items-start justify-between gap-2"><h2 className={sectionTitle}>{traveler.propertyName(trip.propertyId)}</h2><StatusBadge status={trip.cancelled ? 'Cancelled' : trip.end <= dateKey() ? 'Completed' : 'Confirmed'} /></div><p className={`${detailText} capitalize`}>{guestLabel(trip.owner)}</p><StayFacts stay={trip} /></article>)}</div> : <EmptyState title="No bookings yet">Confirmed stays will appear here.</EmptyState>)}
    {tab === 'Check-ins' ? <div className={panel}><CheckInList trips={upcoming} /></div> : tab === 'Earnings' ? <section className={`${panel} space-y-3`}><h2 className={sectionTitle}>Estimated earnings: {money(earningsTrips.reduce((sum, trip) => sum + net(trip), 0), currency, 2)}</h2><p className={detailText}>Estimated earnings for stays starting in the past 30 days or later, after refunds.</p><ul className="divide-y divide-line">{earningsTrips.map((trip) => <li key={trip.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm"><span>{traveler.propertyById(trip.propertyId)?.name} · {dateLabel(trip.start)}</span><strong>{money(net(trip), currency, 2)}</strong></li>)}</ul></section> :
      tab === 'Requests' && (requests.length ? <div className="grid items-start gap-4 md:grid-cols-2">{requests.map((request) => <RequestCard key={request.id} request={request} />)}</div> : <EmptyState title="No booking requests yet">New requests for your listings will appear here.</EmptyState>)}
  </TravelerPage>
}

export function HostInbox() {
  const { mode } = useDemo()
  const traveler = useTraveler()
  const [params] = useSearchParams()
  const property = params.get('listing')
  const [thread, setThread] = useState('')
  const [error, setError] = useState('')
  const threadKey = (item: { propertyId: string; owner: string }) => `${item.propertyId}|${item.owner}`
  const threads = [...new Map(traveler.hostMessages.filter((item) => !property || item.propertyId === property).map((item) => [threadKey(item), item])).values()].sort((a, b) => b.at - a.at)
  const selected = threads.find((item) => threadKey(item) === thread)
  return <TravelerPage title="Traveler messages" description={property ? `Conversations for ${traveler.propertyName(property)}.` : 'Read and reply to guest messages.'} eyebrow={`${mode} workspace`}>
    <div className="grid items-start gap-4 md:grid-cols-[280px_1fr]">
      <aside className={`${panel} space-y-3`}><h2 className={sectionTitle}>Conversations</h2>{threads.length ? threads.map((item) => <Button key={threadKey(item)} className="w-full !justify-start text-left" variant={thread === threadKey(item) ? 'primary' : 'secondary'} aria-pressed={thread === threadKey(item)} onClick={() => { setThread(threadKey(item)); traveler.readHostThread(item.propertyId, item.owner) }}><span className="min-w-0"><span className="block capitalize">{guestLabel(item.owner)}</span><span className="block truncate font-normal">{traveler.propertyById(item.propertyId)?.name}</span></span>{traveler.hostUnread.some((message) => threadKey(message) === threadKey(item)) && <span className="ml-auto shrink-0 text-xs">New</span>}</Button>) : <p className={detailText}>No messages yet.</p>}</aside>
      {selected ? <section className={`${panel} space-y-4`}><h2 className={`${sectionTitle} capitalize`}>{guestLabel(selected.owner)}</h2><div role="log" aria-label="Guest messages" className="max-h-96 space-y-3 overflow-y-auto p-1">{traveler.hostMessages.filter((item) => threadKey(item) === thread).map((item) => <div className={`flex ${item.from === 'host' ? 'justify-end' : ''}`} key={item.id}><div className={`max-w-[90%] rounded-xl p-3 text-sm ${item.from === 'host' ? 'bg-accent text-on-accent' : 'bg-icon'}`}><p className="wrap-break-word whitespace-pre-wrap">{item.text}</p><MessageTime value={item.at} outgoing={item.from === 'host'} /></div></div>)}</div>
        <form key={thread} className="space-y-3" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const text = formValue(new FormData(form), 'reply'); if (text && traveler.replyToGuest(selected.propertyId, selected.owner, text)) { setError(''); form.reset(); form.querySelector('textarea')?.focus() } else setError(text ? 'Your reply could not be sent. Check the conversation and try again.' : 'Write a reply before sending.') }}><Field id="host-reply" label="Reply to guest"><TextArea id="host-reply" name="reply" required rows={2} maxLength={2000} /></Field>{error && <ErrorState>{error}</ErrorState>}<Button type="submit">Send reply</Button></form>
      </section> : <EmptyState title="Choose a conversation">Select a guest to see their messages.</EmptyState>}
    </div>
  </TravelerPage>
}
