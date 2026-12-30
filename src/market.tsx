import usFlag from 'flag-icons/flags/4x3/us.svg?url'
import gbFlag from 'flag-icons/flags/4x3/gb.svg?url'
import deFlag from 'flag-icons/flags/4x3/de.svg?url'
import nlFlag from 'flag-icons/flags/4x3/nl.svg?url'
import frFlag from 'flag-icons/flags/4x3/fr.svg?url'
import esFlag from 'flag-icons/flags/4x3/es.svg?url'
import arFlag from 'flag-icons/flags/4x3/ar.svg?url'
import mxFlag from 'flag-icons/flags/4x3/mx.svg?url'
import itFlag from 'flag-icons/flags/4x3/it.svg?url'
import ptFlag from 'flag-icons/flags/4x3/pt.svg?url'
import brFlag from 'flag-icons/flags/4x3/br.svg?url'
import noFlag from 'flag-icons/flags/4x3/no.svg?url'
import fiFlag from 'flag-icons/flags/4x3/fi.svg?url'
import seFlag from 'flag-icons/flags/4x3/se.svg?url'
import dkFlag from 'flag-icons/flags/4x3/dk.svg?url'
import czFlag from 'flag-icons/flags/4x3/cz.svg?url'
import huFlag from 'flag-icons/flags/4x3/hu.svg?url'
import roFlag from 'flag-icons/flags/4x3/ro.svg?url'
import jpFlag from 'flag-icons/flags/4x3/jp.svg?url'
import cnFlag from 'flag-icons/flags/4x3/cn.svg?url'
import twFlag from 'flag-icons/flags/4x3/tw.svg?url'
import plFlag from 'flag-icons/flags/4x3/pl.svg?url'
import grFlag from 'flag-icons/flags/4x3/gr.svg?url'
import ruFlag from 'flag-icons/flags/4x3/ru.svg?url'
import trFlag from 'flag-icons/flags/4x3/tr.svg?url'
import bgFlag from 'flag-icons/flags/4x3/bg.svg?url'
import saFlag from 'flag-icons/flags/4x3/sa.svg?url'
import myFlag from 'flag-icons/flags/4x3/my.svg?url'
import lkFlag from 'flag-icons/flags/4x3/lk.svg?url'
import inFlag from 'flag-icons/flags/4x3/in.svg?url'
import idFlag from 'flag-icons/flags/4x3/id.svg?url'
import krFlag from 'flag-icons/flags/4x3/kr.svg?url'
import thFlag from 'flag-icons/flags/4x3/th.svg?url'
import vnFlag from 'flag-icons/flags/4x3/vn.svg?url'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { textLink } from './auth-pages'
import { useDemo, type Mode } from './demo-account'
import { BookingsPage } from './booking-pages'
import HeaderSearch from './header-search'
import ErrorPage from './error-page'
import { HostCalendar } from './host-calendar'
import { CoHosts, HostExperiences, Invitations, NoPermission } from './host-management'
import { Payouts } from './host-payouts'
import { managementTools } from './host-operations'
import { HostDashboard, HostInbox, HostListings, HostReservations } from './host-workspace'
import { HostProperties } from './host-properties'
import { Discover, TravelIcon } from './traveler-discover'
import { ExperiencesPage, MessagesPage, PaymentsPage } from './traveler-services'
import { useTraveler } from './traveler-state'
import { Icon, LoadingState, Modal, StatusBadge } from './ui'
import { SignOutDialog } from './sign-out-dialog'

const navigation = {
  Traveler: [{ id: 'stays', name: 'Explore stays' }, { id: 'experiences', name: 'Experiences' }, { id: 'wishlist', name: 'Wishlist' }, { id: 'trips', name: 'My bookings' }, { id: 'messages', name: 'Messages' }, { id: 'payments', name: 'Payments' }],
  Host: [{ id: 'dashboard', name: 'Dashboard' }, ...managementTools],
  'Co-host': [{ id: 'dashboard', name: 'Dashboard' }, { id: 'properties', name: 'Shared properties' }, ...managementTools.filter((tool) => tool.id !== 'listings' && tool.id !== 'host-experiences'), { id: 'invitations', name: 'Invitations' }],
} satisfies Record<Mode, { id: string; name: string }[]>

const mobileTabs = [
  { id: 'stays', label: 'Explore', icon: <Icon name="search" />, matches: /^\/(?:search|stays|experiences)(?:\/|$)|^\/workspace\/(?:stays|experiences)$/ },
  { id: 'wishlist', label: 'Wishlist', icon: <TravelIcon name="heart" />, matches: /^\/workspace\/wishlist$/ },
  { id: 'trips', label: 'Bookings', icon: <TravelIcon name="calendar" />, matches: /^\/(?:bookings|requests|checkout)\/|^\/workspace\/trips$/ },
  { id: 'messages', label: 'Messages', icon: <Icon name="message" />, matches: /^\/messages\/|^\/workspace\/messages$/ },
  { id: 'profile', label: 'Profile', icon: <Icon name="user" />, matches: /^\/profile$/ },
]
const menuLink = 'flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 text-left text-sm font-bold hover:bg-icon'
const currencyList = [
  { code: 'SGD', name: 'Singapore Dollar' },
  { code: 'HOST', name: "Property's Currency" },
  { code: 'ARS', name: 'Argentine Peso' },
  { code: 'AUD', name: 'Australian Dollar' },
  { code: 'AZN', name: 'Azerbaijani Manat' },
  { code: 'BHD', name: 'Bahraini Dinar' },
  { code: 'BRL', name: 'Brazilian Real' },
  { code: 'CAD', name: 'Canadian Dollar' },
  { code: 'CLP', name: 'Chilean Peso' },
  { code: 'CNY', name: 'Chinese Yuan' },
  { code: 'COP', name: 'Colombian Peso' },
  { code: 'CZK', name: 'Czech Koruna' },
  { code: 'DKK', name: 'Danish Krone' },
  { code: 'EGP', name: 'Egyptian Pound' },
  { code: 'EUR', name: 'Euro' },
  { code: 'FJD', name: 'Fijian Dollar' },
  { code: 'GEL', name: 'Georgian Lari' },
  { code: 'GBP', name: 'Pound Sterling' },
  { code: 'HKD', name: 'Hong Kong Dollar' },
  { code: 'HUF', name: 'Hungarian Forint' },
  { code: 'ISK', name: 'Icelandic Króna' },
  { code: 'USD', name: 'U.S. Dollar' },
] as const
const suggestedCurrencies = ['AUD', 'CAD', 'EUR', 'GBP', 'USD']
const languageList = [
  { code: 'en-US', name: 'English (US)', flag: '🇺🇸' },
  { code: 'en-GB', name: 'English (UK)', flag: '🇬🇧' },
  { code: 'de-DE', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'nl-NL', name: 'Nederlands', flag: '🇳🇱' },
  { code: 'fr-FR', name: 'Français', flag: '🇫🇷' },
  { code: 'es-ES', name: 'Español', flag: '🇪🇸' },
  { code: 'es-AR', name: 'Español (AR)', flag: '🇦🇷' },
  { code: 'es-MX', name: 'Español (MX)', flag: '🇲🇽' },
  { code: 'ca-ES', name: 'Català', flag: '🇪🇸' },
  { code: 'it-IT', name: 'Italiano', flag: '🇮🇹' },
  { code: 'pt-PT', name: 'Português (PT)', flag: '🇵🇹' },
  { code: 'pt-BR', name: 'Português (BR)', flag: '🇧🇷' },
  { code: 'no-NO', name: 'Norsk', flag: '🇳🇴' },
  { code: 'fi-FI', name: 'Suomi', flag: '🇫🇮' },
  { code: 'sv-SE', name: 'Svenska', flag: '🇸🇪' },
  { code: 'da-DK', name: 'Dansk', flag: '🇩🇰' },
  { code: 'cs-CZ', name: 'Čeština', flag: '🇨🇿' },
  { code: 'hu-HU', name: 'Magyar', flag: '🇭🇺' },
  { code: 'ro-RO', name: 'Română', flag: '🇷🇴' },
  { code: 'ja-JP', name: '日本語', flag: '🇯🇵' },
  { code: 'zh-CN', name: '简体中文', flag: '🇨🇳' },
  { code: 'zh-TW', name: '繁體中文', flag: '🇹🇼' },
  { code: 'pl-PL', name: 'Polski', flag: '🇵🇱' },
  { code: 'el-GR', name: 'Ελληνικά', flag: '🇬🇷' },
  { code: 'ru-RU', name: 'Русский', flag: '🇷🇺' },
  { code: 'tr-TR', name: 'Türkçe', flag: '🇹🇷' },
  { code: 'bg-BG', name: 'Български', flag: '🇧🇬' },
  { code: 'ar-SA', name: 'العربية', flag: '🇸🇦' },
  { code: 'ms-MY', name: 'Bahasa Malaysia', flag: '🇲🇾' },
  { code: 'si-LK', name: 'සිංහල', flag: '🇱🇰' },
  { code: 'ta-LK', name: 'தமிழ்', flag: '🇱🇰' },
  { code: 'hi-IN', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'id-ID', name: 'Bahasa Indonesia', flag: '🇮🇩' },
  { code: 'ko-KR', name: '한국어', flag: '🇰🇷' },
  { code: 'th-TH', name: 'ไทย', flag: '🇹🇭' },
  { code: 'vi-VN', name: 'Tiếng Việt', flag: '🇻🇳' },
] as const
const suggestedLanguages = ['en-GB', 'ms-MY', 'zh-CN', 'ja-JP', 'zh-TW', 'si-LK', 'ta-LK']
const flagAssets: Record<string, string> = {
  us: usFlag, gb: gbFlag, de: deFlag, nl: nlFlag, fr: frFlag, es: esFlag, ar: arFlag, mx: mxFlag,
  it: itFlag, pt: ptFlag, br: brFlag, no: noFlag, fi: fiFlag, se: seFlag, dk: dkFlag, cz: czFlag,
  hu: huFlag, ro: roFlag, jp: jpFlag, cn: cnFlag, tw: twFlag, pl: plFlag, gr: grFlag, ru: ruFlag,
  tr: trFlag, bg: bgFlag, sa: saFlag, my: myFlag, lk: lkFlag, in: inFlag, id: idFlag, kr: krFlag,
  th: thFlag, vn: vnFlag,
}

function LanguageSelector() {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState('en-US')
  const language = languageList.find((item) => item.code === selected)!
  const option = (code: string) => {
    const item = languageList.find((entry) => entry.code === code)!
    const active = selected === code
    return <button key={code} type="button" onClick={() => { setSelected(code); setOpen(false) }} aria-pressed={active}
      className={`flex min-h-[60px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${active ? 'border-accent bg-icon text-accent' : 'border-transparent hover:border-line hover:bg-icon'}`}>
      <span className="flex min-w-0 items-center gap-2.5"><img aria-hidden="true" src={flagAssets[item.code.split('-')[1].toLowerCase()]} alt="" className="h-4 w-6 shrink-0 rounded-sm object-cover" /><span className="min-w-0 truncate text-sm font-medium">{item.name}</span></span>
      {active && <Icon name="check" className="size-4 shrink-0 text-accent" />}
    </button>
  }
  return <>
    <button type="button" aria-label={`Language, currently ${language.name}`} onClick={() => setOpen(true)}
      className="inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center gap-1 rounded-full border border-line bg-white px-2.5 text-sm font-semibold text-accent hover:bg-icon sm:px-3">
      <img aria-hidden="true" src={flagAssets[selected.split('-')[1].toLowerCase()]} alt="" className="h-3.5 w-5 rounded-sm object-cover" />
      {selected.split('-')[0].toUpperCase()}
    </button>
    {open && <Modal title="Select your language" onClose={() => setOpen(false)} className="currency-modal-scroll !max-w-5xl !rounded-2xl !p-5 sm:!p-7">
      <p className="mb-5 text-sm leading-relaxed text-muted">Choose the language you’d like to use on Air Visitor.</p>
      <h3 className="mb-2 text-sm font-semibold text-ink">Suggested for you</h3>
      <div className="mb-5 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">{suggestedLanguages.map(option)}</div>
      <h3 className="mb-2 text-sm font-semibold text-ink">All languages</h3>
      <div className="currency-options-scroll grid max-h-[min(48vh,520px)] gap-1 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">{languageList.map((item) => option(item.code))}</div>
    </Modal>}
  </>
}

function CurrencySelector({ initial }: { initial: string }) {
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState(initial)
  const currency = currencyList.find((item) => item.code === selected)
  const choose = (code: string) => { setSelected(code); setOpen(false) }
  const option = (code: string, suggested = false) => {
    const item = currencyList.find((entry) => entry.code === code)!
    const active = selected === code
    return <button key={code} type="button" onClick={() => choose(code)} aria-pressed={active}
      className={`flex min-h-[68px] w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${active ? 'border-accent bg-icon text-accent' : 'border-transparent hover:border-line hover:bg-icon'}`}>
      <span className="min-w-0"><span className="block truncate text-sm font-medium">{item.name}</span><span className="mt-0.5 block text-xs text-muted">{item.code === 'HOST' ? 'Host setting' : item.code}</span></span>
      {active && <Icon name="check" className="size-4 shrink-0 text-accent" />}
    </button>
  }
  return <>
    <button type="button" aria-label={`Currency, currently ${currency?.name ?? selected}`} onClick={() => setOpen(true)}
      className="inline-flex min-h-11 min-w-14 shrink-0 items-center justify-center gap-1 rounded-full border border-line bg-white px-2.5 text-sm font-semibold text-accent hover:bg-icon sm:px-3">
      {selected}
    </button>
    {open && <Modal title="Select your currency" onClose={() => setOpen(false)} className="currency-modal-scroll !max-w-5xl !rounded-2xl !p-5 sm:!p-7">
      <p className="mb-5 max-w-3xl text-sm leading-relaxed text-muted">Where applicable, prices will be shown in the currency you select. The currency used for payment may differ.</p>
      <h3 className="mb-2 text-sm font-semibold text-ink">Suggested for you</h3>
      <div className="mb-5 grid gap-1 sm:grid-cols-2 lg:grid-cols-4">{suggestedCurrencies.map((code) => option(code, true))}</div>
      <h3 className="mb-2 text-sm font-semibold text-ink">All currencies</h3>
      <div className="currency-options-scroll grid max-h-[min(48vh,520px)] gap-1 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-4">{currencyList.map((item) => option(item.code))}</div>
    </Modal>}
  </>
}

const hostNavIcons = {
  dashboard: 'grid', listings: 'home', calendar: 'calendar', reservations: 'clipboard',
  'host-inbox': 'message', payouts: 'wallet', 'co-hosts': 'users', 'host-experiences': 'compass',
  properties: 'home', 'property-management': 'home', invitations: 'mail',
} as const

export function Header({ brand }: { brand: ReactNode }) {
  const demo = useDemo()
  const traveler = useTraveler()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [menu, setMenu] = useState(false)
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [scrolled, setScrolled] = useState(() => window.scrollY > 0)
  const menuRoot = useRef<HTMLDivElement>(null)
  const menuButton = useRef<HTMLButtonElement>(null)
  useEffect(() => { setMenu(false) }, [pathname])
  useEffect(() => {
    if (!menu) return
    function dismiss(event: PointerEvent) {
      if (!menuRoot.current?.contains(event.target as Node)) setMenu(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [menu])
  const waitingInvite = traveler.incomingInvites.some((invite) => invite.status === 'Pending')
  const coHosting = demo.mode === 'Co-host' || traveler.incomingInvites.some((invite) => invite.status === 'Accepted')
  const verified = demo.account?.verification === 'Verified'
  const traveling = demo.mode === 'Traveler'
  const homePage = traveling && pathname === '/workspace/stays'
  const unread = traveler.notices.filter((item) => !item.read).length
  const target = verified ? '/workspace' : '/verify'
  const switchMode = (mode: Mode) => { demo.setMode(mode); setMenu(false) }
  const switchText = traveling ? 'Switch to hosting' : 'Switch to traveling'
  const hostNavigation = !traveling && verified ? navigation[demo.mode].filter((item) => {
    const tool = managementTools.find((entry) => entry.id === item.id)
    return demo.mode !== 'Co-host' || !tool || traveler.managed.some((listing) => traveler.can(listing.id, tool.permission))
  }) : []

  useEffect(() => {
    if (!homePage) { setScrolled(true); return }
    const updateScroll = () => setScrolled(window.scrollY > 0)
    updateScroll()
    window.addEventListener('scroll', updateScroll, { passive: true })
    return () => window.removeEventListener('scroll', updateScroll)
  }, [homePage])

  if (!demo.account) return <header className="mx-auto flex min-h-[74px] w-full max-w-[1600px] items-center justify-between gap-4 px-5 sm:px-9 lg:min-h-[88px] lg:px-12">
    {brand}
  </header>

  return <header className={`sticky top-0 z-30 border-b bg-white transition-colors ${homePage && !scrolled ? 'border-transparent' : 'border-line'}`}>
    <div className={`mx-auto grid min-h-[85px] w-full max-w-[1600px] grid-cols-[1fr_auto] items-center gap-x-3 gap-y-2 px-5 py-2.5 sm:px-9 lg:px-12 ${traveling ? 'lg:grid-cols-[minmax(150px,1fr)_minmax(0,760px)_minmax(210px,1fr)]' : 'lg:grid-cols-[auto_minmax(0,1fr)_auto]'}`}>
      <div className="col-start-1 row-start-1">{brand}</div>
      {traveling ? <div className="col-span-2 row-start-2 min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1"><HeaderSearch key={`${pathname}${search}`} search={search} /></div> : verified && <nav aria-label={`${demo.mode} navigation`} className="col-span-2 row-start-2 flex min-w-0 items-center gap-1 overflow-x-auto pb-1 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:justify-center lg:pb-0">
        {hostNavigation.map((item) => {
          const active = pathname === `/workspace/${item.id}` || pathname.startsWith(`/workspace/${item.id}/`) ||
            (item.id === 'listings' && pathname.startsWith('/workspace/listings/')) ||
            (item.id === 'host-experiences' && pathname.startsWith('/workspace/experiences/'))
          const icon = hostNavIcons[item.id as keyof typeof hostNavIcons] ?? 'grid'
          return <Link key={item.id} to={`/workspace/${item.id}`} aria-label={item.name} title={item.name} aria-current={active ? 'page' : undefined}
            className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold focus-visible:!outline-offset-[-3px] ${active ? 'bg-icon text-accent' : 'text-muted hover:bg-icon hover:text-ink'}`}>
            <Icon name={icon} className="size-5 shrink-0" />{active && <span className="whitespace-nowrap text-accent">{item.name}</span>}
          </Link>
        })}
      </nav>}
      <div className="col-start-2 row-start-1 flex items-center justify-end gap-1 sm:gap-3 lg:col-start-3">
        <Link to={target} onClick={() => switchMode(traveling ? 'Host' : 'Traveler')} aria-label={switchText} title={switchText} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-line text-accent hover:bg-icon"><Icon name="switch" className="size-5" /></Link>
        <LanguageSelector />
        <CurrencySelector initial={demo.currency} />
        <div className="relative" ref={menuRoot} onKeyDown={(event) => {
          if (event.key === 'Escape' && menu) { event.preventDefault(); setMenu(false); menuButton.current?.focus() }
        }}>
          <button ref={menuButton} type="button" className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-line bg-white py-1 pr-1 pl-3 hover:shadow-sm" aria-label="Open account menu" aria-expanded={menu} aria-controls={menu ? 'account-popover' : undefined} onClick={() => setMenu(!menu)}>
            <Icon name="menu" className="size-4" />
            <span className="grid size-8 place-items-center rounded-full bg-ink text-sm font-bold text-white">{demo.account.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
            {(waitingInvite || unread > 0) && <span aria-hidden="true" className="absolute top-0 right-0 size-2.5 rounded-full bg-accent ring-2 ring-white" />}
          </button>
          {menu && <div id="account-popover" aria-label="Your account" role="region" className="absolute top-full right-0 z-10 mt-2 max-h-[calc(100dvh-6rem)] w-72 max-w-[calc(100vw-2.5rem)] overflow-auto rounded-2xl border border-line bg-white p-2 shadow-xl">
            <div className="space-y-1 border-b border-line px-2.5 py-2"><p className="font-bold">{demo.account.name}</p><p className="break-all text-sm text-muted">{demo.account.email}</p><StatusBadge status={demo.account.verification} /></div>
            {coHosting && demo.mode !== 'Co-host' && <Link to={target} onClick={() => switchMode('Co-host')} className={menuLink}>Switch to co-hosting</Link>}
            {demo.mode === 'Co-host' && <Link to={target} onClick={() => switchMode('Host')} className={menuLink}>Switch to hosting</Link>}
            <Link to="/notifications" className={menuLink} onClick={() => setMenu(false)}><Icon name="bell" className="size-4" /> Notifications{unread > 0 && <span className="ml-auto text-muted">{unread} unread</span>}</Link>
            {verified && <Link to="/profile" onClick={() => setMenu(false)} className={menuLink}>Profile and settings</Link>}
            <Link to="/verify" onClick={() => setMenu(false)} className={menuLink}>Identity verification</Link>
            {verified && traveling && <div className="border-t border-line pt-1">{navigation.Traveler.map((item) => <Link key={item.id} to={`/workspace/${item.id}`} className={menuLink} onClick={() => setMenu(false)}>{item.name}</Link>)}</div>}
            <button type="button" className={`${menuLink} border-t border-line`} onClick={() => { setMenu(false); menuButton.current?.focus(); setConfirmSignOut(true) }}>Sign out</button>
          </div>}
        </div>
      </div>
    </div>
    {!verified && <nav aria-label="Account navigation" className="mx-auto flex w-full max-w-[1600px] px-5 sm:px-9 lg:px-12"><Link to="/verify" className={`${textLink} gap-2 border-b-2 border-accent`}><Icon name="shield" className="size-4" /> Verify identity to get started</Link></nav>}
    {confirmSignOut && <SignOutDialog onClose={() => setConfirmSignOut(false)} onConfirm={() => { setConfirmSignOut(false); demo.signOut(); navigate('/login', { replace: true }) }} />}
  </header>
}

export function MobileTabs() {
  const demo = useDemo()
  const { pathname } = useLocation()
  if (demo.mode !== 'Traveler' || demo.account?.verification !== 'Verified') return null
  return <nav aria-label="Traveler navigation" className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(64px+env(safe-area-inset-bottom))] grid-cols-[.9fr_1fr_1.05fr_1.1fr_.95fr] border-t border-line bg-white px-0.5 pb-[env(safe-area-inset-bottom)] lg:hidden">
    {mobileTabs.map(({ id, label, icon, matches }) => {
      const active = matches.test(pathname)
      return <Link key={id} to={id === 'profile' ? '/profile' : `/workspace/${id}`} aria-current={active ? 'page' : undefined} className={`relative flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-sm text-sm leading-tight focus-visible:!outline-offset-[-3px] ${active ? 'font-bold text-ink before:absolute before:top-0 before:h-0.5 before:w-8 before:bg-accent before:content-[""]' : 'text-muted hover:bg-icon'}`}>{icon}{label}</Link>
    })}
  </nav>
}

export function Workspace() {
  const demo = useDemo()
  const traveler = useTraveler()
  const location = useLocation()
  const { section } = useParams()
  const [params] = useSearchParams()
  if (demo.authLoading) return <main className="mx-auto flex w-full max-w-[1440px] flex-1 items-start px-5 py-8 sm:px-9 lg:px-12"><div className="w-full max-w-xl"><LoadingState>Restoring your session…</LoadingState></div></main>
  if (!demo.account) return <Navigate replace to="/login" state={{ returnTo: `${location.pathname}${location.search}${location.hash}` }} />
  if (section === 'invitations') return <Invitations />
  if (demo.account.verification !== 'Verified') return <Navigate replace to="/verify" />
  if (demo.mode === 'Co-host' && !traveler.incomingInvites.some((invite) => invite.status === 'Accepted')) return <NoPermission />
  if (section === 'calendar-sync') {
    const calendarParams = new URLSearchParams(params)
    calendarParams.set('tab', 'sync')
    return <Navigate replace to={`/workspace/calendar?${calendarParams}`} />
  }
  const tool = managementTools.find((item) => item.id === section && item.id !== 'host-experiences')
  const property = params.get('listing')
  if (tool && (property && !traveler.can(property, tool.permission) ||
    demo.mode === 'Co-host' && !traveler.managed.some((listing) => traveler.can(listing.id, tool.permission)))) return <NoPermission />
  const active = navigation[demo.mode].find((item) => item.id === section)
  if (!active) {
    if (section && !Object.values(navigation).some((items) => items.some((item) => item.id === section))) return <ErrorPage status={404} />
    return demo.mode === 'Co-host' && section ? <NoPermission /> : <Navigate replace to={`/workspace/${navigation[demo.mode][0].id}`} />
  }

  if (active.id === 'stays') return <Discover key="discover" />
  if (active.id === 'wishlist') return <Discover key="wishlist" saved />
  if (active.id === 'trips') return <BookingsPage />
  if (active.id === 'experiences') return <ExperiencesPage />
  if (active.id === 'messages') return <MessagesPage />
  if (active.id === 'payments') return <PaymentsPage />
  if (active.id === 'listings' || active.id === 'properties') return <HostListings key={active.id} />
  if (active.id === 'property-management') return <HostProperties />
  if (active.id === 'calendar') return <HostCalendar />
  if (active.id === 'reservations') return <HostReservations />
  if (active.id === 'host-inbox') return <HostInbox />
  if (active.id === 'payouts') return <Payouts />
  if (active.id === 'co-hosts') return <CoHosts />
  if (active.id === 'host-experiences') return <HostExperiences />
  return <HostDashboard />
}
