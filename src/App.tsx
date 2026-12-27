import { lazy, Suspense, useEffect, useState } from 'react'
import { createBrowserRouter, isRouteErrorResponse, Link, Navigate, Outlet, RouterProvider, useLocation, useNavigate, useRouteError } from 'react-router'
import { Toaster, toast as hotToast } from 'react-hot-toast'
import AdminSection, { AdminLayout, AdminLogin } from './admin'
import { ExperienceCalendar } from './experience-actions'
import { AccountUnavailable, ForgotPassword, Login, ResetPassword, SessionExpired, SignUp } from './auth-pages'
import { BookingDetail, ReviewPage } from './booking-pages'
import { CheckoutPage, RequestDetail, RequestForm } from './checkout-pages'
import { DemoProvider, useDemo } from './demo-account'
import { PayoutDetail, PayoutSettings } from './host-payouts'
import { Header, MobileTabs, Workspace } from './market'
import { Discover, TravelerGate } from './traveler-discover'
import { ExperienceDetail, MessagesPage, NotificationsPage, PaymentDetail } from './traveler-services'
import { ProfilePage } from './traveler-services'
import ProfileAdapter from './pages/ProfileAdapter'
import { TravelerProvider } from './traveler-state'
import { Icon, LoadingState } from './ui'
import BrandMark from './brand-mark'
import Verification from './verification'
import ErrorPage, { type ErrorStatus } from './error-page'
import { scrollToElement } from './motion'

const seasons = ['Winter', 'Spring', 'Summer', 'Autumn'] as const
const districts = ['Galle', 'Matara', 'Hambantota']
type Season = Lowercase<(typeof seasons)[number]>
const ListingWizard = lazy(() => import('./listing-wizard'))
const ExperienceWizard = lazy(() => import('./experience-wizard'))
const PropertyPage = lazy(() => import('./property-page'))
const HostPropertyPage = lazy(() => import('./property-page').then((module) => ({ default: module.HostPropertyPage })))

function currentSeason(): Season {
  const month = new Date().getMonth()
  return month === 11 || month < 2 ? 'winter' : month < 5 ? 'spring' : month < 8 ? 'summer' : 'autumn'
}

function RouteError() {
  const error = useRouteError()
  const code = isRouteErrorResponse(error) ? error.status : 500
  const status: ErrorStatus = [400, 403, 404, 500, 503].includes(code) ? code as ErrorStatus : 500
  return <div data-season={currentSeason()} className="flex min-h-dvh flex-col bg-white text-ink"><ErrorPage status={status} /></div>
}

function Brand() {
  const { account } = useDemo()
  return (
    <Link to={account ? '/workspace' : '/login'} className="inline-flex min-h-11 items-center gap-3 rounded-lg" aria-label="airvisitor.com home">
      <BrandMark />
      <span className="text-[22px] leading-none font-bold tracking-[-.055em] whitespace-nowrap">air<span className="text-accent">visitor.com</span></span>
    </Link>
  )
}

function ConnectionNotice() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const connected = () => setOnline(true)
    const disconnected = () => setOnline(false)
    window.addEventListener('online', connected)
    window.addEventListener('offline', disconnected)
    return () => { window.removeEventListener('online', connected); window.removeEventListener('offline', disconnected) }
  }, [])
  return <div role="status" aria-live="polite" aria-atomic="true">
    {!online && <div className="flex items-start justify-center gap-2 bg-[#fff3d9] px-5 py-2.5 text-sm text-[#684713]">
      <Icon name="info" className="mt-0.5 size-4 shrink-0" />
      <p><strong>You're offline.</strong> Some pages and updates may be unavailable until you reconnect.</p>
    </div>}
  </div>
}

function HomeEntry() {
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 650)
    return () => window.clearTimeout(timer)
  }, [])
  useEffect(() => {
    if (loading) return
    const heading = document.querySelector<HTMLElement>('#main-content h1')
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
      heading.focus({ preventScroll: true })
      document.title = `Air Visitor — ${heading.textContent}`
    }
  }, [loading])
  return loading ? <main className="grid min-h-[55dvh] place-items-center px-5 py-10">
    <LoadingState>Loading your home…</LoadingState>
  </main> : <Outlet />
}

function RouteContent() {
  const { pathname, hash, state, key } = useLocation()
  useEffect(() => {
    const anchor = hash && document.getElementById(hash.slice(1))
    if (anchor) { scrollToElement(anchor); return }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
    const heading = document.querySelector<HTMLElement>('main h1')
    if (heading) {
      if (!heading.hasAttribute('tabindex')) heading.tabIndex = -1
      heading.focus({ preventScroll: true })
      document.title = `Air Visitor — ${heading.textContent}`
    }
  }, [pathname, hash])
  if (pathname === '/workspace/stays' && (state as { showHomeLoader?: boolean } | null)?.showHomeLoader) return <HomeEntry key={key} />
  return <Outlet />
}

function Layout() {
  const [season, setSeason] = useState<Season | ''>('')
  const { account, mode, toast, setToast, expireSession } = useDemo()
  const { pathname, search, hash } = useLocation()
  const navigate = useNavigate()
  const accountEmail = account?.email
  const adminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const listingEditor = /^\/workspace\/(?:listings|experiences)\/(?:new|[^/]+\/edit)\/?$/.test(pathname)
  const mobileTabs = !adminRoute && !listingEditor && account?.verification === 'Verified' && mode === 'Traveler'
  const reserveBar = mobileTabs && /^\/stays\/[^/]+$/.test(pathname)
  useEffect(() => {
    if (!accountEmail) return
    const idleLimit = 30 * 60 * 1000
    let lastActivity = Date.now()
    let timer: number
    const check = () => {
      const remaining = idleLimit - (Date.now() - lastActivity)
      if (remaining > 0) { timer = window.setTimeout(check, remaining); return }
      expireSession()
      navigate('/session-expired', { replace: true, state: { returnTo: pathname + search + hash } })
    }
    const activity = () => { lastActivity = Date.now() }
    const visibility = () => { if (document.visibilityState === 'visible' && Date.now() - lastActivity >= idleLimit) { window.clearTimeout(timer); check() } }
    timer = window.setTimeout(check, idleLimit)
    window.addEventListener('pointerdown', activity)
    window.addEventListener('keydown', activity)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('pointerdown', activity)
      window.removeEventListener('keydown', activity)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [accountEmail, expireSession, navigate, pathname, search, hash])
  useEffect(() => {
    if (!toast) return
    hotToast.success(toast, {
      duration: 6000,
      style: { border: '1px solid var(--color-accent)', padding: '10px 12px', fontSize: '13px', lineHeight: 1.4, borderRadius: '10px', maxWidth: 'min(320px, calc(100vw - 32px))', color: 'var(--text-strong)', background: '#ffffff' },
      iconTheme: { primary: 'var(--color-accent)', secondary: '#ffffff' },
    })
    setToast('')
  }, [toast, setToast])
  return (
    <div data-season={season || currentSeason()} className="flex min-h-dvh flex-col bg-white text-ink">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <ConnectionNotice />
      {!adminRoute && !listingEditor && <Header brand={<Brand />} />}
      <div id="main-content" tabIndex={-1} className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<main className="mx-auto w-full max-w-3xl px-5 py-10"><LoadingState>Loading page…</LoadingState></main>}>
          <RouteContent />
        </Suspense>
      </div>
      {!listingEditor && <footer className={`mx-auto w-full max-w-[1600px] px-5 sm:px-9 lg:px-12 ${mobileTabs ? 'mb-[calc(64px+env(safe-area-inset-bottom))] lg:mb-0' : ''} ${reserveBar ? 'pb-[76px] lg:pb-0' : ''}`}>
        <div className="flex min-h-[78px] flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-line py-2.5">
          <div className="flex flex-wrap items-center gap-x-5"><p className="text-sm text-muted">© {new Date().getFullYear()} Air Visitor</p>{!adminRoute && <Link to="/admin/login" className="inline-flex min-h-11 items-center rounded-md text-sm font-bold text-muted hover:underline">Administrator</Link>}</div>
          <div className="flex items-center gap-2.5">
            <Icon name="sun" className="size-[18px] text-muted" />
            <label htmlFor="season" className="text-sm font-medium text-muted">Season preview</label>
            <div className="relative">
              <select id="season" value={season} onChange={(event) => setSeason(event.target.value as Season | '')} className="min-h-11 appearance-none rounded-lg border border-line bg-white py-2 pr-8 pl-3 text-sm font-semibold">
                <option value="">Auto ({currentSeason()})</option>
                {seasons.map((item) => <option key={item} value={item.toLowerCase()}>{item}</option>)}
              </select>
              <Icon name="chevron" className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted" />
            </div>
          </div>
        </div>
      </footer>}
      {mobileTabs && <MobileTabs />}
      <Toaster position="bottom-right" containerStyle={{ zIndex: 1000, bottom: reserveBar ? 'var(--toast-reserve-bottom)' : mobileTabs ? 'var(--toast-tabs-bottom)' : 16 }} />
    </div>
  )
}

function Coast() {
  const [imageAvailable, setImageAvailable] = useState(true)
  return (
    <aside aria-label="Discover southern Sri Lanka" className="relative isolate flex min-h-[348px] flex-col justify-between overflow-hidden rounded-xl bg-[#294448] text-white shadow-sm sm:min-h-[430px] lg:order-first lg:min-h-[690px] lg:self-stretch">
      {imageAvailable ? <img src="/dalawella-coast.png" alt="Coconut palms overlooking the rocky Indian Ocean shoreline at Dalawella" onError={() => setImageAvailable(false)} className="absolute inset-0 -z-20 size-full object-cover object-[center_55%]" /> : (
        <svg aria-hidden="true" viewBox="0 0 640 690" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 -z-20 size-full">
          <rect width="640" height="690" fill="#446971" />
          <circle cx="447" cy="170" r="65" fill="#c3bda6" />
          <path d="M0 350Q115 305 265 366T640 303V690H0Z" fill="#29515a" />
          <path d="M0 508Q140 443 288 492T640 401V690H0Z" fill="#203d45" />
        </svg>
      )}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#101c20]/95 via-[#101c20]/25 to-[#101c20]/10" />
      <div className="px-6 pt-6 sm:px-9 sm:pt-9 lg:px-11 lg:pt-10">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-[#14262a]/80 px-3.5 py-2 text-[12px] font-bold tracking-[.14em] uppercase">
          <Icon name="pin" className="size-4" /> Dalawella Beach, Galle
        </span>
        {!imageAvailable && <p className="mt-2 text-sm">Coastal photo unavailable</p>}
      </div>
      <div className="px-6 pt-10 pb-6 sm:px-9 sm:pb-8 lg:px-11 lg:pb-9">
        <p className="text-[43px] leading-[1.02] font-bold tracking-[-.065em] sm:text-[54px] xl:text-[68px]">The south is<br />calling.</p>
        <p className="mt-4 max-w-[365px] text-[15px] leading-relaxed text-white lg:mt-5 lg:text-base">Find a place to stay or welcome travelers to Sri Lanka’s southern coast.</p>
        <ul className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/40 pt-4 text-[12px] font-bold tracking-[.13em] uppercase lg:mt-8 lg:gap-x-4 lg:pt-5">
          {districts.map((district, index) => <li key={district} className="flex items-center gap-3 lg:gap-4">{index > 0 && <span aria-hidden="true" className="size-1 rounded-full bg-white" />}{district}</li>)}
        </ul>
      </div>
    </aside>
  )
}

function AuthLayout() {
  return (
    <main className="mx-auto grid w-full max-w-[1600px] flex-1 items-center gap-x-6 gap-y-8 px-5 pt-4 pb-8 sm:px-9 lg:grid-cols-[1.05fr_1fr] lg:px-12 lg:pt-0 lg:pb-6">
      <section aria-label="Air Visitor account" className="mx-auto w-full max-w-[438px] lg:py-7"><Outlet /></section>
      <Coast />
    </main>
  )
}

const router = createBrowserRouter([
  {
    path: '/',
    errorElement: <RouteError />,
    element: <DemoProvider><TravelerProvider><Layout /></TravelerProvider></DemoProvider>,
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      {
        Component: AuthLayout,
        children: [
          { path: 'login', Component: Login },
          { path: 'sign-up', Component: SignUp },
          { path: 'forgot-password', Component: ForgotPassword },
          { path: 'reset-password', Component: ResetPassword },
          { path: 'session-expired', Component: SessionExpired },
          { path: 'account-unavailable', Component: AccountUnavailable },
        ],
      },
      { path: 'verify', Component: Verification },
      { path: 'workspace/:section?', Component: Workspace },
      { path: 'workspace/payouts/settings', Component: PayoutSettings },
      { path: 'workspace/payouts/:id', Component: PayoutDetail },
      { path: 'workspace/listings/new', Component: ListingWizard },
      { path: 'workspace/listings/:id/edit', Component: ListingWizard },
      { path: 'workspace/listings/:id/view', Component: HostPropertyPage },
      { path: 'workspace/experiences/new', Component: ExperienceWizard },
      { path: 'workspace/experiences/:id/edit', Component: ExperienceWizard },
      { path: 'workspace/experiences/:id/view', element: <ExperienceDetail hostPreview /> },
      { path: 'workspace/experiences/:id/calendar', Component: ExperienceCalendar },
      { path: 'search', element: <TravelerGate><Discover map /></TravelerGate> },
      { path: 'stays/:id', element: <TravelerGate><PropertyPage /></TravelerGate> },
      { path: 'stays/:id/request', element: <TravelerGate><RequestForm /></TravelerGate> },
      { path: 'requests/:id', element: <TravelerGate><RequestDetail /></TravelerGate> },
      { path: 'checkout/:id', element: <TravelerGate><CheckoutPage key="checkout" /></TravelerGate> },
      { path: 'payments/:id', element: <TravelerGate><PaymentDetail /></TravelerGate> },
      { path: 'bookings/:id', element: <TravelerGate><BookingDetail /></TravelerGate> },
      { path: 'bookings/:id/review', element: <TravelerGate><ReviewPage /></TravelerGate> },
      { path: 'messages/:id', element: <TravelerGate><MessagesPage /></TravelerGate> },
      { path: 'experiences/:id', element: <TravelerGate><ExperienceDetail /></TravelerGate> },
      { path: 'notifications', element: <TravelerGate shared><NotificationsPage /></TravelerGate> },
      { path: 'profile', element: <TravelerGate shared><ProfileAdapter /></TravelerGate> },
      { path: 'account-settings', element: <TravelerGate shared><ProfilePage /></TravelerGate> },
      { path: 'admin/login', Component: AdminLogin },
      { path: 'admin', Component: AdminLayout, children: [
        { index: true, element: <Navigate to="/admin/overview" replace /> },
        { path: ':section/:id?', Component: AdminSection },
        { path: '*', element: <ErrorPage status={404} homeTo="/admin/overview" /> },
      ] },
      { path: '*', element: <ErrorPage status={404} /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}

