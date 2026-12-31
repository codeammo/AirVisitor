import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import ErrorPage from './error-page'
import { ExperienceActions } from './experience-actions'
import { unitRows, type HostListing } from './host-data'
import { exportCalendar, permissions, type Invitation, type Permission } from './host-operations'
import { dateKey, dateLabel, linkedSelection, money } from './traveler-data'
import { linkButton, StayPhoto, TravelIcon } from './traveler-discover'
import { actions, detailText, formValue, panel, primaryLink, sectionTitle, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Input, Modal, Note, selectStyle, StatusBadge } from './ui'

export function NoPermission() {
  return <ErrorPage status={403} />
}

function WorkspacePage({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  const { mode } = useDemo()
  return <TravelerPage title={title} description={description} eyebrow={`${mode} workspace · Southern Province`}>{children}</TravelerPage>
}

function PropertyField({ id, listings, value, onChange, disabled }: { id: string; listings: HostListing[]; value: string; onChange?: (value: string) => void; disabled?: boolean }) {
  return <Field id={id} label="Property"><select id={id} name="property" className={`${selectStyle} w-full`} value={value} disabled={disabled} onChange={(event) => onChange?.(event.target.value)}>{listings.map((item) => <option key={item.id} value={item.id}>{item.input.name || 'Untitled property'}</option>)}</select></Field>
}

function useManagedSelection() {
  const traveler = useTraveler()
  const [params] = useSearchParams()
  const property = params.get('listing')
  return traveler.managed.filter((item) => traveler.can(item.id, 'Full Control') && (!property || item.id === property))
}

export function Invitations() {
  const { account, setMode } = useDemo()
  const traveler = useTraveler()
  const navigate = useNavigate()
  return <TravelerPage title="Co-host invitations" eyebrow="Your Air Visitor account" description="Review the property and permissions before deciding whether to co-host.">
    <div className="grid gap-4 md:grid-cols-2">{traveler.incomingInvites.map((invite) => <article key={invite.id} className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><span className="grid size-11 place-items-center rounded-xl bg-icon"><Icon name="mail" /></span><StatusBadge status={invite.status} /></div>
      <div><h2 className={sectionTitle}>{traveler.propertyName(invite.propertyId)}</h2><p className={detailText}>Invited by {invite.sender} · {traveler.propertyById(invite.propertyId)?.district ?? 'Southern Province'}</p></div>
      <p className="text-sm"><strong>Permissions:</strong> {invite.permissions.join(' · ')}</p>
      {invite.status === 'Pending' && (account?.verification === 'Verified' ? <div className={actions}><Button onClick={() => traveler.respondToInvite(invite.id, true)}>Accept invitation</Button><Button variant="secondary" onClick={() => traveler.respondToInvite(invite.id, false)}>Decline</Button></div> : <Link to="/verify" className={primaryLink}>Verify identity to respond</Link>)}
      {invite.status === 'Accepted' && <Button onClick={() => { setMode('Co-host'); navigate('/workspace/dashboard') }}>Open Co-host dashboard <Icon name="arrow" className="size-4" /></Button>}
    </article>)}</div>
    {!traveler.incomingInvites.length && <EmptyState title="No invitations yet">Invitations addressed to your email will appear here.</EmptyState>}
  </TravelerPage>
}

function InviteEditor({ listings, invite, close }: { listings: HostListing[]; invite?: Invitation; close: () => void }) {
  const { saveInvite } = useTraveler()
  const [property, setProperty] = useState(invite?.propertyId ?? listings[0]?.id ?? '')
  const [chosen, setChosen] = useState<Permission[]>(invite?.permissions ?? [])
  const [error, setError] = useState('')
  return <Modal title={invite ? 'Edit permissions' : 'Invite a co-host'} onClose={close}>
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      const result = saveInvite(invite?.id, property, formValue(new FormData(event.currentTarget), 'email'), chosen)
      if (result) setError(result)
      else close()
    }}>
      <Field id="invite-email" label="Co-host email"><Input id="invite-email" type="email" name="email" defaultValue={invite?.recipient} readOnly={Boolean(invite)} maxLength={254} required /></Field>
      <PropertyField id="invite-property" listings={listings} value={property} onChange={setProperty} disabled={Boolean(invite)} />
      <fieldset className="space-y-2"><legend className="mb-2 text-sm font-bold">Permissions</legend>{permissions.map((item) => {
        const full = chosen.includes('Full Control')
        return <label key={item} className="flex min-h-11 items-center gap-3 rounded-xl border border-line px-3 text-sm"><input className="size-4 accent-accent" type="checkbox" checked={full || chosen.includes(item)} disabled={full && item !== 'Full Control'} onChange={(event) => setChosen(event.target.checked ? item === 'Full Control' ? [item] : [...chosen, item] : chosen.filter((permission) => permission !== item))} />{item}</label>
      })}</fieldset>
      <Note>Full Control includes all management tools for this property. Invitations are sent by email.</Note>
      {error && <ErrorState>{error}</ErrorState>}<div className={actions}><Button type="submit">{invite ? 'Save permissions' : 'Create invitation'}</Button><Button variant="secondary" onClick={close}>Cancel</Button></div>
    </form>
  </Modal>
}

export function CoHosts() {
  const traveler = useTraveler()
  const listings = useManagedSelection()
  const active = listings.filter((item) => item.status !== 'Removed')
  const [editor, setEditor] = useState<Invitation | 'new' | null>(null)
  const [revoke, setRevoke] = useState<Invitation | null>(null)
  const [filter, setFilter] = useState('All')
  const invites = traveler.outgoingInvites.filter((invite) => listings.some((item) => item.id === invite.propertyId))
  const filtered = invites.filter((invite) => filter === 'All' || invite.status === filter)
  return <WorkspacePage title="Co-hosts" description="Invite someone to help with a property and control exactly what they can manage.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-icon p-4 sm:p-6"><div><h2 className={sectionTitle}>Property access</h2><p className={detailText}>{invites.filter((invite) => invite.status === 'Pending').length} pending · {invites.filter((invite) => invite.status === 'Accepted').length} accepted</p></div><Button disabled={!active.length} onClick={() => setEditor('new')}><Icon name="mail" className="size-4" /> Invite co-host</Button></div>
    <div className={`${actions} mb-4`} aria-label="Filter invitations">{['All', 'Pending', 'Accepted', 'Declined', 'Revoked'].map((item) => <Button key={item} variant={filter === item ? 'primary' : 'secondary'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</Button>)}</div>
    {filtered.length ? <ul className="divide-y divide-line rounded-2xl border border-line shadow-sm">{filtered.map((invite) => <li key={invite.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"><div className="min-w-0"><p className="wrap-break-word font-bold">{invite.recipient}</p><p className={detailText}>{traveler.propertyName(invite.propertyId)} · {invite.permissions.join(', ')}</p></div><div className={actions}><StatusBadge status={invite.status} />{(invite.status === 'Pending' || invite.status === 'Accepted') && <><Button variant="secondary" onClick={() => setEditor(invite)}>Edit permissions</Button><Button variant="quiet" onClick={() => setRevoke(invite)}>Revoke</Button></>}</div></li>)}</ul> : <EmptyState title="No invitations in this view">Create an invitation or choose another status.</EmptyState>}
    {editor && <InviteEditor listings={editor === 'new' ? active : listings} invite={editor === 'new' ? undefined : editor} close={() => setEditor(null)} />}
    {revoke && <Modal title="Revoke property access?" onClose={() => setRevoke(null)}><div className="space-y-4"><p className={detailText}>This removes the invitation and any access it granted to {traveler.propertyName(revoke.propertyId)}.</p><div className={actions}><Button onClick={() => { traveler.revokeInvite(revoke.id); setRevoke(null) }}>Revoke access</Button><Button variant="secondary" onClick={() => setRevoke(null)}>Cancel</Button></div></div></Modal>}
  </WorkspacePage>
}

function UnitSyncSettings({ listing, unit }: { listing: HostListing; unit: string }) {
  const traveler = useTraveler()
  const { setToast } = useDemo()
  const { ical, google } = traveler.sync[listing.id]?.[unit] ?? {}
  const [url, setUrl] = useState(ical?.url ?? '')
  const [exportUrl, setExportUrl] = useState('')
  const [disconnect, setDisconnect] = useState<'ical' | 'google' | null>(null)
  const property = traveler.propertyById(listing.id)
  const file = property ? exportCalendar(property, unit, traveler.trips) : ''
  useEffect(() => {
    if (!file) return
    const address = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' }))
    setExportUrl(address)
    return () => URL.revokeObjectURL(address)
  }, [file])
  const update = (source: 'ical' | 'google', action: 'sync' | 'error' | 'disconnect', address?: string) => traveler.syncCalendar(listing.id, unit, source, action, address)
  const last = (at?: number) => at ? <time dateTime={new Date(at).toISOString()}>{timestamp(at)}</time> : 'Never'
  const imported = [
    ...(ical?.days ?? []).map((day) => ({ day, source: 'iCal' })),
    ...(google?.days ?? []).map((day) => ({ day, source: 'Google' })),
  ]
  const conflicts = imported.filter(({ day }) => traveler.trips.some((trip) => !trip.cancelled && trip.propertyId === listing.id && day >= trip.start && day < trip.end && linkedSelection([unit], trip.selection)) ||
    Object.entries(listing.calendar).some(([other, days]) => linkedSelection([unit], [other]) && days[day]?.manual))
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-icon"><TravelIcon name="calendar" /></span><h2 className={sectionTitle}>iCal import & export</h2></div><StatusBadge status={ical?.error ? 'Needs attention' : ical?.connected ? 'Connected' : 'Not connected'} /></div>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); update('ical', 'sync', url.trim()) }}>
        <Field id="ical-import" label="iCal import URL"><Input id="ical-import" inputMode="url" autoComplete="off" value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://calendar.example.com/calendar.ics" required className="!text-sm" /></Field>
        <div className={actions}><Button type="submit">{ical?.connected ? 'Sync now' : 'Save URL and sync'}</Button></div>
      </form>
      <p className={detailText} role="status">Last synced: {last(ical?.last)} · {ical?.days?.length ?? 0} imported nights</p>
      {ical?.error && <p role="alert" className="text-sm leading-relaxed text-red-700">{ical.error}</p>}
      {ical?.connected && <div className={actions}><Button variant="quiet" onClick={() => setDisconnect('ical')}>Disconnect iCal</Button></div>}
      <div className="space-y-3 border-t border-line pt-4">
        <Field id="ical-export" label="iCal export URL"><Input id="ical-export" readOnly value={exportUrl} placeholder="Publish this listing to export dates" onFocus={(event) => event.target.select()} className="!text-sm" /></Field>
        <p className={detailText}>This URL works in the current browser while this feed is open. Download the file to keep a snapshot of unavailable dates. It contains no guest details.</p>
        {exportUrl && <div className={actions}><Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(exportUrl); setToast('Export URL copied.') } catch { setToast('Select and copy the export URL from the field.') } }}>Copy export URL</Button><a className={linkButton} href={exportUrl} download={`air-visitor-${listing.id}-${unit}.ics`}>Download .ics</a></div>}
      </div>
    </section>
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-icon font-bold">G</span><h2 className={sectionTitle}>Google Calendar</h2></div><StatusBadge status={google?.error ? 'Needs attention' : google?.connected ? 'Connected' : 'Not connected'} /></div>
      <p className={detailText}>Connect your Google Calendar to sync unavailable nights.</p>
      <p className={detailText} role="status">Last synced: {last(google?.last)} · {google?.days?.length ?? 0} imported nights</p>
      {google?.error && <p role="alert" className="text-sm leading-relaxed text-red-700">{google.error}</p>}
      <div className={actions}><Button onClick={() => update('google', 'sync')}>{google?.connected ? 'Sync now' : 'Connect Google Calendar'}</Button>{google?.connected && <Button variant="quiet" onClick={() => setDisconnect('google')}>Disconnect Google Calendar</Button>}</div>
    </section>
    <section className={`${panel} space-y-3 lg:col-span-2`}>
      <h2 className={sectionTitle}>Imported availability</h2>
      {conflicts.length > 0 && <div className="space-y-2"><p role="alert" className="text-sm text-red-700">Some imported nights overlap a booking, hold or linked block. Review these dates in the calendar.</p><ul className="text-sm text-muted">{conflicts.map(({ day, source }) => <li key={`${source}-${day}`}>{dateLabel(day)} · {source}</li>)}</ul><Link className={linkButton} to={`/workspace/calendar?listing=${encodeURIComponent(listing.id)}`}>Review calendar</Link></div>}
      {imported.length ? <ul className="divide-y divide-line">{imported.sort((a, b) => a.day.localeCompare(b.day)).map(({ day, source }) => <li key={`${source}-${day}`} className="flex justify-between gap-3 py-2 text-sm"><span>{dateLabel(day)}</span><span className="text-muted">{source}</span></li>)}</ul> : <p className={detailText}>Imported nights will appear here after a calendar sync.</p>}
    </section>
    {disconnect && <Modal title={`Disconnect ${disconnect === 'ical' ? 'iCal' : 'Google Calendar'}?`} onClose={() => setDisconnect(null)}><div className="space-y-4"><p className={detailText}>Imported blocks from this connection will be removed. Existing bookings and manual blocks will remain.</p><div className={actions}><Button onClick={() => { update(disconnect, 'disconnect'); if (disconnect === 'ical') setUrl(''); setDisconnect(null) }}>Disconnect</Button><Button variant="secondary" onClick={() => setDisconnect(null)}>Cancel</Button></div></div></Modal>}
  </div>
}

function SyncProperty({ listing }: { listing: HostListing }) {
  const units = unitRows(listing.input)
  const [unit, setUnit] = useState(units[0]?.id ?? '')
  const selected = units.find((item) => item.id === unit)?.id ?? units[0]?.id
  return selected ? <><div className="mb-4 max-w-sm"><Field id="sync-unit" label="Booking option"><select id="sync-unit" className={`${selectStyle} w-full`} value={selected} onChange={(event) => setUnit(event.target.value)}>{units.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field></div><UnitSyncSettings key={selected} listing={listing} unit={selected} /></> : <EmptyState title="No booking options">Add a room or whole-property option before setting up sync.</EmptyState>
}

export function CalendarSyncSettings({ listing }: { listing: HostListing }) {
  return <>
    <SyncProperty key={listing.id} listing={listing} />
  </>
}

export function HostExperiences() {
  const traveler = useTraveler()
  const { currency, mode } = useDemo()
  const [filter, setFilter] = useState('All')
  const items = traveler.hostExperiences.filter((item) => filter === 'All' || item.status === filter)
  return <WorkspacePage title="Manage experiences" description="Create and publish local activities in Galle, Matara, and Hambantota.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"><div className={actions} aria-label="Filter experiences">{['All', 'Draft', 'Published', 'Hidden', 'Archived'].map((item) => <Button key={item} variant={filter === item ? 'primary' : 'secondary'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</Button>)}</div>{mode === 'Host' && <Link to="/workspace/experiences/new" target="_blank" rel="noopener noreferrer" className={primaryLink}>Create experience <Icon name="arrow" className="size-4" /></Link>}</div>
    {items.length ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.id} className="group relative min-w-0">
      <div className="relative rounded-2xl bg-icon"><Link to={`/workspace/experiences/${item.id}/view`} aria-label={`View ${item.title || 'experience'}`} className="block"><StayPhoto key={item.photo.src} photo={item.photo} className="aspect-[2/1] rounded-2xl" /></Link><div className="absolute top-2 left-2"><StatusBadge status={item.status} /></div><div className="absolute top-2 right-2"><ExperienceActions item={item} /></div></div>
      <div className="min-w-0 pt-3"><p className="text-sm text-muted">{item.kind} · {item.town}</p><h2 className="mt-1 text-sm font-bold">{item.title || 'Untitled experience'}</h2><p className="mt-1 text-sm text-muted">{item.ticketing === 'free' ? 'Free experience' : `${money(item.usd, currency)} per ticket`}</p><Link to={`/workspace/experiences/${item.id}/view`} className="mt-1 inline-flex text-sm underline underline-offset-2">View experience</Link></div>
    </article>)}</div> : <EmptyState title="No experiences in this view">Create an experience or choose another status.</EmptyState>}
  </WorkspacePage>
}
