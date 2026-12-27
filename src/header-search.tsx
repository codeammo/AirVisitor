import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { useDemo } from './demo-account'
import { addDays, dateKey, districts, nightsBetween } from './traveler-data'
import { Button, ErrorState, Field, Icon, Input, Modal, selectStyle } from './ui'

const segments = [
  { id: 'where', label: 'Where', hint: 'Southern Province' },
  { id: 'in', label: 'Check in', hint: 'Add date' },
  { id: 'out', label: 'Check out', hint: 'Add date' },
  { id: 'who', label: 'Who', hint: 'Add guests' },
] as const
type Segment = (typeof segments)[number]['id']

export default function HeaderSearch({ search }: { search: string }) {
  const demo = useDemo()
  const navigate = useNavigate()
  const params = new URLSearchParams(search)
  const [query, setQuery] = useState(params.get('q') ?? '')
  const [district, setDistrict] = useState(params.get('district') ?? '')
  const [start, setStart] = useState(params.get('in') ?? '')
  const [end, setEnd] = useState(params.get('out') ?? '')
  const [guests, setGuests] = useState(params.get('guests') ?? '')
  const [active, setActive] = useState<Segment | null>(null)
  const [mobile, setMobile] = useState(false)
  const [error, setError] = useState('')
  const root = useRef<HTMLFormElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const today = dateKey()
  const values = { where: query || district, in: start, out: end, who: guests ? `${guests} ${guests === '1' ? 'guest' : 'guests'}` : '' }

  useEffect(() => {
    if (!active) return
    panel.current?.querySelector<HTMLElement>('input, select')?.focus()
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(null)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [active])

  function close() {
    root.current?.querySelector<HTMLButtonElement>(`[data-segment="${active}"]`)?.focus()
    setActive(null)
    setError('')
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (guests && (!Number.isInteger(Number(guests)) || Number(guests) < 1 || Number(guests) > 6)) {
      setError('Enter a whole number of guests between 1 and 6.')
      if (!mobile) setActive('who')
      return
    }
    if ((start || end) && (!nightsBetween(start, end) || start < today)) {
      setError('Choose a check-in and a later check-out date.')
      if (!mobile) setActive('in')
      return
    }
    for (const [key, value] of Object.entries({ q: query.trim(), district, in: start, out: end, guests })) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    params.delete('view')
    setError('')
    setActive(null)
    setMobile(false)
    demo.setSearch(query.trim())
    navigate(demo.account?.verification === 'Verified' ? `/search${params.size ? `?${params}` : ''}` : '/verify')
  }

  function fields(segment: Segment, prefix: string) {
    if (segment === 'where') return <div className="space-y-3">
      <Field id={`${prefix}-query`} label="Search stays by district or name"><Input id={`${prefix}-query`} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search the southern coast" /></Field>
      <Field id={`${prefix}-district`} label="Destination district"><select id={`${prefix}-district`} value={district} onChange={(event) => { setDistrict(event.target.value); setQuery('') }} className={`${selectStyle} w-full`}><option value="">Southern Province</option>{districts.map((item) => <option key={item}>{item}</option>)}</select></Field>
    </div>
    if (segment === 'who') return <Field id={`${prefix}-guests`} label="Guests"><Input id={`${prefix}-guests`} type="number" min={1} max={6} step={1} placeholder="Add guests" value={guests} onChange={(event) => { setGuests(event.target.value); setError('') }} /></Field>
    const checkIn = segment === 'in'
    const min = checkIn ? today : start && nightsBetween(today, start) ? addDays(start, 1) : addDays(today, 1)
    return <Field id={`${prefix}-${segment}`} label={checkIn ? 'Check-in' : 'Check-out'}><Input id={`${prefix}-${segment}`} type="date" min={min} value={checkIn ? start : end} onChange={(event) => {
      setError('')
      if (checkIn) { setStart(event.target.value); if (event.target.value && end <= event.target.value) setEnd('') }
      else setEnd(event.target.value)
    }} /></Field>
  }

  return <>
    <form ref={root} role="search" aria-label="Find available stays" noValidate onSubmit={submit} onKeyDown={(event) => { if (event.key === 'Escape' && active) { event.preventDefault(); setError(''); close() } }} className="relative hidden grid-cols-[repeat(4,minmax(0,1fr))_auto] items-center rounded-full border border-line bg-white p-1 shadow-sm lg:grid">
      {segments.map(({ id, label, hint }, index) => <div key={id} className={`min-w-0 ${index ? 'border-l border-line' : ''}`}>
        <button type="button" data-segment={id} aria-label={`${label}: ${values[id] || hint}`} aria-expanded={active === id} aria-controls={active === id ? 'search-popover' : undefined} className={`flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-full px-2 text-left text-[13px] leading-tight xl:px-3 ${active === id ? 'bg-icon' : 'hover:bg-icon'}`} onClick={() => { setError(''); setActive(active === id ? null : id) }}>
          <span className="search-field-label block whitespace-nowrap">{label}</span><span className="search-field-hint block max-w-full truncate">{values[id] || hint}</span>
        </button>
        {active === id && <div id="search-popover" ref={panel} className="absolute inset-x-0 top-full mt-2 space-y-3 rounded-2xl border border-line bg-white p-4 shadow-xl">
          {fields(id, 'desktop-search')}
          {error && <ErrorState>{error}</ErrorState>}
          <div className="flex justify-end"><Button variant="quiet" onClick={close}>Done</Button></div>
        </div>}
      </div>)}
      <Button type="submit" aria-label="Search stays" className="ml-1 size-11 shrink-0 !rounded-full !px-0"><Icon name="search" /></Button>
    </form>
    <button type="button" onClick={() => { setError(''); setMobile(true) }} aria-haspopup="dialog" className="flex min-h-12 w-full min-w-0 cursor-pointer items-center gap-3 rounded-full border border-line bg-white px-4 text-left shadow-sm lg:hidden">
      <Icon name="search" className="size-5 shrink-0" /><span className="min-w-0"><strong className="search-field-label block truncate">{values.where || 'Search the southern coast'}</strong><span className="search-field-hint block truncate">{[start && end ? `${start} – ${end}` : 'Add dates', values.who || 'Add guests'].join(' · ')}</span></span>
    </button>
    {mobile && <Modal title="Find available stays" onClose={() => setMobile(false)}>
      <form noValidate onSubmit={submit} className="space-y-4">{segments.map(({ id }) => <div key={id}>{fields(id, 'mobile-search')}</div>)}
        {error && <ErrorState>{error}</ErrorState>}
        <Button type="submit" className="w-full !rounded-full"><Icon name="search" />Search</Button>
      </form>
    </Modal>}
  </>
}
