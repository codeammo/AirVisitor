import { Photo } from "./Photo"
import { Icon } from "./Icon"
import { experiences } from "../data/experiences"

export function ExperiencesSection({ standalone = false }: { standalone?: boolean }) {
  return <section className={standalone ? "pt-6" : "border-t border-line pt-7 pb-12"} aria-labelledby="experiences-heading">
    <p className="text-sm font-bold text-muted">Beyond your stay</p>
    <h2 id="experiences-heading" className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Experiences in the south</h2>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="mt-2 text-sm text-muted">Get to know the coast with a local guide.</p>
      {!standalone && <a href="#/experiences" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-icon">See all experiences <Icon name="arrow" size={16} /></a>}
    </div>
    <div className="mt-5 grid gap-x-5 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
      {experiences.map((item) => <article key={item.id} className="min-w-0">
        <a href={`#/experience/${item.id}`} aria-label={item.title} className="block rounded-2xl"><Photo image={item.image} alt={item.alt} className="aspect-[2/1] w-full rounded-2xl object-cover" /></a>
        <div className="min-w-0 pt-3">
          <p className="text-sm text-muted">{item.kind} · {item.town}</p>
          <h3 className="mt-1 text-sm font-bold">{item.title}</h3>
          <a href={`#/experience/${item.id}`} className="inline-flex min-h-11 items-center rounded-md text-sm font-bold underline underline-offset-4">View experience</a>
        </div>
      </article>)}
    </div>
  </section>
}
