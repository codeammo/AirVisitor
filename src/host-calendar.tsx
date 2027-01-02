import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import { CalendarSyncSettings, NoPermission } from './host-management'
import { calendarExplanation, calendarStatus, newListingPath, unitRows, type CalendarAction, type CellStatus, type HostListing } from './host-data'
import { addDays, dateKey, dateLabel, money } from './traveler-data'
import { linkButton } from './traveler-discover'
import { actions, detailText, formValue, panel, primaryLink, sectionTitle, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, Field, Icon, Input, Modal, Note, selectStyle } from './ui'

const statusColors: Record<CellStatus, string> = {
  Available: 'border-line bg-white text-ink',
  Booked: 'border-[#b7d9cb] bg-[#dff1e9] text-[#173e33]',
  'Manually blocked': 'border-[#e6caba] bg-[#f8e9df] text-[#633620]',
  'Externally synced': 'border-[#b8cdec] bg-[#e6eefb] text-[#294773]',
  'Auto-blocked': 'border-[#ccd1db] bg-[#edf0f4] text-[#3c4659]',
  'Checkout hold': 'border-[#e6d6a8] bg-[#fbf2d9] text-[#5d4615]',
}
const shortStatus: Record<CellStatus, string> = { Available: 'Open', Booked: 'Booked', 'Manually blocked': 'Manual', 'Externally synced': 'Synced', 'Auto-blocked': 'Linked / closed', 'Checkout hold': 'On hold' }
const statusDots: Record<CellStatus, string> = {
  Available: 'bg-slate-400',
  Booked: 'bg-emerald-600',
  'Manually blocked': 'bg-orange-600',
  'Externally synced': 'bg-blue-600',
  'Auto-blocked': 'bg-slate-500',
  'Checkout hold': 'bg-amber-600',
}
const calendarDate = (date: string) => {
  const value = new Date(`${date}T00:00:00Z`)
  return {
    weekday: new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short' }).format(value),
    day: new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric' }).format(value),
  }
}
const dateHead = (date: string) => new Intl.DateTimeFormat('en', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${date}T00:00:00Z`))
const options: { action: CalendarAction; label: string; host?: boolean }[] = [
  { action: 'block', label: 'Block dates' }, { action: 'unblock', label: 'Remove manual block' },
  { action: 'price', label: 'Set nightly price', host: true }, { action: 'reset-price', label: 'Use base nightly price', host: true },
]

function CalendarGrid({ listing }: { listing: HostListing }) {
  const traveler = useTraveler()
  const { currency } = useDemo()
  const [start, setStart] = useState(dateKey)
  const [dayIndex, setDayIndex] = useState(0)
  const [editor, setEditor] = useState<{ unit: string; day: string } | null>(null)
  const [editUnit, setEditUnit] = useState('')
  const [operation, setOperation] = useState<CalendarAction>('block')
  const [from, setFrom] = useState(dateKey)
  const [error, setError] = useState('')
  const units = unitRows(listing.input)
  const days = Array.from({ length: 7 }, (_, index) => addDays(start, index))
  function open(unit: string, day: string) {
    setFrom(day)
    setEditUnit(unit)
    setOperation(listing.calendar[unit]?.[day]?.manual ? 'unblock' : 'block')
    setError('')
    setEditor({ unit, day })
  }
  function cell(unit: (typeof units)[number], day: string, full = false) {
    const status = calendarStatus(listing, unit.id, day, traveler.trips)
    const amount = listing.calendar[unit.id]?.[day]?.usd ?? unit.usd
    return <button type="button" title={`${dateLabel(day)} · ${status} · ${calendarExplanation(listing, unit.id, day, traveler.trips)}`} aria-label={`${unit.name}, ${dateLabel(day)}, ${status}, ${money(amount, currency)}`} onClick={() => open(unit.id, day)}
      className={`flex min-h-[68px] w-full min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg px-1.5 py-2 text-center transition-colors hover:bg-icon focus-visible:!outline-offset-[-2px] ${status === 'Available' ? 'text-ink' : statusColors[status]}`}>
      <span className="text-sm font-semibold tabular-nums">{money(amount, currency)}</span>
      <span className="flex items-center justify-center gap-1.5 text-[11px] leading-tight font-medium sm:text-xs">
        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${statusDots[status]}`} />{full ? status : shortStatus[status]}
      </span>
    </button>
  }
  return <div className="space-y-4">
    <section className={`${panel} space-y-4`} aria-label="Unit availability">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">Availability &amp; pricing</p><h2 className={sectionTitle}>{listing.input.name || 'Untitled listing'}</h2><p className={detailText}>{dateLabel(start)} – {dateLabel(days[6])}</p></div>
        <div className={actions}><Button aria-label="Previous seven days" variant="secondary" className="w-11 !px-0" onClick={() => setStart(addDays(start, -7))} disabled={start <= dateKey()}><Icon name="back" className="size-4" /></Button><Button variant="secondary" onClick={() => { setStart(dateKey()); setDayIndex(0) }}>Today</Button><Button aria-label="Next seven days" variant="secondary" className="w-11 !px-0" onClick={() => setStart(addDays(start, 7))}><Icon name="arrow" className="size-4" /></Button>{units.length > 0 && <Button onClick={() => open(units[0].id, start)}>Edit date range</Button>}</div>
      </div>
      {units.length ? <>
        <div className="hidden overflow-hidden rounded-xl border border-line lg:block">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Nightly prices and availability for {listing.input.name}</caption>
            <thead className="bg-icon/50"><tr>
              <th scope="col" className="w-[18%] px-4 py-3 text-xs font-semibold text-muted">Booking option</th>
              {days.map((day) => {
                const date = calendarDate(day)
                const today = day === dateKey()
                return <th scope="col" key={day} className={`border-l border-line px-1 py-3 text-center ${today ? 'text-accent' : ''}`}>
                  <span className="block text-xs font-medium text-muted">{date.weekday}</span>
                  <span className="mt-0.5 block text-sm font-semibold">{date.day}</span>
                </th>
              })}
            </tr></thead>
            <tbody>{units.map((unit) => <tr key={unit.id} className="border-t border-line">
              <th scope="row" className="wrap-break-word px-4 py-3 text-sm">
                <span className="block font-semibold">{unit.name}</span><span className="mt-0.5 block text-xs font-normal text-muted">{unit.type}</span>
              </th>
              {days.map((day) => <td key={day} className="border-l border-line p-1">{cell(unit, day)}</td>)}
            </tr>)}</tbody>
          </table>
        </div>
        <div className="space-y-3 lg:hidden"><Field id="calendar-mobile-day" label="Day to view"><select className={`${selectStyle} w-full`} id="calendar-mobile-day" value={dayIndex} onChange={(event) => setDayIndex(Number(event.target.value))}>{days.map((day, index) => <option key={day} value={index}>{dateHead(day)}</option>)}</select></Field><ul className="space-y-2">{units.map((unit) => <li key={unit.id} className="grid grid-cols-[1fr_1fr] items-center gap-2 rounded-xl border border-line p-2"><div className="min-w-0 wrap-break-word"><p className="text-sm font-bold">{unit.name}</p><p className={detailText}>{unit.type}</p></div>{cell(unit, days[dayIndex], true)}</li>)}</ul></div>
      </> : <EmptyState title="No booking options yet">Add a full-property option or room in the listing editor.</EmptyState>}
      <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-4 text-xs text-muted sm:text-sm" aria-label="Calendar legend">{(Object.keys(statusDots) as CellStatus[]).map((label) => <li className="flex items-center gap-2" key={label}><span aria-hidden="true" className={`size-2 rounded-full ${statusDots[label]}`} />{label}</li>)}</ul>
    </section>
    <Note>Booking the full property blocks all linked rooms. Booking or blocking a room blocks the full property but leaves other rooms unaffected. Select a date to see its status and available actions.</Note>
    {editor && <Modal title="Edit calendar dates" onClose={() => setEditor(null)}>
      <form className="space-y-4" onSubmit={(event) => {
        event.preventDefault()
        const data = new FormData(event.currentTarget)
        const result = traveler.editCalendar(listing.id, formValue(data, 'unit'), formValue(data, 'from'), formValue(data, 'until'), operation, Number(formValue(data, 'price')))
        if (result) setError(result)
        else setEditor(null)
      }}>
        <Field id="calendar-unit" label="Booking option"><select id="calendar-unit" name="unit" value={editUnit} onChange={(event) => { setEditUnit(event.target.value); setError('') }} className={`${selectStyle} w-full`}>{units.map((unit) => <option value={unit.id} key={unit.id}>{unit.name}</option>)}</select></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field id="calendar-from" label="First night"><Input className="!px-2 !text-sm" type="date" id="calendar-from" name="from" min={dateKey()} value={from} onChange={(event) => setFrom(event.target.value)} required /></Field><Field id="calendar-until" label="Until (excluded)"><Input className="!px-2 !text-sm" key={from} type="date" id="calendar-until" name="until" min={from ? addDays(from, 1) : undefined} defaultValue={from ? addDays(from, 1) : undefined} required /></Field></div>
        {from && <div className="space-y-1 rounded-xl bg-icon/60 p-3"><span className="text-xs font-semibold text-ink">{calendarStatus(listing, editUnit, from, traveler.trips)}</span><p className="text-xs leading-relaxed text-muted">{calendarExplanation(listing, editUnit, from, traveler.trips)}</p></div>}
        <Field id="calendar-action" label="Change"><select id="calendar-action" className={`${selectStyle} w-full`} value={operation} onChange={(event) => { setOperation(event.target.value as CalendarAction); setError('') }}>{options.filter((item) => !item.host || traveler.can(listing.id, 'Full Control')).map((item) => <option key={item.action} value={item.action}>{item.label}</option>)}</select></Field>
        {operation === 'price' && <Field id="calendar-price" label="Nightly price (USD)"><Input id="calendar-price" name="price" type="number" min=".01" max="100000" step=".01" required /></Field>}
        {error && <p role="alert" className="text-sm leading-relaxed text-red-700">{error}</p>}
        <div className={actions}><Button type="submit">Save calendar changes</Button><Button variant="secondary" onClick={() => setEditor(null)}>Cancel</Button></div>
      </form>
    </Modal>}
  </div>
}

export function HostCalendar() {
  const { mode } = useDemo()
  const { managed, can } = useTraveler()
  const [params, setParams] = useSearchParams()
  const listings = managed.filter((item) => item.status !== 'Removed' && can(item.id, 'Block Calendar')).sort((a, b) => Number(Boolean(b.input.whole && b.input.rooms.length)) - Number(Boolean(a.input.whole && a.input.rooms.length)))
  const syncListings = listings.filter((item) => item.status === 'Published' && can(item.id, 'Full Control'))
  const syncAllowed = mode === 'Host' || managed.some((item) => can(item.id, 'Full Control'))
  const tab = params.get('tab') === 'sync' ? 'sync' : 'availability'
  const requested = params.get('listing')
  if (tab === 'sync' && (!syncAllowed || requested && listings.some((item) => item.id === requested && !can(item.id, 'Full Control')))) return <NoPermission />
  const choices = tab === 'sync' ? syncListings : listings
  const active = choices.find((item) => item.id === requested) ?? choices[0]
  function changeTab(next: 'availability' | 'sync') {
    const nextParams = new URLSearchParams(params)
    if (next === 'sync') nextParams.set('tab', 'sync')
    else nextParams.delete('tab')
    const nextChoices = next === 'sync' ? syncListings : listings
    const selected = nextChoices.find((item) => item.id === (active?.id ?? requested)) ?? nextChoices[0]
    if (selected) nextParams.set('listing', selected.id)
    else nextParams.delete('listing')
    setParams(nextParams)
  }
  return <TravelerPage title="Calendar" description="Manage availability, nightly prices, and external calendar connections." eyebrow={`${mode} workspace`}>
    <nav aria-label="Calendar sections" className="mb-5 flex gap-5 border-b border-line">
      <button type="button" aria-current={tab === 'availability' ? 'page' : undefined} onClick={() => changeTab('availability')} className={`min-h-11 cursor-pointer border-b-2 px-1 text-sm ${tab === 'availability' ? 'border-accent text-ink' : 'border-transparent text-muted hover:border-line'}`}>Availability</button>
      {syncAllowed && <button type="button" aria-current={tab === 'sync' ? 'page' : undefined} onClick={() => changeTab('sync')} className={`min-h-11 cursor-pointer border-b-2 px-1 text-sm ${tab === 'sync' ? 'border-accent text-ink' : 'border-transparent text-muted hover:border-line'}`}>Sync settings</button>}
    </nav>
    {active ? <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Field id="calendar-listing" label="Property"><select id="calendar-listing" value={active.id} onChange={(event) => { const next = new URLSearchParams(params); next.set('listing', event.target.value); setParams(next) }} className={`${selectStyle} w-full`}>{choices.map((listing) => <option key={listing.id} value={listing.id}>{listing.input.name || 'Untitled listing'}{listing.status === 'Draft' ? ' (Draft)' : ''}</option>)}</select></Field>
        <Link className={linkButton} to={mode === 'Host' ? '/workspace/listings' : '/workspace/properties'}>View properties</Link>
      </div>
      {tab === 'sync' ? <CalendarSyncSettings listing={active} /> : <CalendarGrid key={active.id} listing={active} />}
    </> : tab === 'sync' ? <EmptyState title="No published properties">Publish a listing to try calendar sync.</EmptyState> : <><EmptyState title="No properties on your calendar">Active listings and drafts appear here when you have access to them.</EmptyState>{mode === 'Host' && <Link className={`${primaryLink} mt-4`} to={newListingPath} target="_blank" rel="noopener noreferrer">Create a listing</Link>}</>}
  </TravelerPage>
}
