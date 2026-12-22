import type { Search, Stay } from "../data/stays"
import { featuredLocation } from "../data/stays"
import { Icon } from "../components/Icon"
import { Photo } from "../components/Photo"
import HomeListingCard from "../components/HomeListingCard"
import { ExperiencesSection } from "../components/ExperiencesSection"
import { shell, quiet } from "../styles/classes"

type HomePageProps = { all: boolean; search: Search | null; matches: Stay[]; featured: Stay[]; reset: () => void; saved: string[]; toggle: (id: string) => void }

export function HomePage({ all, search, matches, featured, reset, saved, toggle }: HomePageProps) {
  return <main className="grow">
      <section aria-labelledby="hero-title" className="relative isolate bg-[#203847] text-white">
        <Photo image="dolomites" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[center_49%]" />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#111c29e8_0%,#111c29bc_30%,#111c294a_65%,#111c2920_100%)]" />
        <div className={`${shell} relative flex min-h-[398px] flex-col items-start justify-center pb-13 pt-10 sm:min-h-[402px] sm:pb-17`}>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/35 bg-[#22394f] px-3.5 py-2 text-xs font-bold tracking-[.13em] text-icon"><Icon name="compass" size={15} /> THE STAY IS THE GETAWAY</span>
          <h1 id="hero-title" className="mt-5 text-[clamp(2.6rem,5.1vw,4.55rem)] leading-[1.06] font-bold tracking-[-.07em]">Find your next<br /><span className="text-[#ffe181]">favorite place.</span></h1>
          <p className="mt-5 max-w-[390px] text-base leading-7 text-icon sm:text-[17px]">From surf-kissed coasts to Yala's wilderness, discover stays worth remembering.</p>
          <div className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-[#203440] px-3 py-1.5 text-sm text-white sm:absolute sm:right-12 sm:bottom-[72px] sm:mt-0"><Icon name="pin" size={15} />{featuredLocation}</div>
        </div>
      </section>

      <div className={shell}>
        <section id="stays" aria-labelledby="stays-title" className="scroll-mt-36 pt-8 pb-8 sm:pt-9">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <div><h2 id="stays-title" tabIndex={-1} className="text-[26px] leading-tight font-bold tracking-[-.055em] sm:text-[32px]">{search ? 'Search results' : all ? 'All stays' : 'Stays in the south'}</h2>
              <p aria-live="polite" className="mt-1.5 text-sm leading-5 text-muted">{search || all ? `${matches.length} ${matches.length === 1 ? 'stay' : 'stays'}${search?.where.trim() ? ` matching “${search.where.trim()}”` : ' to explore'}${search?.guests ? ` for ${search.guests} ${search.guests === '1' ? 'guest' : 'guests'}` : ''}.` : '3 stays across the Southern Province'}</p>
              {search && (search.start || search.end) && <p className="mt-1 text-sm text-muted">Dates are used for estimates, not live availability.</p>}
            </div>
            {(search || all) && <button type="button" onClick={reset} className={`${quiet} border border-line bg-white text-winter`}>{search ? 'Reset filters' : 'Show featured'}</button>}
          </div>
          {featured.length ? <div className="grid gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">{(search || all ? featured : featured.slice(0, 3)).map((stay) => <HomeListingCard key={stay.id} stay={stay} saved={saved.includes(stay.id)} toggle={() => toggle(stay.id)} />)}</div> : <div className="rounded-2xl border border-dashed border-line bg-white p-8 text-center"><p className="font-bold">No stays found</p><p className="mt-2 text-sm text-muted">Try another destination or a smaller guest count.</p></div>}
        </section>
        {!search && !all && <ExperiencesSection />}
        {!search && !all && <section aria-labelledby="explore-map-title" className="relative isolate mt-8 mb-12 flex flex-col gap-5 overflow-hidden rounded-[20px] border border-[#ffffff33] p-5 py-8 text-white shadow-[0_12px_32px_#20384730] sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:py-10">
          <Photo image="dolomites" alt="" className="absolute inset-0 -z-20 size-full object-cover object-[center_55%]" />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#111c29e8_0%,#14283ad1_45%,#23476eb3_100%)]" />
          <div className="flex items-center gap-4"><span className="grid size-14 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/15 text-white shadow-sm backdrop-blur-sm"><Icon name="map" size={27} /></span><div><h2 id="explore-map-title" className="text-2xl font-bold tracking-[-.045em]">Explore map</h2><p className="mt-1 max-w-xl text-sm leading-6 text-white/85">Find your next stay across the Southern Province of Sri Lanka.</p></div></div>
          <a href="#/explore" className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-ink transition hover:bg-[#e9f0fb]">Explore map <Icon name="arrow" size={17} /></a>
        </section>}
      </div>
    </main>
}
