import { useState } from "react"
import { Brand } from "./Brand"
import { Icon } from "./Icon"
import { shell, quiet } from "../styles/classes"

type SiteHeaderProps = { pageTitle: string | null; panel: string | null; login: boolean; savedCount: number }

export function SiteHeader({ pageTitle, panel, login, savedCount }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  return (<>
    <header className="border-b border-line bg-white">
      <div className={`${shell} relative flex min-h-[72px] flex-wrap items-center justify-between gap-x-2 py-2 sm:min-h-[76px]`}>
        <Brand header />
        <nav aria-label="Main navigation" className="ml-auto flex items-center gap-1 sm:gap-4">
          <a href="#/explore" aria-current={!pageTitle || pageTitle === 'Explore stays' ? 'page' : undefined} className={`${quiet} hidden sm:inline-flex ${!pageTitle || pageTitle === 'Explore stays' ? 'text-winter' : ''}`}>Explore</a>
          <a href="#/profile" aria-label="Traveler profile" aria-current={login ? 'page' : undefined} className={`grid size-11 shrink-0 place-items-center rounded-full text-winter hover:bg-[#eff5ff] ${login ? 'bg-[#eff5ff]' : 'bg-white'}`}><Icon name="profile" size={21} /></a>
          <button type="button" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="header-menu" onClick={() => setMenuOpen((open) => !open)} className={`grid size-11 place-items-center rounded-xl text-winter transition hover:bg-[#eff5ff] ${menuOpen ? 'bg-[#eff5ff]' : 'bg-white'}`}><Icon name={menuOpen ? 'close' : 'menu'} size={20} /></button>
        </nav>
        {menuOpen && <div id="header-menu" className="absolute top-full right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-white p-2 shadow-[0_12px_32px_#25334a19]">
          <a href="#/saved" aria-current={panel === 'saved' ? 'page' : undefined} onClick={() => setMenuOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold transition hover:bg-[#eff5ff] ${panel === 'saved' ? 'bg-[#eff5ff] text-winter' : ''}`}><Icon name="heart" size={18} />Saved{savedCount > 0 && <span className="ml-auto rounded-full bg-icon px-1.5 text-xs">{savedCount}</span>}</a>
          <a href="#/trips" aria-current={panel === 'trips' ? 'page' : undefined} onClick={() => setMenuOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold transition hover:bg-[#eff5ff] ${panel === 'trips' ? 'bg-[#eff5ff] text-winter' : ''}`}><Icon name="calendar" size={18} />My trips</a>
          <a href="#/login" onClick={() => setMenuOpen(false)} className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold transition hover:bg-[#eff5ff]"><Icon name="home" size={18} />Become a host</a>
        </div>}
      </div>
    </header>
  </>)
}
