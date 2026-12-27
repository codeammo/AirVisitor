import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import { useDemo } from './demo-account'
import ErrorPage from './error-page'
import { dateLabel, money } from './traveler-data'
import { linkButton } from './traveler-discover'
import { actions, detailText, panel, sectionTitle, TravelerPage } from './traveler-shell'
import { useTraveler } from './traveler-state'
import { Button, EmptyState, Field, Icon, Input, StatusBadge } from './ui'
import type { PayoutStatus } from './payout-data'

const statuses = ['All', 'Upcoming', 'Pending', 'Paid', 'Failed'] as const
const badgeColors: Record<PayoutStatus, string> = {
  Upcoming: 'bg-icon text-ink', Pending: 'bg-amber-50 text-amber-900', Paid: 'bg-emerald-50 text-emerald-800', Failed: 'bg-red-50 text-red-800',
}
function PayoutBadge({ status }: { status: PayoutStatus }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${badgeColors[status]}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{status}</span>
}

export function Payouts() {
  const traveler = useTraveler()
  const { currency, mode } = useDemo()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState<(typeof statuses)[number]>('All')
  const [query, setQuery] = useState('')
  const items = traveler.payoutTrips.filter((trip) => !params.get('listing') || trip.propertyId === params.get('listing')).sort((a, b) => b.end.localeCompare(a.end))
  const filtered = items.filter((trip) => (filter === 'All' || traveler.payoutInfo(trip).status === filter) && `${traveler.propertyName(trip.propertyId)} ${trip.id}`.toLowerCase().includes(query.trim().toLowerCase()))
  if (mode === 'Traveler') return <ErrorPage status={403} />
  return <TravelerPage title="Payouts" description="Track earnings from your bookings and review payout details." eyebrow={`${mode} workspace`}>
    <div className="mb-5 grid gap-3 sm:grid-cols-3">{(['Upcoming', 'Pending', 'Paid'] as const).map((status) => {
      const total = items.filter((trip) => traveler.payoutInfo(trip).status === status).reduce((sum, trip) => sum + trip.total, 0)
      return <section key={status} className={`${panel} space-y-2`}><h2 className="text-sm text-muted">{status} gross earnings</h2><p className="text-2xl font-semibold tracking-tight">{money(total, currency, 2)}</p></section>
    })}</div>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className={sectionTitle}>Payout history</h2>{mode === 'Host' && <Link className={linkButton} to="/workspace/payouts/settings">Payout destination</Link>}</div>
    <div className="mb-4 space-y-3"><Field id="payout-search" label="Search payouts"><Input id="payout-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Property or booking reference" /></Field>
      <div className={actions} aria-label="Filter payouts">{statuses.map((status) => <Button key={status} variant={filter === status ? 'primary' : 'secondary'} aria-pressed={filter === status} onClick={() => setFilter(status)}>{status}</Button>)}</div>
    </div>
    {filtered.length ? <ul className="divide-y divide-line rounded-2xl border border-line">{filtered.map((trip) => {
      const info = traveler.payoutInfo(trip)
      return <li key={trip.id} className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5"><div className="min-w-0"><h3 className="text-base font-semibold">{traveler.propertyName(trip.propertyId)}</h3><p className={detailText}>Stay {info.status === 'Upcoming' ? 'ends' : 'ended'} {dateLabel(trip.end)}</p></div><div className={actions}><PayoutBadge status={info.status} /><span className="text-sm font-semibold">{money(info.net ?? trip.total, currency, 2)}{info.net === null ? ' gross' : ''}</span><Link className={linkButton} to={`/workspace/payouts/${encodeURIComponent(trip.id)}`}>Details <Icon name="arrow" className="size-4" /></Link></div></li>
    })}</ul> : <EmptyState title="No payouts in this view">Try another filter or search. Upcoming earnings appear when a booking is confirmed.</EmptyState>}
  </TravelerPage>
}

export function PayoutDetail() {
  const { id } = useParams()
  const traveler = useTraveler()
  const { currency, mode, account } = useDemo()
  if (mode === 'Traveler' || account?.verification !== 'Verified') return <ErrorPage status={403} />
  const trip = traveler.payoutTrips.find((item) => item.id === id)
  if (!trip) return <ErrorPage status={404} homeTo="/workspace/payouts" />
  const info = traveler.payoutInfo(trip)
  const payoutCurrency = trip.currency ?? currency
  const amount = (value: number) => `${money(value, payoutCurrency, 2)} ${payoutCurrency}`
  function download() {
    const statement = ['Air Visitor payout statement', traveler.propertyName(trip!.propertyId), `Booking reference: ${trip!.id}`, `Stay ${info.status === 'Upcoming' ? 'ends' : 'ended'}: ${dateLabel(trip!.end)}`, `Status: ${info.status}`, `Gross: ${amount(trip!.total)}`, `Fee: ${info.fee === null ? 'To be confirmed' : amount(info.fee)}`, `Adjustments: ${amount(info.adjustment)}`, `Net: ${info.net === null ? 'To be confirmed' : amount(info.net)}`, `Payout date: ${info.expected ? dateLabel(info.expected) : 'To be confirmed'}`].join('\n')
    const url = URL.createObjectURL(new Blob([statement], { type: 'text/plain;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `air-visitor-payout-${trip!.id.replace(/[^a-zA-Z0-9-]/g, '')}.txt`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return <TravelerPage title="Payout details" description={traveler.propertyName(trip.propertyId)} eyebrow="Host earnings" back={{ to: '/workspace/payouts', label: 'Payout history' }}>
    <section className={`${panel} max-w-2xl space-y-4`}><div className="flex items-center justify-between gap-3"><h2 className={sectionTitle}>Statement</h2><PayoutBadge status={info.status} /></div>
      <dl className="space-y-3 text-sm">{[
        ['Booking reference', trip.id], [info.status === 'Upcoming' ? 'Stay ends' : 'Stay ended', dateLabel(trip.end)], ['Gross earnings', amount(trip.total)],
        ['Platform fee', info.fee === null ? 'To be confirmed' : amount(info.fee)], ['Adjustments', amount(info.adjustment)], ['Net payout', info.net === null ? 'To be confirmed' : amount(info.net)],
        [info.status === 'Paid' ? 'Paid on' : 'Expected payout', info.expected ? dateLabel(info.expected) : 'To be confirmed'],
      ].map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-line pb-2"><dt className="text-muted">{label}</dt><dd className="break-all text-right font-medium">{value}</dd></div>)}</dl>
      {info.status === 'Failed' && <div className="space-y-3"><p role="alert" className="text-sm text-red-700">{info.reason ?? 'The payout could not be completed.'}</p>{mode === 'Host' && <div className={actions}><Link className={linkButton} to="/workspace/payouts/settings">Review destination</Link><Button disabled={!traveler.payoutDestination} onClick={() => traveler.retryPayout(trip.id)}>Request another review</Button></div>}</div>}
      <div className={actions}><Button variant="secondary" onClick={download}>Download statement</Button>{mode === 'Host' && <Link className={linkButton} to="/workspace/payouts/settings">Payout destination</Link>}</div>
    </section>
  </TravelerPage>
}

export function PayoutSettings() {
  const traveler = useTraveler()
  const { mode, account } = useDemo()
  const destination = traveler.payoutDestination
  const [bank, setBank] = useState(destination?.bank ?? '')
  const [lastFour, setLastFour] = useState(destination?.lastFour ?? '')
  const [error, setError] = useState('')
  if (mode !== 'Host' || account?.verification !== 'Verified') return <ErrorPage status={403} />
  return <TravelerPage title="Payout destination" description="Manage the destination details used for payout verification." eyebrow="Host earnings" back={{ to: '/workspace/payouts', label: 'Payout history' }}>
    <form className={`${panel} max-w-xl space-y-4`} onSubmit={(event) => { event.preventDefault(); setError(traveler.savePayoutDestination(bank, lastFour) ? '' : 'Enter a bank name and four account digits.') }}>
      {destination && <StatusBadge status={destination.status} />}
      <Field id="payout-bank" label="Bank name"><Input id="payout-bank" value={bank} onChange={(event) => setBank(event.target.value)} placeholder="Enter bank name" maxLength={80} required /></Field>
      <Field id="payout-last-four" label="Last four account digits"><Input id="payout-last-four" value={lastFour} onChange={(event) => setLastFour(event.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="0000" required /></Field>
      <p className={detailText}>Enter only the last four digits. Full account details must be verified through the payout provider.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button type="submit">Save destination details</Button>
    </form>
  </TravelerPage>
}
