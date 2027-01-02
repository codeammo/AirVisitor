import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useSearchParams } from 'react-router'
import { PageHeading, textLink } from './auth-pages'
import { useDemo } from './demo-account'
import SouthernMap, { fullMap, inView } from './southern-map'
import { districts, listingTypes, money, offers, propertyRating, type Photo, type Property } from './traveler-data'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, Field, Icon, Input, LoadingState, selectStyle } from './ui'

export const travelerWidth = 'mx-auto w-full max-w-[1440px] flex-1 px-5 py-6 sm:px-9 lg:px-12'
export const linkButton = `${textLink} justify-center gap-2 rounded-xl border border-line bg-white px-4 no-underline hover:bg-icon hover:no-underline`

type StayPhotoProps = { photo: Photo; className?: string; priority?: boolean }

export function StayPhoto(props: StayPhotoProps) {
  return <PhotoImage key={props.photo.src} {...props} />
}

function PhotoImage({ photo, className = '', priority = false }: StayPhotoProps) {
  const [failed, setFailed] = useState(false)
  const [loaded, setLoaded] = useState(false)
  return failed ? <div className={`grid place-items-center bg-icon px-3 text-center text-sm font-bold text-muted ${className}`}><span>Photo unavailable</span></div> : <img src={photo.src} alt={photo.alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'} decoding="async" onLoad={() => setLoaded(true)} onError={() => setFailed(true)} className={`stay-photo ${loaded ? 'stay-photo-loaded' : ''} block w-full object-cover ${className}`} />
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

export function ListingCard({ property, usd, params = '', selected = false, type, onHighlight, hoverSave = false }: { property: Property; usd: number; params?: string; selected?: boolean; type?: string; onHighlight?: (highlight: boolean) => void; hoverSave?: boolean }) {
  const { currency } = useDemo()
  const { reviews } = useTraveler()
  const href = `/stays/${property.id}${params ? `?${params}` : ''}`
  const [index, setIndex] = useState(0)
  const count = property.photos.length
  const current = index % count
  const change = (step: number) => setIndex((current + step + count) % count)
  return <article className="group relative min-w-0" onMouseEnter={() => onHighlight?.(true)} onMouseLeave={(event) => { if (!event.currentTarget.contains(document.activeElement)) onHighlight?.(false) }} onFocus={() => onHighlight?.(true)} onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) onHighlight?.(false) }}>
    <div className={`relative rounded-2xl bg-icon ${selected ? 'ring-2 ring-accent ring-offset-2' : ''}`}>
      <Link to={href} target="_blank" rel="noopener noreferrer" aria-label={`View ${property.name} in a new tab`} className="block rounded-2xl"><StayPhoto key={property.photos[current].src} photo={property.photos[current]} className="aspect-square rounded-2xl" /></Link>
      <div className={`absolute top-2 right-2 ${hoverSave ? '[@media(hover:hover)]:pointer-events-none [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:pointer-events-auto [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:pointer-events-auto [@media(hover:hover)]:group-focus-within:opacity-100' : ''}`}><SaveStay property={property} /></div>
      {count > 1 && <>
        {([-1, 1] as const).map((step) => <button key={step} type="button" aria-label={`${step < 0 ? 'Previous' : 'Next'} photo of ${property.name}`} className={`absolute top-1/2 grid size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-ink focus-visible:bg-white [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within:opacity-100 [@media(hover:hover)]:group-hover:opacity-100 ${step < 0 ? 'left-1' : 'right-1'}`} onClick={() => change(step)}><span className="grid size-8 place-items-center rounded-full bg-white shadow-sm"><Icon name="chevron" className={`size-4 ${step < 0 ? 'rotate-90' : '-rotate-90'}`} /></span></button>)}
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center"><div className="flex items-center gap-1.5 rounded-full bg-ink/75 px-2 py-1.5">{property.photos.map((photo, i) => <span key={photo.src} className={`size-1.5 rounded-full ${current === i ? 'bg-white' : 'bg-white/55'}`} />)}</div></div>
        <span className="sr-only" aria-live="polite">Photo {current + 1} of {count}</span>
      </>}
    </div>
    <div className="pt-3">
      <div className="flex items-start justify-between gap-2 text-sm font-bold"><span className="min-w-0">{property.town}, {property.district}</span><span className="inline-flex shrink-0 items-center gap-1"><TravelIcon name="star" filled className="size-3.5" /> {propertyRating(property, reviews)}</span></div>
      <Link className="mt-0.5 flex min-h-11 flex-col justify-center rounded-sm underline-offset-4 hover:underline" to={href} target="_blank" rel="noopener noreferrer" aria-label={`View ${property.name} in a new tab`}>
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
        <Link to={`/experiences/${item.id}`} target="_blank" rel="noopener noreferrer" aria-label={`View ${item.title} in a new tab`} className="block rounded-2xl"><StayPhoto photo={item.photo} className="aspect-[2/1] rounded-2xl" /></Link>
        <div className="min-w-0 pt-3"><p className="text-sm text-muted">{item.kind} · {item.town}</p><h3 className="mt-1 text-sm font-bold">{item.title}</h3><Link to={`/experiences/${item.id}`} target="_blank" rel="noopener noreferrer" className={`${textLink} underline`}>View experience</Link></div>
      </article>)}
    </div>
  </section>
}

function labelMatch(property: Property, query: string) {
  return !query || `${property.name} ${property.district} ${property.town}`.toLowerCase().includes(query) || query === 'southern province' || query === 'southern'
}

export function Discover({ map = false, saved = false }: { map?: boolean; saved?: boolean }) {
  const demo = useDemo()
  const { pathname } = useLocation()
  const { trips, wishlist, published: properties } = useTraveler()
  const [params, setParams] = useSearchParams()
  const [camera, setCamera] = useState(fullMap)
  const [mobileMap, setMobileMap] = useState(map)
  const [pin, setPin] = useState('')
  const [highlight, setHighlight] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [minPriceDraft, setMinPriceDraft] = useState('')
  const [priceDraft, setPriceDraft] = useState('')
  const [placeTypeDraft, setPlaceTypeDraft] = useState('')
  const [districtDraft, setDistrictDraft] = useState('')
  const [guestDraft, setGuestDraft] = useState('')
  const [amenitiesDraft, setAmenitiesDraft] = useState<string[]>([])
  const filterRoot = useRef<HTMLDivElement>(null)
  const filterButton = useRef<HTMLButtonElement>(null)
  const district = params.get('district') ?? ''
  const type = params.get('type') ?? ''
  const experienceView = !map && !saved && params.get('view') === 'experiences'
  const parseDate = (value: string | null) => value && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) ? value : ''
  const start = parseDate(params.get('in'))
  const end = parseDate(params.get('out'))
  const guests = Math.min(6, Math.max(1, Math.floor(Number(params.get('guests')) || 1)))
  const minimum = Number(params.get('min')) || 0
  const ceiling = Number(params.get('max')) || Infinity
  const placeType = params.get('placeType') ?? ''
  const selectedAmenities = (params.get('amenities') ?? '').split(',').filter(Boolean)
  const query = saved ? '' : (params.get('q') ?? '').trim().toLowerCase().replace(/,?\s+sri lanka$/, '')
  const outside = (district && !districts.some((name) => name === district)) || (query && !properties.some((property) => labelMatch(property, query)))
  const filtered = outside ? [] : properties.flatMap((property) => {
    const matchesPlaceType = !placeType || (placeType === 'Entire Property' ? Boolean(property.whole) : property.rooms.some((room) => room.type === placeType))
    if ((saved && !wishlist.includes(property.id)) || (district && property.district !== district) || !labelMatch(property, query) || !matchesPlaceType || (selectedAmenities.length && !selectedAmenities.every((item) => property.amenities.some((amenity) => amenity.toLowerCase() === item.toLowerCase())))) return []
    const offer = offers(property, type, guests, start, end, trips)[0]
    return offer && offer.usd >= minimum && offer.usd <= ceiling ? [{ property, usd: offer.usd }] : []
  })
  const visible = map ? filtered.filter(({ property }) => inView(camera, property)) : filtered
  const shownPin = visible.find(({ property }) => property.id === pin)

  useEffect(() => {
    setCamera(fullMap)
    setPin('')
    setHighlight('')
  }, [query, district, start, end, guests])

  useEffect(() => {
    if (!filterOpen) return
    function dismiss(event: PointerEvent) {
      if (!filterRoot.current?.contains(event.target as Node)) setFilterOpen(false)
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') { setFilterOpen(false); filterButton.current?.focus() }
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [filterOpen])

  function openFilters() {
    setMinPriceDraft(params.get('min') ?? '')
    setPriceDraft(params.get('max') ?? '')
    setPlaceTypeDraft(params.get('placeType') ?? '')
    setDistrictDraft(params.get('district') ?? '')
    setGuestDraft(params.get('guests') ?? '')
    setAmenitiesDraft((params.get('amenities') ?? '').split(',').filter(Boolean))
    setFilterOpen(true)
  }
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = new URLSearchParams(params)
    for (const [key, value] of [['min', minPriceDraft], ['max', priceDraft], ['placeType', placeTypeDraft], ['district', districtDraft], ['guests', guestDraft], ['amenities', amenitiesDraft.join(',')]]) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: true, preventScrollReset: true })
    setFilterOpen(false)
  }
  function clearFilters() {
    const next = new URLSearchParams(params)
    for (const key of ['min', 'max', 'placeType', 'district', 'guests', 'amenities']) next.delete(key)
    setParams(next, { replace: true, preventScrollReset: true })
    setMinPriceDraft('')
    setPriceDraft('')
    setPlaceTypeDraft('')
    setDistrictDraft('')
    setGuestDraft('')
    setAmenitiesDraft([])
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
      {visible.map(({ property, usd }) => <ListingCard key={property.id} property={property} usd={usd} params={params.toString()} hoverSave={pathname === '/workspace/stays' && !map && !saved} selected={map && (highlight || pin) === property.id} type={type} onHighlight={map ? (active) => setHighlight((previous) => active ? property.id : previous === property.id ? '' : previous) : undefined} />)}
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
      {!experienceView && <div ref={filterRoot} className="relative mb-2 shrink-0 self-end lg:absolute lg:right-0 lg:mb-0 lg:self-auto">
        <Button ref={filterButton} variant="secondary" aria-haspopup="dialog" aria-expanded={filterOpen} aria-controls={filterOpen ? 'discover-filters' : undefined} className="!rounded-xl !px-2.5 sm:!px-4" onClick={() => filterOpen ? setFilterOpen(false) : openFilters()}><Icon name="sliders" className="size-4" />Filters{(params.has('min') || params.has('max') || params.has('placeType') || params.has('district') || params.has('guests') || params.has('amenities')) && <span className="rounded-full bg-accent px-1.5 text-xs text-on-accent">{[params.has('min') || params.has('max'), params.has('placeType'), params.has('district'), params.has('guests'), params.has('amenities')].filter(Boolean).length}</span>}</Button>
        {filterOpen && <div className="fixed inset-0 z-[100] grid place-items-center bg-ink/40 p-3 backdrop-blur-[2px] sm:p-6" onMouseDown={(event) => { if (event.target === event.currentTarget) setFilterOpen(false) }}>
          <section id="discover-filters" role="dialog" aria-modal="true" aria-labelledby="discover-filters-title" className="filter-dialog flex h-[min(88dvh,54rem)] w-full max-w-[44rem] flex-col overflow-hidden rounded-[26px] border border-line bg-white shadow-2xl">
            <header className="relative flex h-[68px] shrink-0 items-center justify-center border-b border-line px-14"><h2 id="discover-filters-title" className="text-lg font-semibold tracking-tight text-accent">Filters</h2><button type="button" aria-label="Close filters" className="absolute right-3 grid size-10 place-items-center rounded-full text-muted transition hover:bg-icon hover:text-ink" onClick={() => setFilterOpen(false)} autoFocus><Icon name="close" className="size-5" /></button></header>
            <form className="flex min-h-0 flex-1 flex-col" onSubmit={applyFilters}>
              <div className="filter-dialog-scroll min-h-0 flex-1 overflow-y-auto px-5 sm:px-7">
                {(placeTypeDraft || districtDraft || guestDraft || minPriceDraft || priceDraft || amenitiesDraft.length > 0) && <section className="border-b border-line py-5" aria-labelledby="filter-selected-title"><h3 id="filter-selected-title" className="mb-3 text-lg font-semibold tracking-tight">Selected</h3><div className="flex flex-wrap gap-2">
                  {placeTypeDraft && <button type="button" onClick={() => setPlaceTypeDraft('')} className="filter-chip">{placeTypeDraft}<Icon name="close" className="size-3.5" /></button>}
                  {districtDraft && <button type="button" onClick={() => setDistrictDraft('')} className="filter-chip">{districtDraft}<Icon name="close" className="size-3.5" /></button>}
                  {guestDraft && <button type="button" onClick={() => setGuestDraft('')} className="filter-chip">{guestDraft} {Number(guestDraft) === 1 ? 'guest' : 'guests'}<Icon name="close" className="size-3.5" /></button>}
                  {(minPriceDraft || priceDraft) && <button type="button" onClick={() => { setMinPriceDraft(''); setPriceDraft('') }} className="filter-chip">Nightly price · {minPriceDraft || 'Any'} – {priceDraft || 'Any'}<Icon name="close" className="size-3.5" /></button>}
                  {amenitiesDraft.map((item) => <button key={item} type="button" onClick={() => setAmenitiesDraft((current) => current.filter((amenity) => amenity !== item))} className="filter-chip">{item}<Icon name="close" className="size-3.5" /></button>)}
                </div></section>}
                <section className="border-b border-line py-5" aria-labelledby="recommended-filters-title"><h3 id="recommended-filters-title" className="mb-4 text-lg font-semibold tracking-tight">Recommended for you</h3><div className="grid grid-cols-3 gap-3 sm:gap-4">
                  {[{ name: 'Wi-Fi', icon: 'compass' as const }, { name: 'Pool', icon: 'pool' as const }, { name: 'Air conditioning', icon: 'sun' as const }].map(({ name, icon }) => { const active = amenitiesDraft.includes(name); return <button key={name} type="button" aria-pressed={active} onClick={() => setAmenitiesDraft((current) => active ? current.filter((item) => item !== name) : [...current, name])} className={`filter-recommendation ${active ? 'is-selected' : ''}`}><span className="filter-recommendation-icon"><Icon name={icon} className="size-7" /></span><span className="text-sm font-medium">{name}</span></button> })}
                </div></section>
                <section className="border-b border-line py-5" aria-labelledby="filter-type-title"><h3 id="filter-type-title" className="mb-4 text-lg font-semibold tracking-tight">Type of place</h3><div className="filter-segmented" role="group" aria-label="Type of place">
                  {[['', 'Any'], ['Entire Property', 'Entire property'], ['Private Room', 'Private room'], ['Shared Room', 'Shared room']].map(([value, label]) => <button key={value || 'any'} type="button" aria-pressed={placeTypeDraft === value} onClick={() => setPlaceTypeDraft(value)} className={`filter-segment ${placeTypeDraft === value ? 'is-selected' : ''}`}>{label}</button>)}
                </div></section>
                <section className="border-b border-line py-5" aria-labelledby="filter-price-title"><h3 id="filter-price-title" className="mb-2 text-lg font-semibold tracking-tight">Price per night</h3><p className="text-sm text-muted">Nightly prices before taxes and fees</p>
                  <div className="filter-price-chart" aria-hidden="true">{[5,8,12,18,26,34,47,63,80,57,43,51,68,73,59,46,38,50,42,32,27,36,23,19,28,18,24,14,20,12,16,9].map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}</div>
                  <div className="filter-price-slider" style={{ background: `linear-gradient(to right, var(--color-line) 0%, var(--color-accent) ${Math.min(100, Math.max(0, Number(minPriceDraft || 0) / 3))}%, var(--color-accent) ${Math.min(100, Math.max(0, Number(priceDraft || 300) / 3))}%, var(--color-line) 100%)` }}>
                    <input aria-label="Minimum nightly price slider" type="range" min="0" max="300" step="1" value={Math.min(300, Number(minPriceDraft || 0))} onChange={(event) => setMinPriceDraft(String(Math.min(Number(event.target.value), Number(priceDraft || 300))))} />
                    <input aria-label="Maximum nightly price slider" type="range" min="0" max="300" step="1" value={Math.min(300, Number(priceDraft || 300))} onChange={(event) => setPriceDraft(String(Math.max(Number(event.target.value), Number(minPriceDraft || 0))))} />
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-3"><Field id="filter-min-price" label="Minimum"><Input id="filter-min-price" type="number" min="0" step="1" placeholder="No minimum" value={minPriceDraft} onChange={(event) => setMinPriceDraft(event.target.value)} /></Field><Field id="filter-max-price" label="Maximum"><Input id="filter-max-price" type="number" min="0" step="1" placeholder="No maximum" value={priceDraft} onChange={(event) => setPriceDraft(event.target.value)} /></Field></div>
                </section>
                <section className="border-b border-line py-5" aria-labelledby="filter-details-title"><h3 id="filter-details-title" className="mb-4 text-lg font-semibold tracking-tight">More options</h3><div className="grid gap-4 sm:grid-cols-2"><Field id="filter-district" label="District"><select id="filter-district" className={`${selectStyle} w-full`} value={districtDraft} onChange={(event) => setDistrictDraft(event.target.value)}><option value="">Any district</option>{districts.map((item) => <option key={item}>{item}</option>)}</select></Field><Field id="filter-guests" label="Guests"><Input id="filter-guests" type="number" min={1} max={6} step={1} placeholder="Any number" value={guestDraft} onChange={(event) => setGuestDraft(event.target.value)} /></Field></div></section>
                <section className="py-5" aria-labelledby="filter-amenities-title"><h3 id="filter-amenities-title" className="mb-4 text-lg font-semibold tracking-tight">Amenities</h3><div className="flex flex-wrap gap-2">{['Wi-Fi', 'Pool', 'Kitchen', 'Air conditioning', 'Free parking', 'Beach access'].map((item) => { const active = amenitiesDraft.includes(item); return <label key={item} className={`filter-amenity ${active ? 'is-selected' : ''}`}><input type="checkbox" className="size-4 accent-accent" checked={active} onChange={() => setAmenitiesDraft((current) => active ? current.filter((amenity) => amenity !== item) : [...current, item])} />{item}</label> })}</div></section>
              </div>
              <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-line bg-white px-5 py-4 sm:px-7"><Button type="button" variant="quiet" className="!px-2 underline underline-offset-4" onClick={clearFilters}>Clear all</Button><Button type="submit" className="!rounded-xl">Show {filtered.length} {filtered.length === 1 ? 'stay' : 'stays'}</Button></footer>
            </form>
          </section>
        </div>}
      </div>}
    </div>}
    {map || saved ? <div className={map ? 'mt-5' : ''}><PageHeading eyebrow="Southern Province, Sri Lanka" title={saved ? 'Your wishlist' : 'Search the south'}>{saved ? 'All the stays you’ve saved.' : 'Browse stays in Galle, Matara, and Hambantota.'}</PageHeading></div> :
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
          <Link className={`${textLink} underline`} to={`/stays/${shownPin.property.id}?${params.toString()}`} target="_blank" rel="noopener noreferrer">View stay <Icon name="arrow" className="ml-2 size-4" /></Link>
        </div>}
        {outside ? <div className="mt-3 lg:hidden">{results}</div> : visible.length === 0 && <p role="status" className="mt-3 text-sm text-muted">No stays in this map area. Zoom out or change your filters.</p>}
      </section>
    </div> : results}
    {!map && !saved && <Experiences />}
    </>}
  </main>
}

export function TravelerGate({ children, shared = false }: { children: ReactNode; shared?: boolean }) {
  const { account, authLoading, mode } = useDemo()
  const location = useLocation()
  if (authLoading) return <LoadingState>Restoring your session…</LoadingState>
  if (!account) return <Navigate replace to="/login" state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }} />
  if (account.verification !== 'Verified') return <Navigate replace to="/verify" />
  if (!shared && mode !== 'Traveler') return <Navigate replace to="/workspace" />
  return children
}
