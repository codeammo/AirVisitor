import BrandMark from "../brand-mark"
import { useEffect, useRef, useState } from "react"
import { Icon } from "./Icon"
import HeaderSearch from "./HeaderSearch"
import type { Search } from "../data/stays"

function HomeBrand() {
  return <a href="#" aria-label="Air Visitor home" className="inline-flex min-h-11 shrink-0 items-center gap-3 rounded-lg">
    <BrandMark />
    <span className="text-[22px] leading-none font-bold tracking-[-.055em] whitespace-nowrap">Air Visitor<span className="text-[var(--season-accent,#426ab3)]">.</span></span>
  </a>
}

export default function HomeHeader({ form, update, today, onSearch, email, onSignOut }: {
  form: Search
  update: (key: keyof Search, value: string) => void
  today: string
  onSearch: () => void
  email: string
  onSignOut: () => void
}) {
  const [menu, setMenu] = useState(false)
  const menuRoot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!menu) return
    const dismiss = (event: PointerEvent) => { if (!menuRoot.current?.contains(event.target as Node)) setMenu(false) }
    document.addEventListener("pointerdown", dismiss)
    return () => document.removeEventListener("pointerdown", dismiss)
  }, [menu])
  const menuLink = "flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-icon"
  return <header className="sticky top-0 z-30 border-b border-line bg-white">
    <div className="mx-auto grid min-h-[80px] w-full max-w-[1600px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-5 py-2.5 sm:px-9 lg:grid-cols-[minmax(145px,1fr)_minmax(0,760px)_minmax(112px,1fr)] lg:gap-x-6 lg:px-12">
      <div className="col-start-1 row-start-1"><HomeBrand /></div>
      <div className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
        <HeaderSearch form={form} update={update} today={today} onSearch={onSearch} />
      </div>
      <div ref={menuRoot} className="relative col-start-2 row-start-1 flex items-center justify-end lg:col-start-3" onKeyDown={(event) => {
        if (event.key === "Escape" && menu) { setMenu(false); menuRoot.current?.querySelector("button")?.focus() }
      }}>
        <button type="button" aria-label="Open account menu" aria-expanded={menu} onClick={() => setMenu(!menu)} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white py-1 pr-1 pl-3 hover:shadow-sm">
          <Icon name="menu" size={17} />
          <span className="grid size-8 place-items-center rounded-full bg-ink text-sm font-bold text-white">{email ? email[0].toUpperCase() : <Icon name="profile" size={18} />}</span>
        </button>
        {menu && <nav aria-label="Account menu" className="absolute top-full right-0 z-40 mt-2 w-56 rounded-2xl border border-line bg-white p-2 shadow-xl" onClick={() => setMenu(false)}>
          {email ? <>
            <p className="break-all border-b border-line px-3 py-2 text-sm text-muted">{email}</p>
            <a href="#/profile" className={menuLink}><Icon name="profile" size={18} />Profile</a>
          </> : <><a href="#/login" className={menuLink}>Sign in</a><a href="#/sign-up" className={menuLink}>Create account</a></>}
          <a href="#/saved" className={menuLink}><Icon name="heart" size={18} />Saved stays</a>
          <a href="#/trips" className={menuLink}><Icon name="calendar" size={18} />My trips</a>
          <a href="#/login" className={menuLink}><Icon name="home" size={18} />Host sign in</a>
          {email && <button type="button" onClick={onSignOut} className={`${menuLink} w-full cursor-pointer border-t border-line`}>Sign out</button>}
        </nav>}
      </div>
    </div>
  </header>
}

