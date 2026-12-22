import { useEffect, useRef, useState, type FormEvent } from "react"
import { Icon } from "./Icon"
import { nextDay, type Search } from "../data/stays"

type Segment = "where" | "start" | "end" | "guests"
const segments: { id: Segment; label: string; hint: string }[] = [
  { id: "where", label: "Where", hint: "Southern Province" },
  { id: "start", label: "Check in", hint: "Add date" },
  { id: "end", label: "Check out", hint: "Add date" },
  { id: "guests", label: "Who", hint: "Add guests" },
]

export default function HeaderSearch({ form, update, today, onSearch }: {
  form: Search
  update: (key: keyof Search, value: string) => void
  today: string
  onSearch: () => void
}) {
  const [active, setActive] = useState<Segment | "mobile" | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!active) return
    root.current?.querySelector<HTMLElement>("[data-search-panel] input, [data-search-panel] select")?.focus()
    const dismiss = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setActive(null)
    }
    document.addEventListener("pointerdown", dismiss)
    return () => document.removeEventListener("pointerdown", dismiss)
  }, [active])
  const close = () => {
    root.current?.querySelector<HTMLElement>(`[data-segment="${active}"]`)?.focus()
    setActive(null)
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    setActive(null)
    onSearch()
  }
  const display = (id: Segment) => {
    const value = form[id]
    if (!value) return ""
    if (id === "guests") return `${value} ${value === "1" ? "guest" : "guests"}`
    if (id === "start" || id === "end") return new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(new Date(`${value}T12:00:00`))
    return value
  }
  const field = (id: Segment, prefix: string) => {
    const label = segments.find((segment) => segment.id === id)!.label
    const inputClass = "mt-2 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"
    return <label key={id} className="block text-sm font-bold" htmlFor={`${prefix}-${id}`}>{label}
      {id === "guests" ? <select id={`${prefix}-${id}`} className={inputClass} value={form.guests} onChange={(event) => update(id, event.target.value)}>
        <option value="">Add guests</option>{Array.from({ length: 6 }, (_, index) => <option key={index} value={index + 1}>{index + 1} {index ? "guests" : "guest"}</option>)}
      </select> : <input id={`${prefix}-${id}`} className={inputClass} type={id === "where" ? "search" : "date"} placeholder={id === "where" ? "Southern Province" : undefined}
        min={id === "start" ? today : id === "end" ? (form.start ? nextDay(form.start) : nextDay(today)) : undefined}
        value={form[id]} onChange={(event) => update(id, event.target.value)} />}
    </label>
  }
  return <div ref={root} className="relative w-full min-w-0" onKeyDown={(event) => { if (event.key === "Escape" && active) { event.preventDefault(); close() } }}>
    <form role="search" aria-label="Search stays" onSubmit={submit} className="hidden items-center rounded-full border border-line bg-white p-1.5 shadow-sm lg:flex">
      {segments.map(({ id, label, hint }, index) => <div key={id} className={`min-w-0 ${index === 0 ? "flex-[1.6]" : "flex-1 border-l border-line"}`}>
        <button type="button" data-segment={id} aria-expanded={active === id} onClick={() => setActive(active === id ? null : id)}
          className={`flex min-h-12 w-full cursor-pointer flex-col justify-center rounded-full px-3 text-left text-sm leading-tight xl:px-4 xl:text-base ${active === id ? "bg-icon" : "hover:bg-icon"}`}>
          <span className="font-bold whitespace-nowrap">{label}</span><span className="max-w-full truncate text-muted">{display(id) || hint}</span>
        </button>
        {active === id && <div data-search-panel className="absolute inset-x-0 top-full z-40 mt-2 space-y-3 rounded-2xl border border-line bg-white p-4 shadow-xl">
          {field(id, "desktop-search")}
          <div className="flex justify-end"><button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-lg px-4 text-sm font-bold hover:bg-icon">Done</button></div>
        </div>}
      </div>)}
      <button type="submit" aria-label="Search stays" className="ml-1 grid size-12 shrink-0 cursor-pointer place-items-center rounded-full bg-[var(--season-accent,#426ab3)] text-[var(--season-on-accent,white)] hover:brightness-95"><Icon name="search" size={21} /></button>
    </form>
    <button type="button" data-segment="mobile" aria-expanded={active === "mobile"} onClick={() => setActive(active === "mobile" ? null : "mobile")} className="flex min-h-12 w-full cursor-pointer items-center gap-3 rounded-full border border-line bg-white px-4 text-left shadow-sm lg:hidden">
      <Icon name="search" size={20} /><span className="min-w-0"><span className="block truncate text-sm font-bold">{form.where || "Southern Province"}</span><span className="block truncate text-xs text-muted">{form.start || form.end ? "Selected dates" : "Add dates"} · {display("guests") || "Add guests"}</span></span>
    </button>
    {active === "mobile" && <form role="search" aria-label="Search stays" data-search-panel onSubmit={submit} className="absolute inset-x-0 top-full z-40 mt-2 space-y-3 rounded-2xl border border-line bg-white p-4 shadow-xl lg:hidden">
      {segments.map(({ id }) => field(id, "mobile-search"))}
      <button className="min-h-11 w-full cursor-pointer rounded-xl bg-[var(--season-accent,#426ab3)] text-[var(--season-on-accent,white)]">Search stays</button>
    </form>}
  </div>
}
