import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { PageHeading, textLink } from './auth-pages'
import { useDemo } from './demo-account'
import SouthernMap, { fullMap, inView } from './southern-map'
import { districts, listingTypes, money, offers, propertyRating, type Photo, type Property } from './traveler-data'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, Icon, Modal, selectStyle } from './ui'

export const travelerWidth = 'mx-auto w-full max-w-[1440px] flex-1 px-5 py-6 sm:px-9 lg:px-12'
export const linkButton = `${textLink} justify-center gap-2 rounded-xl border border-line bg-white px-4 no-underline hover:bg-icon hover:no-underline`

export function StayPhoto({ photo, className = '' }: { photo: Photo; className?: string }) {
  const [failed, setFailed] = useState(false)
  return failed ? <div className={`grid place-items-center bg-icon px-3 text-center text-sm font-bold text-muted ${className}`}><span>Photo unavailable</span></div> : <img src={photo.src} alt={photo.alt} onError={() => setFailed(true)} className={`block w-full object-cover ${className}`} />
}

export function TravelIcon({ name, filled = false, className = 'size-5' }: { name: 'heart' | 'star' | 'map' | 'grid' | 'calendar'; filled?: boolean; className?: string }) {
  const paths = {
    heart: 'M20.8 8.5c0 4.4-8.8 9.9-8.8 9.9S3.2 12.9 3.2 8.5a4.5 4.5 0 0 1 8.8-1.1 4.5 4.5 0 0 1 8.8 1.1Z',
    star: 'm12 2 2.9 6 6.6 1-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9l6.6-1Z',
    map: 'm3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2Zm6-2v16m6-14v16',
    grid: 'M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
    calendar: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" className={className} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" fill={filled ? 'currentColor' : 'none'}><path d={paths[name]} /></svg>
}

export function SaveStay({ property }: { property: Property }) {
  const traveler = useTraveler()
  const saved = traveler.wishlist.includes(property.id)
  return <Button variant={saved ? 'primary' : 'secondary'} className="size-11 !rounded-full !px-0 shadow-sm" aria-pressed={saved} aria-label={`${saved ? 'Remove' : 'Save'} ${property.name} ${saved ? 'from' : 'to'} wishlist`} onClick={() => traveler.toggleSaved(property.id)}>
    <TravelIcon name="heart" filled={saved} />
  </Button>
}

export function ListingCard({ property, usd, params = '', selected = false, type, onHighlight }: { property: Property; usd: number; params?: string; selected?: boolean; type?: string; onHighlight?: (highlight: boolean) => void }) {
  const { currency } = useDemo()
  const { reviews } = useTraveler()
  const href = `/stays/${property.id}${params ? `?${params}` : ''}`
  const [index, setIndex] = useState(0)
  const count = property.photos.length
  const current = index % count
  const change = (step: number) => setIndex((current + step + count) % count)
  return <article className="group relative min-w-0" onMouseEnter={() => onHighlight?.(true)} onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) onHighlight?.(false) }} onFocus={() => onHighlight?.(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onHighlight?.(false) }}>
    <div className={`relative rounded-2xl bg-icon ${selected ? 'ring-2 ring-accent ring-offset-2' : ''}`}>
      <Link to={href} aria-label={`View ${property.name}`} className="block rounded-2xl"><StayPhoto key={property.photos[current].src} photo={property.photos[current]} className="aspect-square rounded-2xl" /></Link>
      <div className="absolute top-2 right-2"><SaveStay property={property} /></div>
      {count > 1 && <>
        {([-1, 1] as const).map((step) => <button key={step} type="button" aria-label={`${step < 0 ? 'Previous' : 'Next'} photo of ${property.name}`} className={`absolute top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink focus-visible:bg-white [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 ${step < 0 ? 'left-1' : 'right-1'}`} onClick={() => change(step)}><span className="grid size-8 place-items-center rounded-full bg-white shadow-sm"><Icon name="chevron" className={`size-4 ${step < 0 ? 'rotate-90' : '-rotate-90'}`} /></span></button>)}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center"><div className="flex items-center gap-1.5 rounded-full bg-ink/75 px-2 py-1.5">{property.photos.map((photo, i) => <span key={photo.src} className={`size-1.5 rounded-full ${current === i ? 'bg-white' : 'bg-white/55'}`} />)}</div></div>
        <span className="sr-only" aria-live="polite">Photo {current + 1} of {count}</span>
      </>}
    </div>
    <div className="pt-3">
      <div className="flex items-start justify-between gap-2 text-sm font-bold"><span className="min-w-0">{property.town}, {property.district}</span><span className="inline-flex shrink-0 items-center gap-1"><TravelIcon name="star" filled className="size-3.5" /> {propertyRating(property, reviews)}</span></div>
      <Link className="mt-0.5 flex min-h-11 flex-col justify-center rounded-sm underline-offset-4 hover:underline" to={href}>
        <h3 className="text-sm leading-snug text-muted">{property.name}</h3>
        <p className="text-sm leading-snug text-muted">{type || (property.whole ? 'Entire property or private rooms' : 'Private or shared room')}</p>
      </Link>
      <p className="mt-1.5 text-sm"><strong>{money(usd, currency)}</strong> <span className="text-muted">/ night</span></p>
    </div>
  </article>
}

const categories = [
  { id: '', label: 'All stays', icon: 'compass' },
  ...listingTypes.map((type, index) => ({ id: type, label: type, icon: (['home', 'bed', 'bunk'] as const)[index] })),
  { id: 'experiences', label: 'Experiences', icon: 'sun' },
] as const

function Experiences({ standalone = false }: { standalone?: boolean }) {
  const { publicExperiences } = useTraveler()
  if (!publicExperiences.length) return standalone ? <EmptyState title="No experiences available">Check back for experiences in the south.</EmptyState> : null
  return <section className={standalone ? 'mt-6' : 'mt-10 border-t border-line pt-7'} aria-labelledby="experiences-heading">
    <p className="text-sm font-bold text-muted">Beyond your stay</p>
    <h2 id="experiences-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Experiences in the south</h2>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="mt-2 text-sm text-muted">Get to know the coast with a local guide.</p><Link to="/workspace/experiences" className={`${linkButton} whitespace-nowrap`}>See all experiences <Icon name="arrow" className="size-4 shrink-0" /></Link></div>
    <div className="mt-5 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {publicExperiences.slice(0, 3).map((item) => <article key={item.id} className="min-w-0">
        <Link to={`/experiences/${item.id}`} aria-label={item.title} className="block rounded-2xl"><StayPhoto photo={item.photo} className="aspect-[2/1] rounded-2xl" /></Link>
        <div className="min-w-0 pt-3"><p className="text-sm text-muted">{item.kind} · {item.town}</p><h3 className="mt-1 text-sm font-bold">{item.title}</h3><Link to={`/experiences/${item.id}`} className={`${textLink} underline`}>View experience</Link></div>
      </article>)}
    </div>
  </section>
}

function labelMatch(property: Property, query: string) {
  return !query || `${property.name} ${property.district} ${property.town}`.toLowerCase().includes(query) || query === 'southern province' || query === 'southern'
}

export function Discover({ map = false, saved = false }: { map?: boolean; saved?: boolean }) {
  const demo = useDemo()
  const { trips, wishlist, published: properties } = useTraveler()
  const [params, setParams] = useSearchParams()
  const [camera, setCamera] = useState(fullMap)
  const [mobileMap, setMobileMap] = useState(map)
  const [pin, setPin] = useState('')
  const [highlight, setHighlight] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [priceDraft, setPriceDraft] = useState('')
  const district = params.get('district') ?? ''
  const type = params.get('type') ?? ''
  const experienceView = !map && !saved && params.get('view') === 'experiences'
  const parseDate = (value: string | null) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : ''
  const start = parseDate(params.get('in'))
  const end = parseDate(params.get('out'))
  const guests = Math.min(6, Math.max(1, Math.floor(Number(params.get('guests')) || 1)))
  const ceiling = Number(params.get('max')) || Infinity
  const query = saved ? '' : (params.get('q') ?? '').trim().toLowerCase().replace(/,?\s+sri lanka$/, '')
  const outside = (district && !districts.some((name) => name === district)) || (query && !properties.some((property) => labelMatch(property, query)))
  const filtered = outside ? [] : properties.flatMap((property) => {
    if ((saved && !wishlist.includes(property.id)) || (district && property.district !== district) || !labelMatch(property, query)) return []
    const offer = offers(property, type, guests, start, end, trips)[0]
    return offer && offer.usd <= ceiling ? [{ property, usd: offer.usd }] : []
  })
  const visible = map ? filtered.filter(({ property }) => inView(camera, property)) : filtered
  const shownPin = visible.find(({ property }) => property.id === pin)

  useEffect(() => {
    setCamera(fullMap)
    setPin('')
    setHighlight('')
  }, [query, district, start, end, guests])

  function update(key: string, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  function category(id: string) {
    const next = new URLSearchParams(params)
    next.delete('view')
    next.delete('type')
    if (id === 'experiences') next.set('view', id)
    else if (id) next.set('type', id)
    setParams(next, { replace: true, preventScrollReset: true })
  }
  function reset() {
    demo.setSearch('')
    setCamera(fullMap)
    setPin('')
    setHighlight('')
    setParams({}, { replace: true })
  }

  const results = outside ? <EmptyState title="We're only in the Southern Province for now">Try a destination in Galle, Matara, or Hambantota. <button type="button" onClick={reset} className={`${textLink} cursor-pointer underline`}>Clear search</button></EmptyState>
    : visible.length ? <div className={`grid gap-x-5 gap-y-8 ${map ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'}`}>
      {visible.map(({ property, usd }) => <ListingCard key={property.id} property={property} usd={usd} params={params.toString()} selected={map && (highlight || pin) === property.id} type={type} onHighlight={map ? (active) => setHighlight((previous) => active ? property.id : previous === property.id ? '' : previous) : undefined} />)}
    </div> : <EmptyState title={saved ? 'Your wishlist is empty' : 'No stays match this search'}>{saved ? 'Tap the heart on any stay to save it here.' : 'Try different dates, filters, or a wider map view.'}</EmptyState>

  return <main className={map ? 'mx-auto w-full max-w-[1600px] flex-1 px-5 pt-3 pb-6 sm:px-9 lg:px-12' : 'mx-auto w-full max-w-[1600px] flex-1 px-5 pt-3 pb-10 sm:px-9 lg:px-12'}>
    {!saved && <div className="relative flex min-w-0 flex-col items-center border-b border-line lg:flex-row lg:justify-center">
      <div className="w-full min-w-0 overflow-x-auto lg:w-auto">
      <div className="mx-auto flex w-max items-center gap-3 sm:gap-6" role="group" aria-label="Stay categories">
        {categories.filter(({ id }) => !map || id !== 'experiences').map(({ id, label, icon }) => {
          const active = (experienceView ? 'experiences' : type) === id
          return <button key={id} type="button" aria-pressed={active} onClick={() => category(id)} className={`flex min-h-[68px] shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-sm border-b-2 px-1.5 text-sm font-bold whitespace-nowrap focus-visible:!outline-offset-[-3px] ${active ? 'border-accent text-ink' : 'border-transparent text-muted hover:border-line hover:text-ink'}`}><Icon name={icon} className="size-6" />{label}</button>
        })}
      </div>
      </div>
      {!experienceView && <Button variant="secondary" aria-haspopup="dialog" className="mb-2 shrink-0 self-end !rounded-xl !px-2.5 sm:!px-4 lg:absolute lg:right-0 lg:mb-0 lg:self-auto" onClick={() => { setPriceDraft(params.get('max') ?? ''); setFilterOpen(true) }}><Icon name="sliders" className="size-4" />Filters{params.has('max') && <span className="rounded-full bg-accent px-1.5 text-xs text-on-accent">1</span>}</Button>}
    </div>}
    {map || saved ? <div className={map ? 'mt-5' : ''}><PageHeading eyebrow="Southern Province, Sri Lanka" title={saved ? 'Your wishlist' : 'Search the south'}>{saved ? 'All the stays you’ve saved in this demo.' : 'Browse stays in Galle, Matara, and Hambantota.'}</PageHeading></div> :
      <div className="pt-6">
        <p className="flex items-center gap-1.5 text-sm font-bold text-muted"><Icon name="pin" className="size-4" /> Southern Province, Sri Lanka</p>
        <h1 tabIndex={-1} className="mt-1 text-[clamp(1.55rem,3vw,2.5rem)] leading-tight font-extrabold tracking-[-.045em]">Find your place on the south coast.</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">Beach villas, garden hideaways, and local stays in Galle, Matara, and Hambantota.</p>
      </div>}
    {!map && !saved && !experienceView && <section aria-labelledby="explore-map-heading" className="map-explore-banner relative isolate mt-6 flex min-h-[317px] flex-col justify-end gap-5 overflow-hidden rounded-[24px] bg-[#1b3549] px-5 py-6 text-white shadow-[0_12px_32px_#20384730] sm:min-h-[437px] sm:flex-row sm:items-end sm:justify-between sm:px-10 sm:py-9">
      <img src={`${import.meta.env.BASE_URL}explore-map-coast.jpg`} alt="" className="absolute inset-0 -z-20 size-full object-cover object-[center_60%]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(14,30,42,0.88)_0%,rgba(14,30,42,0.38)_42%,rgba(14,30,42,0.05)_100%)]" />
      <div className="flex items-center gap-5">
        <span className="grid size-14 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10 sm:size-[70px]"><TravelIcon name="map" className="size-8" /></span>
        <div>
          <h2 id="explore-map-heading" className="text-2xl leading-tight font-bold sm:text-3xl">Explore map</h2>
          <p className="mt-2 text-sm text-white sm:text-base">Find your next stay across the Southern Province of Sri Lanka.</p>
        </div>
      </div>
      <Link to={`/search?${params.toString()}`} className="inline-flex min-h-14 shrink-0 items-center justify-center gap-2 self-start rounded-2xl bg-white px-6 text-sm font-bold text-ink hover:bg-icon sm:self-auto">
        Explore map <Icon name="arrow" className="size-5" />
      </Link>
    </section>}
    {filterOpen && <Modal title="Filters" onClose={() => setFilterOpen(false)}>
      <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); update('max', priceDraft); setFilterOpen(false) }}>
        <label className="block text-sm font-bold">Maximum nightly price<select className={`${selectStyle} mt-2 w-full`} value={priceDraft} onChange={(event) => setPriceDraft(event.target.value)}>
          <option value="">Any price</option>{[75, 100, 150, 250].map((price) => <option value={price} key={price}>Up to {money(price, demo.currency)} / night</option>)}
        </select></label>
        <div className="flex justify-between gap-2"><Button variant="quiet" onClick={() => setPriceDraft('')}>Clear filter</Button><Button type="submit">Apply filters</Button></div>
      </form>
    </Modal>}
    {experienceView ? <Experiences standalone /> : <>
    <div className="my-5 flex flex-wrap items-center justify-between gap-2">
      {map || saved ? <p role="status" className="text-sm text-muted">{visible.length} {visible.length === 1 ? 'stay' : 'stays'} {map ? 'in this map area' : 'saved'}</p> :
        <div><h2 className="text-2xl font-bold tracking-tight">Stays in the south</h2><p role="status" className="mt-1 text-sm text-muted">{visible.length} {visible.length === 1 ? 'stay' : 'stays'}{district ? ` in ${district}` : ' across the Southern Province'}</p></div>}
      {map ? <div className="flex gap-1 rounded-xl border border-line p-1 lg:hidden" aria-label="Search view">
        <Button aria-pressed={!mobileMap} variant={!mobileMap ? 'primary' : 'quiet'} onClick={() => setMobileMap(false)}>List</Button>
        <Button aria-pressed={mobileMap} variant={mobileMap ? 'primary' : 'quiet'} onClick={() => setMobileMap(true)}>Map</Button>
      </div> : saved && <Link className={`${linkButton} whitespace-nowrap`} to="/workspace/stays"><TravelIcon name="grid" className="size-[18px] shrink-0" />Explore stays</Link>}
    </div>
    {map ? <div className="grid items-start gap-6 lg:grid-cols-[1fr_1.12fr]">
      <div className={`min-w-0 ${mobileMap ? 'hidden lg:block' : ''}`}>{results}</div>
      <section aria-label="Map results" className={`relative min-w-0 lg:sticky lg:top-[81px] ${mobileMap ? '' : 'hidden lg:block'}`}>
        <SouthernMap className="min-h-[360px] lg:h-[calc(100dvh-81px)]" camera={camera} onCamera={setCamera} pins={filtered.map(({ property, usd }) => ({ ...property, label: money(usd, demo.currency), caption: `${property.name}, ${money(usd, demo.currency)} per night` }))} selected={pin} highlighted={highlight} onSelect={(id) => { setHighlight(''); setPin(id) }} />
        {shownPin && <div className="absolute inset-x-3 bottom-16 flex flex-wrap items-center justify-between gap-x-2 rounded-xl border border-line bg-white px-4 py-1 shadow-sm">
          <p className="text-sm font-bold">{shownPin.property.name}</p>
          <Link className={`${textLink} underline`} to={`/stays/${shownPin.property.id}?${params.toString()}`}>View stay <Icon name="arrow" className="ml-2 size-4" /></Link>
        </div>}
        {outside ? <div className="mt-3 lg:hidden">{results}</div> : visible.length === 0 && <p role="status" className="mt-3 text-sm text-muted">No stays in this map area. Zoom out or change your filters.</p>}
      </section>
    </div> : results}
    {!map && !saved && <Experiences />}
    </>}
  </main>
}

export function TravelerGate({ children, shared = false }: { children: ReactNode; shared?: boolean }) {
  const { account, mode } = useDemo()
  if (!account) return <Navigate replace to="/login" />
  if (account.verification !== 'Verified') return <Navigate replace to="/verify" />
  if (!shared && mode !== 'Traveler') return <Navigate replace to="/workspace" />
  return children
}
