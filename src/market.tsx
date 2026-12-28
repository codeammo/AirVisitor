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
import { Discover, TravelIcon } from './traveler-discover'
import { ExperiencesPage, MessagesPage, PaymentsPage } from './traveler-services'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, Icon, Modal, selectStyle, StatusBadge } from './ui'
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
const hostNavIcons = {
  dashboard: 'grid', listings: 'home', calendar: 'calendar', reservations: 'clipboard',
  'host-inbox': 'message', payouts: 'wallet', 'co-hosts': 'users', 'host-experiences': 'compass',
  properties: 'home', invitations: 'mail',
} as const

export function Header({ brand }: { brand: ReactNode }) {
  const demo = useDemo()
  const traveler = useTraveler()
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const [panel, setPanel] = useState(false)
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
            <label className="flex min-h-12 items-center justify-between gap-2 px-2.5 text-sm font-bold">Currency<select value={demo.currency} onChange={(event) => demo.setCurrency(event.target.value as 'USD' | 'EUR')} className={selectStyle}><option>USD</option><option>EUR</option></select></label>
            <button type="button" className={menuLink} aria-haspopup="dialog" onClick={() => { setMenu(false); menuButton.current?.focus(); setPanel(true) }}><Icon name="bell" className="size-4" /> Notifications{unread > 0 && <span className="ml-auto text-muted">{unread} unread</span>}</button>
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
    {panel && <Modal title="Notifications" onClose={() => setPanel(false)}>
      {waitingInvite ? <div className="space-y-3 rounded-xl border border-line p-4">
        <StatusBadge status="New invitation" /><p className="font-bold">You’ve been invited to co-host</p><p className="text-sm leading-relaxed text-muted">Review the property and permissions before you accept or decline.</p>
        <Link to="/workspace/invitations" className={textLink} onClick={() => setPanel(false)}>Review invitations <Icon name="arrow" className="size-4" /></Link>
      </div> : !verified && <EmptyState title="You’re all caught up">New invitations and updates will show up here.</EmptyState>}
      {verified && <div className="mt-3 space-y-1">{traveler.notices.slice(0, 3).map((item) => <Link key={item.id} to={item.to} onClick={() => { demo.setMode('Traveler'); setPanel(false) }} className={`${textLink} block rounded-xl border border-line px-3 py-2`}>{item.title}</Link>)}<Link to="/notifications" onClick={() => setPanel(false)} className={`${textLink} gap-2`}>View all notifications <Icon name="arrow" className="size-4" /></Link></div>}
    </Modal>}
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
  const { section } = useParams()
  const [params] = useSearchParams()
  if (!demo.account) return <Navigate replace to="/login" />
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
  if (active.id === 'calendar') return <HostCalendar />
  if (active.id === 'reservations') return <HostReservations />
  if (active.id === 'host-inbox') return <HostInbox />
  if (active.id === 'payouts') return <Payouts />
  if (active.id === 'co-hosts') return <CoHosts />
  if (active.id === 'host-experiences') return <HostExperiences />
  return <HostDashboard />
}
