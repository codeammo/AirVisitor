import { Link, useNavigate } from 'react-router'
import { Icon } from './ui'

export type ErrorStatus = 400 | 403 | 404 | 500 | 503

const messages: Record<ErrorStatus, { title: string; description: string; guidance: string }> = {
  400: { title: 'We couldn’t read that request', description: 'The request contains information we couldn’t use.', guidance: 'Go back and check the details before trying again.' },
  403: { title: 'You don’t have access here', description: 'Your account doesn’t have permission to open this page.', guidance: 'Return to your workspace or ask the property host for access.' },
  404: { title: 'This page is off the map', description: 'We couldn’t find the page you’re looking for.', guidance: 'The link may have changed, or the page may have been removed. Return home to continue exploring.' },
  500: { title: 'Something went wrong', description: 'We couldn’t finish loading this page.', guidance: 'Try again in a moment. If the problem continues, return home and try your request later.' },
  503: { title: 'Air Visitor is temporarily unavailable', description: 'The service can’t respond right now.', guidance: 'Please try again in a moment. You can also return home to continue when the service is available.' },
}

function ErrorIllustration() {
  return <svg aria-hidden="true" viewBox="0 0 320 164" className="mx-auto h-auto w-full max-w-[320px]" fill="none">
    <rect x="1" y="1" width="318" height="162" rx="24" fill="var(--color-accent)" fillOpacity=".07" stroke="var(--color-accent)" strokeOpacity=".2" />
    <g stroke="var(--color-accent)" strokeOpacity=".23" strokeWidth="1.4">
      <path d="M2 105c43-22 66-23 102-10s66 18 105-2 68-27 109-17M2 119c43-22 66-23 102-10s66 18 105-2 68-27 109-17M2 133c43-22 66-23 102-10s66 18 105-2 68-27 109-17M2 147c43-22 66-23 102-10s66 18 105-2 68-27 109-17" />
      <path d="M2 41c37 16 63 19 88 8s45-18 78-8 57 11 87-2 48-16 63-13M2 55c37 16 63 19 88 8s45-18 78-8 57 11 87-2 48-16 63-13" />
    </g>
    <path d="M53 91c26-18 46-19 70-11 27 9 40 5 59-11 17-14 35-18 59-11" stroke="var(--color-accent)" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" />
    <path d="M160 30c-15 0-27 12-27 27 0 19 27 42 27 42s27-23 27-42c0-15-12-27-27-27Z" fill="var(--color-accent)" />
    <circle cx="160" cy="57" r="9" fill="white" />
    <circle cx="53" cy="91" r="5" fill="var(--color-accent)" />
    <circle cx="241" cy="58" r="5" fill="white" stroke="var(--color-accent)" strokeWidth="2" />
  </svg>
}

export default function ErrorPage({ status, homeTo = '/workspace' }: { status: ErrorStatus; homeTo?: string }) {
  const navigate = useNavigate()
  const message = messages[status]
  const retry = status === 500 || status === 503
  return <main className="flex min-h-[65dvh] w-full flex-1 items-center justify-center px-5 py-12 sm:py-16">
    <section aria-labelledby="error-title" className="w-full max-w-lg text-center">
      <ErrorIllustration />
      <p className="mt-6 text-xs font-semibold tracking-[.16em] text-muted uppercase">Error {status}</p>
      <h1 id="error-title" className="mt-2 text-[clamp(1.8rem,4vw,2.6rem)] leading-tight font-bold tracking-tight">{message.title}</h1>
      <p className="mt-3 text-base leading-relaxed text-ink">{message.description}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">{message.guidance}</p>
      <div className="mt-7 flex flex-wrap justify-center gap-3">
        <Link to={homeTo} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-on-accent hover:brightness-95"><Icon name="home" className="size-4" /> Go to home</Link>
        {retry ? <button type="button" onClick={() => window.location.reload()} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-icon">Try again</button> : status !== 403 && <button type="button" onClick={() => window.history.length > 1 ? navigate(-1) : navigate(homeTo)} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink hover:bg-icon"><Icon name="back" className="size-4" /> Go back</button>}
      </div>
    </section>
  </main>
}
