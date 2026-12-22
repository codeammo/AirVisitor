import { useEffect, useMemo, useRef, useState } from "react"
import type { Stay } from "../data/stays"
import { Icon } from "../components/Icon"
import { StayCard } from "../components/StayCard"
import { quiet } from "../styles/classes"

const destinations = ["All places", "Galle", "Matara", "Hambantota"]

export function ExplorePage({ stays, saved, toggle }: { stays: Stay[]; saved: string[]; toggle: (id: string) => void }) {
  const [destination, setDestination] = useState("All places")
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [maxPrice, setMaxPrice] = useState(300)
  const [minGuests, setMinGuests] = useState(1)
  const [page, setPage] = useState(1)
  const [columns, setColumns] = useState(2)
  const resultsGrid = useRef<HTMLDivElement>(null)
  const results = useMemo(() => stays.filter((stay) => {
    const matchesDestination = destination === "All places" || stay.location.toLowerCase().includes(destination.toLowerCase())
    return matchesDestination && stay.price <= maxPrice && stay.guests >= minGuests
  }), [stays, destination, maxPrice, minGuests])
  useEffect(() => {
    const grid = resultsGrid.current
    if (!grid) return
    const updateColumns = () => setColumns(Math.max(1, Math.floor((grid.clientWidth + 16) / 266)))
    updateColumns()
    const observer = new ResizeObserver(updateColumns)
    observer.observe(grid)
    return () => observer.disconnect()
  }, [])
  useEffect(() => setPage(1), [destination, maxPrice, minGuests, columns])
  const pageSize = columns * 6
  const pageCount = Math.max(1, Math.ceil(results.length / pageSize))
  const pageResults = results.slice((page - 1) * pageSize, page * pageSize)

  return <main className="grid min-h-0 flex-1 lg:h-[calc(100dvh-76px)] lg:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.1fr)]">
    <section aria-label="Map of Southern Province, Sri Lanka" className="relative mx-4 mt-4 min-h-[260px] overflow-hidden rounded-[20px] bg-[#dce8ef] lg:sticky lg:top-6 lg:my-6 lg:ml-6 lg:mr-0 lg:h-[calc(100dvh-124px)] lg:min-h-0 lg:rounded-[24px]">
      <iframe title="Google Map of Southern Province, Sri Lanka" className="absolute inset-0 size-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src="https://maps.google.com/maps?q=Southern%20Province%2C%20Sri%20Lanka&z=8&output=embed" />
      <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-white/70 bg-white/95 px-4 py-2.5 text-sm font-bold text-ink shadow-md"><span className="flex items-center gap-2"><span className="text-winter"><Icon name="pin" size={17} /></span>Southern Province, Sri Lanka</span></div>
    </section>

    <section aria-labelledby="explore-results-title" className="min-h-0 bg-[#f8fafc] lg:overflow-y-auto">
      <div className="sticky top-0 z-20 border-b border-line bg-[#f8fafc]/95 px-4 py-4 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div><h1 id="explore-results-title" className="text-2xl font-bold tracking-[-.05em]">Explore stays</h1><p className="mt-1 text-sm text-muted">{results.length} places across the Southern Province</p></div>
          <div className="relative">
            <button type="button" aria-expanded={filtersOpen} aria-controls="explore-filter-panel" onClick={() => setFiltersOpen((open) => !open)} className={`${quiet} border border-line bg-white text-winter`}><Icon name="filter" size={17} />Filters</button>
            {filtersOpen && <div id="explore-filter-panel" className="absolute right-0 top-full z-30 mt-2 w-72 rounded-xl border border-line bg-white p-4 shadow-[0_12px_32px_#25334a19]">
              <div className="flex items-center justify-between"><h2 className="font-bold">Filters</h2><button type="button" aria-label="Close filters" onClick={() => setFiltersOpen(false)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-[#eff5ff]"><Icon name="close" size={17} /></button></div>
              <label className="mt-4 block text-sm font-semibold">Maximum price per night <span className="float-right text-winter">${maxPrice}</span><input type="range" min="50" max="300" step="10" value={maxPrice} onChange={(event) => setMaxPrice(Number(event.target.value))} className="mt-3 block w-full accent-[#426ab3]" /></label>
              <label className="mt-4 block text-sm font-semibold">Guests<select value={minGuests} onChange={(event) => setMinGuests(Number(event.target.value))} className="mt-2 block min-h-11 w-full rounded-xl border border-line bg-white px-3 font-normal">{Array.from({ length: 6 }, (_, index) => <option key={index} value={index + 1}>{index + 1}+ guests</option>)}</select></label>
              <button type="button" onClick={() => { setMaxPrice(300); setMinGuests(1); setDestination("All places") }} className="mt-4 min-h-11 w-full rounded-xl border border-line text-sm font-bold text-winter hover:bg-[#eff5ff]">Clear filters</button>
            </div>}
          </div>
        </div>
        <div className="mt-4 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" aria-label="Filter by district">
          {destinations.map((item) => <button key={item} type="button" aria-pressed={destination === item} onClick={() => setDestination(item)} className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-semibold transition ${destination === item ? "border-winter bg-winter text-white" : "border-line bg-white text-ink hover:border-winter hover:text-winter"}`}>{item}</button>)}
        </div>
      </div>

      <div className="p-4 sm:px-4 sm:py-6">
        {results.length ? <>
          <div ref={resultsGrid} className="grid items-stretch justify-start gap-4" style={{ gridTemplateColumns: `repeat(${columns}, 250px)` }}>{pageResults.map((stay) => <StayCard key={stay.id} stay={stay} saved={saved.includes(stay.id)} toggle={() => toggle(stay.id)} />)}</div>
          {pageCount > 1 && <nav aria-label="Explore result pages" className="mt-8 flex items-center justify-center gap-4 border-t border-line pt-5">
            <button type="button" disabled={page === 1} onClick={() => { setPage((current) => Math.max(1, current - 1)); resultsGrid.current?.scrollIntoView({ behavior: "smooth", block: "start" }) }} aria-label="Previous results" className="grid size-11 place-items-center rounded-xl border border-line bg-white text-winter transition hover:bg-[#eff5ff] disabled:cursor-not-allowed disabled:opacity-40"><span className="rotate-180"><Icon name="chevron" size={19} /></span></button>
            <span aria-live="polite" className="text-sm font-semibold text-muted">Page {page} of {pageCount}</span>
            <button type="button" disabled={page === pageCount} onClick={() => { setPage((current) => Math.min(pageCount, current + 1)); resultsGrid.current?.scrollIntoView({ behavior: "smooth", block: "start" }) }} aria-label="Next results" className="grid size-11 place-items-center rounded-xl border border-line bg-white text-winter transition hover:bg-[#eff5ff] disabled:cursor-not-allowed disabled:opacity-40"><Icon name="chevron" size={19} /></button>
          </nav>}
        </> : <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center"><span className="mx-auto grid size-12 place-items-center rounded-xl bg-icon text-winter"><Icon name="compass" size={23} /></span><h2 className="mt-4 font-bold">No stays match these filters</h2><p className="mt-2 text-sm text-muted">Try another district or adjust your filters.</p></div>}
      </div>
    </section>
  </main>
}
