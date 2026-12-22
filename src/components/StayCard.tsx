import type { Stay } from "../data/stays"
import { money } from "../data/stays"
import { Icon } from "./Icon"
import { Photo } from "./Photo"

export function StayCard({ stay, saved, toggle }: { stay: Stay; saved: boolean; toggle: () => void }) {
  return <article className="relative flex h-full flex-col overflow-hidden rounded-[20px] border border-line bg-white shadow-[0_3px_12px_#202c4a09] transition hover:shadow-[0_8px_24px_#202c4a18]">
    <a href={`#/stay/${stay.id}`} className="flex h-full w-full flex-col text-left focus-visible:-outline-offset-4" aria-label={`View ${stay.name}`}>
      <div className="relative">
        <Photo image={stay.img} alt="" className="aspect-[1.68] w-full object-cover" />
        {stay.label && <span className="absolute top-3.5 left-3.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-ink">{stay.label}</span>}
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-2 min-h-12 text-[16px] font-bold tracking-[-.035em]">{stay.name}</h3>
          <span className="mt-1 flex shrink-0 items-center gap-1.5 text-sm font-bold"><span className="text-summer"><Icon name="star" size={15} filled /></span>{stay.rating}</span>
        </div>
        <p className="mt-1 flex min-h-5 items-center gap-1.5 truncate text-[13px] text-muted"><Icon name="pin" size={14} />{stay.location}</p>
        <div className="mt-auto flex items-center justify-between border-t border-line pt-3"><span className="text-autumn"><strong className="text-sm">{money(stay.price)}</strong><span className="text-[13px] text-autumn/80"> / night</span></span><span className="text-winter"><Icon name="chevron" size={17} /></span></div>
      </div>
    </a>
    <button type="button" onClick={toggle} aria-pressed={saved} aria-label={`${saved ? 'Remove' : 'Save'} ${stay.name}${saved ? ' from saved stays' : ''}`} className={`absolute top-3 right-3 grid size-11 cursor-pointer place-items-center rounded-full bg-white shadow-sm hover:bg-icon ${saved ? 'text-winter' : 'text-ink'}`}><Icon name="heart" size={19} filled={saved} /></button>
  </article>
}
