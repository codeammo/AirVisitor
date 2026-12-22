import { Page } from "../components/Page"
import { Photo } from "../components/Photo"
import { ExperiencesSection } from "../components/ExperiencesSection"
import { experiences } from "../data/experiences"
import { money } from "../data/stays"
import { Icon } from "../components/Icon"

export function ExperiencesPage() {
  return <main className="mx-auto w-full max-w-[1440px] grow px-5 py-6 sm:px-8 lg:px-12">
    <ExperiencesSection standalone />
  </main>
}

export default function ExperiencePage({ experience }: { experience: typeof experiences[number] }) {
  return <Page title={experience.title} intro={`${experience.kind} · ${experience.town}, ${experience.district}`}>
    <Photo image={experience.image} alt={experience.alt} className="aspect-[2/1] max-h-[480px] w-full rounded-2xl object-cover" />
    <div className="mt-6 max-w-2xl space-y-4">
      <p className="text-sm text-muted">{experience.duration} · Hosted by {experience.host}</p>
      <p className="text-base leading-7">{experience.description}</p>
      <p className="text-sm"><strong>{money(experience.price)}</strong> <span className="text-muted">/ person</span></p>
      <a href="#/experiences" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold hover:bg-icon"><span className="rotate-180"><Icon name="arrow" size={17} /></span>All experiences</a>
    </div>
  </Page>
}
