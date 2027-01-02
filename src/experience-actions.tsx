import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { dateKey, dateLabel } from './traveler-data'
import { TravelerPage, actions } from './traveler-shell'
import { useTraveler, type ManagedExperience } from './traveler-state'
import { Button, EmptyState, Field, Icon, Input, Modal, Note, StatusBadge } from './ui'

const iconAction = 'inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line bg-white/95 text-ink shadow-sm hover:bg-white'

export function ExperienceActions({ item, detail = false }: { item: ManagedExperience; detail?: boolean }) {
  const traveler = useTraveler()
  const [open, setOpen] = useState(false)
  const [removing, setRemoving] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    function dismiss(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [open])
  return <>
    <div className="flex items-center gap-1.5 text-ink">
      {item.status !== 'Removed' && <><Link to={`/workspace/experiences/${item.id}/edit`} target="_blank" rel="noopener noreferrer" aria-label="Edit experience" title="Edit experience" className={`${iconAction} listing-flow-action listing-edit-action border-accent bg-accent`}><Icon name="pencil" /></Link>
      <Link to={`/workspace/experiences/${item.id}/calendar`} aria-label="Experience calendar" title="Calendar" className={iconAction}><Icon name="calendar" /></Link>
      {!detail && <Link to={`/workspace/experiences/${item.id}/view`} aria-label="View experience" title="View experience" className={iconAction}><Icon name="eye" /></Link>}
      <div ref={root} className="relative" onKeyDown={(event) => { if (event.key === 'Escape') { setOpen(false); trigger.current?.focus() } }}>
        <button ref={trigger} type="button" aria-label="Experience options" title="Experience options" aria-expanded={open} className={iconAction} onClick={() => setOpen(!open)}><Icon name="info" /></button>
        {open && <div className="absolute top-full right-0 z-20 mt-2 w-36 rounded-xl border border-line bg-white p-1 shadow-lg">
          {(item.status === 'Published' || item.status === 'Hidden') && <button type="button" className="min-h-9 w-full cursor-pointer rounded-lg px-2.5 text-left text-xs hover:bg-icon" onClick={() => { traveler.setExperienceVisibility(item.id, item.status === 'Hidden'); setOpen(false) }}>{item.status === 'Hidden' ? 'Show experience' : 'Hide experience'}</button>}
          <button type="button" className="min-h-9 w-full cursor-pointer rounded-lg px-2.5 text-left text-xs text-red-700 hover:bg-red-50" onClick={() => { setOpen(false); setRemoving(true) }}>Remove experience</button>
        </div>}
      </div></>}
      {item.status === 'Removed' && <StatusBadge status="Removed by admin" />}
    </div>
    {removing && <Modal title="Remove this experience?" onClose={() => setRemoving(false)}><div className="space-y-4"><Note>It will no longer accept bookings. Existing bookings remain unchanged.</Note><div className={actions}><Button variant="secondary" onClick={() => setRemoving(false)}>Cancel</Button><Button onClick={() => { traveler.saveExperience(item.id, { ...item, status: 'Archived' }); setRemoving(false) }}>Remove experience</Button></div></div></Modal>}
  </>
}

export function ExperienceCalendar() {
  const { id } = useParams()
  const traveler = useTraveler()
  const item = traveler.hostExperiences.find((entry) => entry.id === id)
  const [day, setDay] = useState(dateKey)
  if (!item) return <Navigate to="/workspace/host-experiences" replace />
  const blocked = (traveler.experienceBlocks[item.id] ?? []).filter((date) => date >= dateKey())
  return <TravelerPage title="Experience calendar" description={item.title || 'Untitled experience'} eyebrow="Host workspace">
    <div className="max-w-xl space-y-5">
      <p className="text-sm text-muted">Block a date to stop new bookings for this experience. Existing bookings remain unchanged.</p>
      <Field id="experience-block-day" label="Date"><Input id="experience-block-day" type="date" min={dateKey()} value={day} onChange={(event) => setDay(event.target.value)} /></Field>
      <Button disabled={!day || day < dateKey() || blocked.includes(day)} onClick={() => traveler.toggleExperienceDate(item.id, day)}>Block date</Button>
      <h2 className="text-lg">Blocked dates</h2>
      {blocked.length ? <ul className="space-y-2">{blocked.map((date) => <li key={date} className="flex items-center justify-between rounded-xl border border-line px-4 py-2"><span>{dateLabel(date)}</span><Button variant="secondary" onClick={() => traveler.toggleExperienceDate(item.id, date)}>Unblock</Button></li>)}</ul> : <EmptyState title="No blocked dates">All dates are open for booking.</EmptyState>}
      <Link className="inline-flex min-h-11 items-center text-sm underline" to="/workspace/host-experiences">Back to experiences</Link>
    </div>
  </TravelerPage>
}
