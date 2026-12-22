import { useState } from "react"
import { Photo } from "./Photo"
import { Icon } from "./Icon"
import { money, type Stay } from "../data/stays"

export default function HomeListingCard({ stay, saved, toggle }: { stay: Stay; saved: boolean; toggle: () => void }) {
  return <article className="min-w-0">
    <div className="relative rounded-2xl bg-icon">
      <a href={`#/stay/${stay.id}`} aria-label={`View ${stay.name}`} className="block rounded-2xl">
        <Photo image={stay.img} alt="" className="aspect-square w-full rounded-2xl object-cover" />
      </a>
      <button type="button" onClick={toggle} aria-pressed={saved} aria-label={`${saved ? "Remove" : "Save"} ${stay.name}`} className="absolute top-2 right-2 grid size-11 cursor-pointer place-items-center rounded-full bg-white text-ink shadow-sm hover:bg-icon">
        <Icon name="heart" size={21} filled={saved} />
      </button>
    </div>
    <div className="pt-3">
      <div className="flex items-start justify-between gap-2 text-sm font-bold">
        <span className="min-w-0">{stay.location}</span>
        <span className="inline-flex shrink-0 items-center gap-1"><Icon name="star" size={14} filled />{stay.rating}</span>
      </div>
      <a href={`#/stay/${stay.id}`} className="mt-0.5 flex min-h-11 flex-col justify-center rounded-sm text-sm leading-snug hover:underline">
        <h3>{stay.name}</h3><p className="text-muted">Entire property or private rooms</p>
      </a>
      <p className="mt-1.5 text-sm"><strong>{money(stay.price)}</strong> <span className="text-muted">/ night</span></p>
    </div>
  </article>
}
