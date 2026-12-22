import type { ReactNode } from "react"
import type { IconName } from "./Icon"
import { Icon } from "./Icon"
import { shell, primary, quiet } from "../styles/classes"

export function Page({ title, intro, action, children }: { title: string; intro?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return <main className={`${shell} grow pb-14 pt-5 sm:pb-18 sm:pt-8`} aria-labelledby="page-title">
    <a href="#stays" className={`${quiet} -ml-3 text-winter`}><span className="rotate-180"><Icon name="arrow" size={17} /></span> Back to explore</a>
    <div className="mb-6 mt-2 flex flex-wrap items-end justify-between gap-4">
      <div><h1 id="page-title" tabIndex={-1} className="text-[clamp(2rem,5vw,3.25rem)] font-bold leading-tight tracking-[-.055em]">{title}</h1>
        {intro && <div className="mt-2 text-sm leading-6 text-muted">{intro}</div>}</div>
      {action}
    </div>
    {children}
  </main>
}

export function EmptyPage({ icon, title, description }: { icon: IconName; title: string; description: string }) {
  return <div className="rounded-[20px] border border-line bg-white p-8 text-center sm:p-12">
    <span className="mx-auto grid size-12 place-items-center rounded-xl bg-icon text-winter"><Icon name={icon} size={23} /></span>
    <h2 className="mt-4 text-xl font-bold tracking-tight">{title}</h2>
    <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
    <a href="#stays" className={`${primary} mt-5`}>Explore stays <Icon name="arrow" size={17} /></a>
  </div>
}

export function SearchField({ icon, label, divider, children }: { icon: IconName; label: string; divider?: boolean; children: ReactNode }) {
  return <label className={`flex min-h-[64px] min-w-0 items-center gap-3 rounded-lg bg-[#f8fafc] px-3 lg:rounded-none lg:bg-white lg:px-4 ${divider ? 'lg:border-r lg:border-line' : ''}`}>
    <span className="text-winter"><Icon name={icon} size={20} /></span>
    <span className="min-w-0 flex-1 pt-1"><span className="block text-sm leading-4 font-bold">{label}</span>{children}</span>
  </label>
}
