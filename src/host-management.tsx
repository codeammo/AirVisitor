import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { allowedDistrict, unitRows, type HostListing } from './host-data'
import { exportCalendar, permissions, sampleFeed, type Invitation, type Permission } from './host-operations'
import { bookingConfig, dateKey, dateLabel, districts, experiences, money, serviceFeeLabel } from './traveler-data'
import { linkButton, StayPhoto, TravelIcon } from './traveler-discover'
import { actions, detailText, formValue, panel, primaryLink, sectionTitle, TextArea, timestamp, TravelerPage } from './traveler-shell'
import { useTraveler, type ManagedExperience } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Input, Modal, Note, selectStyle, StatusBadge } from './ui'

export function NoPermission() {
  const { mode } = useDemo()
  return <TravelerPage title="No permission" eyebrow={`${mode} workspace`} description="Your current account doesn’t have access to this tool or property. Ask the property host to update your permissions."><Link to="/workspace" className={linkButton}>Back to workspace</Link></TravelerPage>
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
    {!traveler.incomingInvites.length && <EmptyState title="No invitations yet">Invitations addressed to your demo email will appear here.</EmptyState>}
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
      <Note>Full Control includes all management tools for this property. Invitations are saved in this session; no email is sent.</Note>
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
  return <div className="grid items-start gap-4 lg:grid-cols-2">
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-icon"><TravelIcon name="calendar" /></span><h2 className={sectionTitle}>iCal import & export</h2></div><StatusBadge status={ical?.connected ? 'Demo connected' : 'Not connected'} /></div>
      <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); update('ical', 'sync', url.trim()) }}>
        <Field id="ical-import" label="iCal import URL"><Input id="ical-import" inputMode="url" autoComplete="off" value={url} onChange={(event) => setUrl(event.target.value)} placeholder={sampleFeed} required className="!text-sm" /></Field>
        <div className={actions}><Button type="submit">{ical?.connected ? 'Sync now' : 'Save URL and sync'}</Button><Button variant="secondary" onClick={() => { setUrl(sampleFeed); update('ical', 'sync', sampleFeed) }}>Use sample feed</Button></div>
      </form>
      <p className={detailText} role="status">Last synced: {last(ical?.last)}{ical?.days?.length ? ` · Imported ${ical.days.map(dateLabel).join(', ')}` : ''}</p>
      {ical?.error && <ErrorState>{ical.error}</ErrorState>}
      {ical?.connected && <div className={actions}><Button variant="secondary" onClick={() => update('ical', 'error')}>Simulate sync error</Button><Button variant="quiet" onClick={() => { update('ical', 'disconnect'); setUrl('') }}>Disconnect iCal</Button></div>}
      <div className="space-y-3 border-t border-line pt-4">
        <Field id="ical-export" label="iCal export URL"><Input id="ical-export" readOnly value={exportUrl} placeholder="Publish this listing to export dates" onFocus={(event) => event.target.select()} className="!text-sm" /></Field>
        <p className={detailText}>This URL works in the current browser while this feed is open. Download the file to keep a snapshot of unavailable dates. It contains no guest details.</p>
        {exportUrl && <div className={actions}><Button variant="secondary" onClick={async () => { try { await navigator.clipboard.writeText(exportUrl); setToast('Demo export URL copied.') } catch { setToast('Select and copy the export URL from the field.') } }}>Copy export URL</Button><a className={linkButton} href={exportUrl} download={`air-visitor-${listing.id}-${unit}.ics`}>Download .ics</a></div>}
      </div>
    </section>
    <section className={`${panel} space-y-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-xl bg-icon font-bold">G</span><h2 className={sectionTitle}>Google Calendar</h2></div><StatusBadge status={google?.connected ? 'Demo connected' : 'Not connected'} /></div>
      <p className={detailText}>Preview connecting a Google Calendar and importing an unavailable night. No Google sign-in is needed.</p>
      <p className={detailText} role="status">Last synced: {last(google?.last)}{google?.days?.length ? ` · Imported ${google.days.map(dateLabel).join(', ')}` : ''}</p>
      {google?.error && <ErrorState>{google.error}</ErrorState>}
      <div className={actions}><Button onClick={() => update('google', 'sync')}>{google?.connected ? 'Sync now' : 'Connect Google Calendar (demo)'}</Button>{google?.connected && <><Button variant="secondary" onClick={() => update('google', 'error')}>Simulate sync error</Button><Button variant="quiet" onClick={() => update('google', 'disconnect')}>Disconnect Google Calendar</Button></>}</div>
    </section>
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
    <div className="mb-5"><Note>Demo only. No calendar provider is contacted. Importing adds a sample block to your Air Visitor calendar; disconnecting removes only that source’s block.</Note></div>
    <SyncProperty key={listing.id} listing={listing} />
  </>
}

export function Payouts() {
  const { currency } = useDemo()
  const traveler = useTraveler()
  const listings = useManagedSelection()
  const [filter, setFilter] = useState('All')
  const items = traveler.payoutTrips.filter((trip) => listings.some((listing) => listing.id === trip.propertyId)).sort((a, b) => b.end.localeCompare(a.end))
  const fee = bookingConfig.serviceFee
  const status = (id: string) => id === 'demo-past' ? 'Paid' : 'Pending'
  const net = (gross: number) => gross - (fee ?? 0)
  const filtered = items.filter((item) => filter === 'All' || status(item.id) === filter)
  return <WorkspacePage title="Payouts" description="Review demo earnings and payout history for completed stays. No money is transferred.">
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{[
      { label: 'Gross from completed stays', value: money(items.reduce((sum, item) => sum + item.total, 0), currency, 2) },
      ...['Pending', 'Paid'].map((state) => ({ label: `${state} net · Demo`, value: money(items.filter((item) => status(item.id) === state).reduce((sum, item) => sum + net(item.total), 0), currency, 2) })),
    ].map((item) => <div key={item.label} className={`${panel} space-y-2`}><p className={detailText}>{item.label}</p><p className="text-2xl font-bold tracking-tight">{item.value}</p></div>)}</div>
    <div className="mb-5"><Note>{serviceFeeLabel} is not deducted until confirmed. Net currently reflects gross earnings; cancelled stays are excluded.</Note></div>
    <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className={sectionTitle}>Payout history</h2><div className={actions} aria-label="Filter payouts">{['All', 'Pending', 'Paid'].map((item) => <Button key={item} variant={filter === item ? 'primary' : 'secondary'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</Button>)}</div></div>
    {filtered.length ? <ul className="divide-y divide-line rounded-2xl border border-line shadow-sm">{filtered.map((trip) => <li key={trip.id} className="grid gap-4 p-4 sm:p-5 lg:grid-cols-[1fr_1.6fr]">
      <div><h3 className="font-bold">{traveler.propertyName(trip.propertyId)}</h3><p className={detailText}>Checked out {dateLabel(trip.end)}{status(trip.id) === 'Paid' ? ` · Paid ${dateLabel(trip.end)}` : ''}</p></div>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">{[
        { label: 'Gross', value: money(trip.total, currency, 2) },
        { label: serviceFeeLabel, value: fee === null ? 'TBC' : money(fee, currency, 2) },
        { label: 'Net', value: money(net(trip.total), currency, 2) },
        { label: 'Status', value: <StatusBadge status={status(trip.id)} /> },
      ].map((item) => <div key={item.label}><dt className="mb-1 text-muted">{item.label}</dt><dd className="font-bold">{item.value}</dd></div>)}</dl>
    </li>)}</ul> : <EmptyState title="No payouts in this view">Payout records appear after a stay ends.</EmptyState>}
  </WorkspacePage>
}

function ExperienceEditor({ item, listings, onClose }: { item?: ManagedExperience; listings: HostListing[]; onClose: () => void }) {
  const { saveExperience } = useTraveler()
  const [property, setProperty] = useState(item?.propertyId ?? listings[0]?.id ?? '')
  const [error, setError] = useState('')
  return <Modal title={item ? 'Edit experience' : 'Create an experience'} onClose={onClose}>
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      const data = new FormData(event.currentTarget)
      const district = formValue(data, 'district')
      if (!allowedDistrict(district)) { setError('Choose a district in the Southern Province.'); return }
      const result = saveExperience(item?.id, {
        propertyId: property, title: formValue(data, 'title'), district, town: formValue(data, 'town'), duration: formValue(data, 'duration'), kind: formValue(data, 'kind'),
        description: formValue(data, 'description'), usd: Number(formValue(data, 'usd')), max: Number(formValue(data, 'max')),
        photo: experiences.find((entry) => entry.id === formValue(data, 'photo'))?.photo ?? experiences[0].photo,
        status: (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'publish' ? 'Published' : item?.status === 'Published' ? 'Published' : 'Draft',
      })
      if (result) setError(result)
      else onClose()
    }}>
      <PropertyField id="experience-property" listings={listings} value={property} onChange={setProperty} disabled={Boolean(item)} />
      <Field id="host-experience-title" label="Experience title"><Input id="host-experience-title" name="title" defaultValue={item?.title} required maxLength={90} /></Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field id="host-experience-district" label="District"><select id="host-experience-district" name="district" className={`${selectStyle} w-full`} defaultValue={item?.district ?? listings[0]?.input.district}>{districts.map((district) => <option key={district}>{district}</option>)}</select></Field>
        <Field id="host-experience-kind" label="Category"><select id="host-experience-kind" name="kind" className={`${selectStyle} w-full`} defaultValue={item?.kind}>{['Culture', 'Outdoors', 'Wildlife', 'Food & drink', 'Wellness'].map((kind) => <option key={kind}>{kind}</option>)}</select></Field>
        <Field id="host-experience-town" label="Town or meeting area"><Input id="host-experience-town" name="town" defaultValue={item?.town} required maxLength={70} /></Field>
        <Field id="host-experience-duration" label="Duration"><Input id="host-experience-duration" name="duration" defaultValue={item?.duration} placeholder="e.g. 2 hours" required maxLength={40} /></Field>
        <Field id="host-experience-price" label="Price per person (USD)"><Input id="host-experience-price" name="usd" defaultValue={item?.usd} type="number" min=".01" max="100000" step=".01" required /></Field>
        <Field id="host-experience-max" label="Max participants"><Input id="host-experience-max" name="max" defaultValue={item?.max} type="number" min="1" max="30" required /></Field>
      </div>
      <Field id="host-experience-description" label="Description"><TextArea id="host-experience-description" name="description" defaultValue={item?.description} required rows={3} /></Field>
      <Field id="host-experience-photo" label="Sample cover photo"><select id="host-experience-photo" name="photo" className={`${selectStyle} w-full`} defaultValue={experiences.find((entry) => entry.photo.src === item?.photo.src)?.id}>{experiences.map((entry) => <option key={entry.id} value={entry.id}>{entry.town}</option>)}</select></Field>
      {error && <ErrorState>{error}</ErrorState>}
      <div className={actions}>{item?.status !== 'Published' && <Button type="submit" variant="secondary">Save draft</Button>}<Button type="submit" value="publish">{item?.status === 'Published' ? 'Save changes' : 'Publish experience'}</Button></div>
    </form>
  </Modal>
}

export function HostExperiences() {
  const traveler = useTraveler()
  const { currency } = useDemo()
  const listings = useManagedSelection()
  const active = listings.filter((item) => item.status !== 'Removed')
  const [editor, setEditor] = useState<ManagedExperience | 'new' | null>(null)
  const [archive, setArchive] = useState<ManagedExperience | null>(null)
  const [filter, setFilter] = useState('All')
  const items = traveler.hostExperiences.filter((item) => listings.some((listing) => listing.id === item.propertyId) && (filter === 'All' || item.status === filter))
  return <WorkspacePage title="Manage experiences" description="Create and publish local activities in Galle, Matara, and Hambantota.">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4"><div className={actions} aria-label="Filter experiences">{['All', 'Draft', 'Published', 'Archived'].map((item) => <Button key={item} variant={filter === item ? 'primary' : 'secondary'} aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</Button>)}</div><Button disabled={!active.length} onClick={() => setEditor('new')}>Create experience <Icon name="arrow" className="size-4" /></Button></div>
    {items.length ? <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((item) => <article key={item.id} className="min-w-0 overflow-hidden rounded-2xl border border-line shadow-sm">
      <StayPhoto key={item.photo.src} photo={item.photo} className="aspect-[2.3]" />
      <div className="space-y-3 p-4 sm:p-5"><div className="flex flex-wrap items-center justify-between gap-2"><p className={detailText}>{item.town}, {item.district}</p><StatusBadge status={item.status} /></div><h2 className={`${sectionTitle} wrap-break-word`}>{item.title}</h2><p className={detailText}>{traveler.propertyName(item.propertyId)} · {item.duration} · Up to {item.max}</p><p className="text-sm font-bold">{money(item.usd, currency, 2)} per person</p><div className={actions}><Button variant="secondary" onClick={() => setEditor(item)}>Edit experience</Button>{item.status !== 'Archived' && <Button variant="quiet" onClick={() => setArchive(item)}>Archive</Button>}</div></div>
    </article>)}</div> : <EmptyState title="No experiences in this view">Create an experience or choose another status.</EmptyState>}
    {editor && <ExperienceEditor item={editor === 'new' ? undefined : editor} listings={editor === 'new' ? active : listings} onClose={() => setEditor(null)} />}
    {archive && <Modal title="Archive this experience?" onClose={() => setArchive(null)}><div className="space-y-4"><p className={detailText}>It won’t accept new bookings. Existing confirmed reservations stay in Traveler booking history.</p><div className={actions}><Button onClick={() => { traveler.saveExperience(archive.id, { ...archive, status: 'Archived' }); setArchive(null) }}>Archive experience</Button><Button variant="secondary" onClick={() => setArchive(null)}>Cancel</Button></div></div></Modal>}
  </WorkspacePage>
}
