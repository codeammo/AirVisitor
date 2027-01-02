import { useState, type ReactNode } from 'react'
import './admin.css'
import BrandMark from './brand-mark'
import { Link, Navigate, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router'
import { PageHeading } from './auth-pages'
import { adminEmail, useDemo, type AccountStatus } from './demo-account'
import ErrorPage from './error-page'
import { SignOutDialog } from './sign-out-dialog'
import { addDays, dateKey, dateLabel } from './traveler-data'
import { linkButton, StayPhoto } from './traveler-discover'
import { actions, detailText, formValue, MessageTime, sectionTitle, TextArea, timestamp } from './traveler-shell'
import { useTraveler, type CaseStatus } from './traveler-state'
import { Button, EmptyState, ErrorState, Field, Icon, Input, Modal, Note, Password, selectStyle, StatusBadge } from './ui'

const sections = [
  { id: 'overview', label: 'Overview', icon: 'home' },
  { id: 'verification', label: 'Verification review', icon: 'shield' },
  { id: 'users', label: 'User management', icon: 'user' },
  { id: 'listings', label: 'Listing moderation', icon: 'pin' },
  { id: 'experiences', label: 'Experience moderation', icon: 'sun' },
  { id: 'disputes', label: 'Disputes & complaints', icon: 'mail' },
  { id: 'reports', label: 'Reports', icon: 'upload' },
  { id: 'audit', label: 'Audit log', icon: 'lock' },
] as const
const panel = 'admin-panel'
const navigationGroups = [
  { label: 'Overview', ids: ['overview'] },
  { label: 'Management', ids: ['verification', 'users', 'listings', 'experiences', 'disputes'] },
  { label: 'System', ids: ['reports', 'audit'] },
] as const

type DirectoryUser = ReturnType<typeof useDemo>['directory'][number]
type AdminData = NonNullable<ReturnType<typeof useTraveler>['adminData']>

export function AdminLogin() {
  const { admin, enterAdmin } = useDemo()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  if (admin) return <Navigate to="/admin/overview" replace />
  function enter(email: string, password: string) {
    if (!enterAdmin(email, password)) { setError('The email or password is incorrect. Please try again.'); return }
    navigate('/admin/overview', { replace: true })
  }
  return <main className="flex flex-1 items-center bg-[#f8fafc] px-5 py-10 sm:py-16">
    <div className="mx-auto w-full max-w-[480px]">
      <Link to="/login" className={`${linkButton} mb-5`}><Icon name="back" className="size-4" /> Air Visitor marketplace</Link>
      <div className={`${panel} !p-5 sm:!p-8`}>
        <div className="mb-5 grid size-12 place-items-center rounded-xl bg-accent text-on-accent"><Icon name="shield" /></div>
        <PageHeading eyebrow="Air Visitor · Administrator" title="Administrator sign in">Access verification, moderation, and platform reports. This sign-in is separate from your marketplace account.</PageHeading>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); const data = new FormData(event.currentTarget); enter(formValue(data, 'admin-email'), String(data.get('admin-password') ?? '')) }}>
          <Field id="admin-email" label="Administrator email"><Input id="admin-email" name="admin-email" type="email" placeholder={adminEmail} autoComplete="off" required /></Field>
          <Password name="admin-password" label="Administrator password" />
          {error && <ErrorState>{error}</ErrorState>}
          <Button type="submit" className="w-full">Sign in to admin <Icon name="arrow" className="size-4" /></Button>
        </form>
      </div>
    </div>
  </main>
}

export function AdminLayout() {
  const { admin, exitAdmin, directory } = useDemo()
  const { pathname } = useLocation()
  const { adminData } = useTraveler()
  const navigate = useNavigate()
  const [mobilePath, setMobilePath] = useState('')
  const [confirmSignOut, setConfirmSignOut] = useState(false)
  if (!admin) return <Navigate to="/admin/login" replace />
  const mobileOpen = mobilePath === pathname
  const pending = directory.filter((entry) => entry.verification === 'Under manual review').length
  const cases = adminData?.disputes.filter((item) => item.status !== 'Resolved').length ?? 0
  const current = sections.find((item) => pathname.startsWith('/admin/' + item.id)) ?? sections[0]
  const signOut = () => { setConfirmSignOut(false); exitAdmin(); navigate('/admin/login', { replace: true }) }
  return <div className="admin-shell grid flex-1 lg:grid-cols-[268px_minmax(0,1fr)]">
    <aside className="admin-sidebar">
      <div className="admin-brand-row">
        <Link to="/admin/overview" className="admin-brand">
          <BrandMark /><span><strong>Air Visitor</strong><small>Admin console</small></span>
        </Link>
        <button type="button" aria-label="Toggle admin navigation" aria-controls="admin-nav" aria-expanded={mobileOpen} onClick={() => setMobilePath(mobileOpen ? '' : pathname)} className="admin-menu-toggle lg:hidden"><Icon name={mobileOpen ? 'close' : 'menu'} /></button>
      </div>
      <nav id="admin-nav" aria-label="Administrator" className={'admin-nav ' + (mobileOpen ? 'grid' : 'hidden') + ' lg:grid'}>
        {navigationGroups.map((group) => <div key={group.label} className="admin-nav-group">
          <p>{group.label}</p>
          {sections.filter((item) => (group.ids as readonly string[]).includes(item.id)).map((item) => {
            const count = item.id === 'verification' ? pending : item.id === 'disputes' ? cases : 0
            return <NavLink key={item.id} to={'/admin/' + item.id} onClick={() => setMobilePath('')} className={({ isActive }) => 'admin-nav-link ' + (isActive ? 'is-active' : '')}>
              <Icon name={item.icon} className="size-[18px] shrink-0" /><span className="min-w-0 flex-1">{item.label}</span>{count > 0 && <span aria-label={count + ' pending'} className="admin-nav-count">{count}</span>}
            </NavLink>
          })}
        </div>)}
        <Link to="/workspace" className="admin-nav-link lg:hidden"><Icon name="back" className="size-[18px]" /> Marketplace</Link>
        <button type="button" onClick={() => setConfirmSignOut(true)} className="admin-nav-link lg:hidden"><Icon name="lock" className="size-[18px]" /> Sign out</button>
      </nav>
      <div className="admin-sidebar-footer">
        <span className="admin-avatar" aria-hidden="true">A</span>
        <span className="min-w-0 flex-1"><strong>Administrator</strong><small>{adminEmail}</small></span>
        <button type="button" title="Sign out" aria-label="Sign out of admin" onClick={() => setConfirmSignOut(true)}><Icon name="back" className="size-5" /></button>
      </div>
    </aside>
    <div className="min-w-0">
      <header className="admin-topbar">
        <h1>{current.id === 'overview' ? 'Dashboard' : current.label}</h1>
        <div className="hidden items-center gap-2 sm:flex"><Link className="admin-top-link" to="/workspace">Marketplace <Icon name="arrow" className="size-4" /></Link><button type="button" className="admin-top-link lg:hidden" onClick={() => setConfirmSignOut(true)}>Sign out</button></div>
      </header>
      <main className="admin-content"><Outlet /></main>
    </div>
    {confirmSignOut && <SignOutDialog onClose={() => setConfirmSignOut(false)} onConfirm={signOut} />}
  </div>
}

function Heading({ title, children, back }: { title: string; children: ReactNode; back?: string }) {
  return <>{back && <Link to={back} className={`${linkButton} mb-4`}><Icon name="back" className="size-4" /> Back to list</Link>}<div className="admin-page-heading">{back && <h2>{title}</h2>}<p>{children}</p></div></>
}

function Filters({ options, active, select, label }: { options: readonly string[]; active: string; select: (value: string) => void; label: string }) {
  return <div className={actions} aria-label={label}>{options.map((item) => <Button key={item} variant={active === item ? 'primary' : 'secondary'} aria-pressed={active === item} onClick={() => select(item)}>{item}</Button>)}</div>
}

function Overview({ data }: { data: AdminData }) {
  const { directory, activity } = useDemo()
  const pending = directory.filter((entry) => entry.verification === 'Under manual review').length
  const cases = data.disputes.filter((entry) => entry.status !== 'Resolved').length
  const published = data.listings.filter((entry) => entry.status === 'Published').length
  const reported = new Set(data.reports.filter((entry) => !data.moderated[entry.propertyId]).map((entry) => entry.propertyId)).size
  const stats = [
    { title: 'Accounts', value: directory.length, desc: 'Marketplace accounts' },
    { title: 'Published listings', value: published, desc: data.listings.length + ' total listings' },
    { title: 'Bookings', value: data.reservations.filter((entry) => !entry.cancelled).length + data.activities.length, desc: 'Stays and experiences' },
    { title: 'Open disputes', value: cases, desc: cases ? 'Needs attention' : 'No unresolved cases' },
  ]
  const queues = [
    { title: 'Verification review', detail: pending + ' waiting for review', path: 'verification' },
    { title: 'Listing moderation', detail: reported + ' reported listings', path: 'listings' },
    { title: 'Experience moderation', detail: data.experiences.filter((item) => item.status === 'Published').length + ' published experiences', path: 'experiences' },
    { title: 'Disputes & complaints', detail: cases + ' unresolved cases', path: 'disputes' },
  ]
  return <div className="admin-overview">
    <section aria-label="Platform metrics" className="admin-metrics">
      {stats.map((stat) => <article key={stat.title} className="admin-metric">
        <h2>{stat.title}</h2><p className="admin-metric-value">{stat.value}</p><p className="admin-metric-caption">{stat.desc}</p>
      </article>)}
    </section>
    <div className="admin-overview-grid">
      <section className="admin-panel admin-panel-flush">
        <div className="admin-panel-header"><h2>Recent activity</h2><Link to="/admin/audit">View audit log <Icon name="arrow" className="size-4" /></Link></div>
        {activity.length ? <div className="overflow-x-auto"><table className="admin-table">
          <thead><tr><th>Action</th><th>Subject</th><th>Time</th></tr></thead>
          <tbody>{activity.slice(0, 6).map((entry) => <tr key={entry.id}>
            <td><Link to={'/admin/audit/' + encodeURIComponent(entry.id)}>{entry.action}</Link></td>
            <td className="wrap-break-word">{entry.subject}</td>
            <td><time dateTime={new Date(entry.at).toISOString()}>{timestamp(entry.at)}</time></td>
          </tr>)}</tbody>
        </table></div> : <p className="admin-empty">No activity recorded yet.</p>}
      </section>
      <section className="admin-panel admin-panel-flush">
        <div className="admin-panel-header"><h2>Work queues</h2></div>
        <div>{queues.map((queue) => <Link key={queue.path} to={'/admin/' + queue.path} className="admin-queue">
          <span><strong>{queue.title}</strong><small>{queue.detail}</small></span><Icon name="arrow" className="size-4 shrink-0" />
        </Link>)}</div>
      </section>
    </div>
  </div>
}

function IdentityPreview({ selfie, kind }: { selfie?: boolean; kind: string }) {
  return <figure className="min-w-0 overflow-hidden rounded-xl border border-line bg-icon">
    <div className="grid aspect-[1.65] place-items-center bg-icon p-3 text-muted">
      <div className="grid justify-items-center gap-2 text-center"><Icon name={selfie ? 'user' : 'lock'} className="size-7 text-accent" /><span className="text-xs">Evidence preview unavailable</span></div>
    </div>
    <figcaption className="p-3 text-sm font-semibold">{selfie ? 'Selfie evidence' : `Document · ${kind}`}</figcaption>
  </figure>
}

function VerificationQueue({ id }: { id?: string }) {
  const { directory, decideVerification } = useDemo()
  const navigate = useNavigate()
  const [filter, setFilter] = useState('Pending')
  const [error, setError] = useState('')
  const subject = directory.find((entry) => entry.email === id && entry.reviewCase)
  if (id && !subject) return <Heading title="Submission not found" back="/admin/verification">This verification submission is not available.</Heading>
  if (subject?.reviewCase) {
    const check = subject.reviewCase
    return <>
      <Heading title={subject.name} back="/admin/verification">Verification submission · {subject.email}</Heading>
      <div className="grid items-start gap-4 xl:grid-cols-[1.45fr_1fr]">
        <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Identity comparison</h2><div className="grid gap-3 sm:grid-cols-2"><IdentityPreview kind={check.kind} /><IdentityPreview kind={check.kind} selfie /></div><Note>Secure identity evidence is not connected in this frontend. Review flags and decisions here are part of the local workflow.</Note></section>
        <section className={`${panel} space-y-4`}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className={sectionTitle}>Review decision</h2><StatusBadge status={subject.verification} /></div><dl className="space-y-2 text-sm"><div><dt className="font-bold">Match result</dt><dd>{check.match}</dd></div><div><dt className="font-bold">Flag</dt><dd>{check.flag}</dd></div><div><dt className="font-bold">Submitted</dt><dd>{timestamp(check.at)}</dd></div></dl>
          {subject.verification === 'Under manual review' ? <form className="space-y-3 border-t border-line pt-4" onSubmit={(event) => {
            event.preventDefault()
            const reason = formValue(new FormData(event.currentTarget), 'reason')
            const decision = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')
            if (!decision || !decideVerification(subject.email, decision === 'approve', reason)) { setError('Enter a reason of 500 characters or fewer before recording your decision.'); return }
            navigate('/admin/verification')
    }}><Field id="decision-reason" label="Decision reason"><TextArea id="decision-reason" name="reason" rows={3} maxLength={500} required /></Field>{error && <ErrorState>{error}</ErrorState>}<div className={actions}><Button type="submit" value="approve">Approve</Button><Button type="submit" value="reject" variant="secondary">Reject</Button></div></form> : check.reason && <div className="rounded-xl bg-icon p-3 text-sm"><strong>Decision reason</strong><p className="mt-1 wrap-break-word">{check.reason}</p>{check.decisionAt && <p className={`${detailText} mt-2`}>Decision recorded {timestamp(check.decisionAt)}</p>}</div>}
        </section>
      </div>
    </>
  }
  const entries = directory.filter((entry) => entry.reviewCase && (filter === 'Pending' ? entry.verification === 'Under manual review' : entry.verification === 'Verified' || entry.verification === 'Rejected')).sort((a, b) => (b.reviewCase!.decisionAt ?? b.reviewCase!.at) - (a.reviewCase!.decisionAt ?? a.reviewCase!.at))
  return <><Heading title="Verification review">Review flagged or escalated identity submissions.</Heading>
    <div className="mb-4"><Filters options={['Pending', 'Decided']} active={filter} select={setFilter} label="Verification status" /></div>
    {entries.length ? <ul className={`${panel} divide-y divide-line !py-1`}>{entries.map((entry) => <li key={entry.email} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-bold">{entry.name}</p><p className={`${detailText} wrap-break-word`}>{entry.email} · {entry.reviewCase?.flag}</p><p className={detailText}>{timestamp(entry.reviewCase!.at)}</p></div><div className={actions}><StatusBadge status={entry.verification} /><Link className={linkButton} to={`/admin/verification/${encodeURIComponent(entry.email)}`}>{filter === 'Pending' ? 'Review submission' : 'View decision'}</Link></div></li>)}</ul> : <EmptyState title="No submissions in this view">New escalations and recorded decisions appear here.</EmptyState>}
  </>
}

function Users({ id, data }: { id?: string; data: AdminData }) {
  const { directory, manageAccount, reviewDeletion } = useDemo()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('All users')
  const [confirm, setConfirm] = useState<AccountStatus | null>(null)
  const isHost = (entry: DirectoryUser) => data.listings.some((item) => item.owner === entry.email)
  const subject = directory.find((entry) => entry.email === id)
  if (id && !subject) return <Heading title="User not found" back="/admin/users">This marketplace account isn’t available.</Heading>
  if (subject) {
    const status = subject.status ?? 'Active'
    return <><Heading title={subject.name} back="/admin/users">Marketplace account · {subject.email}</Heading>
      <div className="grid gap-4 md:grid-cols-2"><section className={`${panel} space-y-3`}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className={sectionTitle}>Account details</h2><StatusBadge status={status} /></div><dl className="space-y-2 text-sm">
        <div><dt className="font-bold">Marketplace roles</dt><dd>{isHost(subject) ? 'Traveler and Host' : 'Traveler'}</dd></div>
        <div><dt className="font-bold">Verification</dt><dd>{subject.verification}</dd></div>
        <div><dt className="font-bold">Listings owned</dt><dd>{data.listings.filter((item) => item.owner === subject.email).length}</dd></div>
        <div><dt className="font-bold">Stay bookings</dt><dd>{data.reservations.filter((item) => item.owner === subject.email).length}</dd></div>
      </dl></section>
        <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Manage access</h2><p className={detailText}>Suspended and deactivated accounts cannot sign in. Existing bookings and listing records are retained.</p>
          <div className={actions}>{status !== 'Active' && <Button onClick={() => setConfirm('Active')}>Reactivate</Button>}{status === 'Active' && <Button variant="secondary" onClick={() => setConfirm('Suspended')}>Suspend</Button>}{status !== 'Deactivated' && <Button variant="secondary" onClick={() => setConfirm('Deactivated')}>Deactivate</Button>}</div>
          <div className="space-y-2 border-t border-line pt-3"><h3 className="text-sm font-bold">Account deletion request</h3>{subject.deletionRequested ? <><p className={detailText}>Pending. Marking it reviewed does not delete any data.</p><Button variant="secondary" onClick={() => reviewDeletion(subject.email)}>Mark reviewed</Button></> : <p className={detailText}>No pending deletion request.</p>}</div>
        </section>
      </div>
      {confirm && <Modal title={`${confirm === 'Active' ? 'Reactivate' : confirm === 'Suspended' ? 'Suspend' : 'Deactivate'} account?`} onClose={() => setConfirm(null)}><div className="space-y-4"><p className={detailText}>{subject.name} {confirm === 'Active' ? 'will be able to sign in again' : 'won’t be able to sign in'}.</p><div className={actions}><Button onClick={() => { manageAccount(subject.email, confirm); setConfirm(null) }}>Confirm change</Button><Button variant="secondary" onClick={() => setConfirm(null)}>Cancel</Button></div></div></Modal>}
    </>
  }
  const entries = directory.filter((entry) => `${entry.name} ${entry.email}`.toLowerCase().includes(query.trim().toLowerCase()) && (filter === 'All users' || (filter === 'Hosts' && isHost(entry)) || filter === 'Travelers' || (filter === 'Deletion requests' && entry.deletionRequested)))
  return <><Heading title="User management">Find travelers and hosts, manage access, and review account deletion requests.</Heading>
    <div className={`${panel} mb-4 space-y-4`}><Field id="admin-user-search" label="Search name or email"><Input id="admin-user-search" type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search marketplace accounts" /></Field><Filters options={['All users', 'Travelers', 'Hosts', 'Deletion requests']} active={filter} select={setFilter} label="Account filters" /></div>
    {entries.length ? <ul className={`${panel} divide-y divide-line !py-1`}>{entries.map((entry) => <li key={entry.email} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-bold">{entry.name}</p><p className={`${detailText} wrap-break-word`}>{entry.email} · {isHost(entry) ? 'Traveler and Host' : 'Traveler'}</p></div><div className={actions}><StatusBadge status={entry.status ?? 'Active'} />{entry.deletionRequested && <StatusBadge status="Deletion requested" />}<Link className={linkButton} to={`/admin/users/${encodeURIComponent(entry.email)}`}>View account</Link></div></li>)}</ul> : <EmptyState title="No matching users">Try a different name, email, or account filter.</EmptyState>}
  </>
}

function Listings({ data }: { data: AdminData }) {
  const { moderateListing } = useTraveler()
  const [filter, setFilter] = useState('Published')
  const [target, setTarget] = useState<string | null>(null)
  const [error, setError] = useState('')
  const entries = data.listings.filter((item) => filter === 'Reported' ? item.status !== 'Removed' && data.reports.some((report) => report.propertyId === item.id) : item.status === filter)
  return <><Heading title="Listing moderation">Review published and reported listings. Removing a listing hides it from search without cancelling existing bookings.</Heading>
    <div className="mb-4"><Filters options={['Published', 'Reported', 'Removed']} active={filter} select={setFilter} label="Listing filters" /></div>
    {entries.length ? <div className="grid gap-4 xl:grid-cols-2">{entries.map((item) => {
      const reports = data.reports.filter((report) => report.propertyId === item.id)
      return <article key={item.id} className={`${panel} space-y-3`}>
        <div className="flex items-start gap-3">{item.input.photos[0] && <StayPhoto photo={item.input.photos[0]} className="h-16 !w-20 shrink-0 rounded-lg" />}<div className="min-w-0"><h2 className={`${sectionTitle} wrap-break-word`}>{item.input.name || 'Untitled listing'}</h2><p className={detailText}>{item.input.town}, {item.input.district}</p></div></div>
        <div className={actions}><StatusBadge status={item.status} />{reports.length > 0 && <StatusBadge status={`${reports.length} ${reports.length === 1 ? 'report' : 'reports'}`} />}</div>
        <p className={`${detailText} wrap-break-word`}>Host: {item.owner}</p>
        {reports.length > 0 && <ul className="space-y-2">{reports.map((report) => <li key={report.id} className="rounded-xl bg-icon p-3 text-sm"><p className="wrap-break-word"><strong>Report reason:</strong> {report.reason}</p><p className={`${detailText} wrap-break-word`}>{report.owner} · {timestamp(report.at)}</p></li>)}</ul>}
        {item.status === 'Removed' ? data.moderated[item.id] && <p className={`${detailText} wrap-break-word`}><strong>Removal reason:</strong> {data.moderated[item.id]}</p> : <Button variant="secondary" onClick={() => { setTarget(item.id); setError('') }}>Remove listing</Button>}
      </article>
    })}</div> : <EmptyState title="No listings in this view">Choose another status to see other listings.</EmptyState>}
    {target && <Modal title="Remove listing?" onClose={() => setTarget(null)}><form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      if (moderateListing(target, formValue(new FormData(event.currentTarget), 'reason'))) setTarget(null)
      else setError('Enter a removal reason of 500 characters or fewer.')
    }}><p className={detailText}>This hides the listing from travelers and blocks it from being republished.</p><Field id="listing-moderation-reason" label="Removal reason"><TextArea id="listing-moderation-reason" name="reason" rows={3} maxLength={500} required /></Field>{error && <ErrorState>{error}</ErrorState>}<div className={actions}><Button type="submit">Confirm removal</Button><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button></div></form></Modal>}
  </>
}

function Experiences({ data }: { data: AdminData }) {
  const { moderateExperience } = useTraveler()
  const [filter, setFilter] = useState('Published')
  const [target, setTarget] = useState<string | null>(null)
  const [error, setError] = useState('')
  const entries = data.experiences.filter((item) => item.status === filter)
  return <><Heading title="Experience moderation">Review published experiences and remove content that violates marketplace rules.</Heading>
    <div className="mb-4"><Filters options={['Published', 'Hidden', 'Removed']} active={filter} select={setFilter} label="Experience filters" /></div>
    {entries.length ? <div className="grid gap-4 xl:grid-cols-2">{entries.map((item) => <article key={item.id} className={`${panel} space-y-3`}>
      <div className="flex items-start gap-3"><img src={item.photo.src} alt="" className="h-16 w-20 shrink-0 rounded-lg object-cover" /><div className="min-w-0"><h2 className={`${sectionTitle} wrap-break-word`}>{item.title || 'Untitled experience'}</h2><p className={detailText}>{item.town}, {item.district} · {item.kind}</p></div></div>
      <div className={actions}><StatusBadge status={item.status} /></div>
      <p className={`${detailText} wrap-break-word`}>Host: {item.owner}</p>
      <p className="line-clamp-3 whitespace-pre-wrap text-sm">{item.description}</p>
      {item.status === 'Removed' ? <p className={`${detailText} wrap-break-word`}><strong>Removal reason:</strong> {data.moderatedExperiences[item.id]}</p> : <Button variant="secondary" onClick={() => { setTarget(item.id); setError('') }}>Remove experience</Button>}
    </article>)}</div> : <EmptyState title="No experiences in this view">Choose another status to review experiences.</EmptyState>}
    {target && <Modal title="Remove experience?" onClose={() => setTarget(null)}><form className="space-y-4" onSubmit={(event) => {
      event.preventDefault()
      if (moderateExperience(target, formValue(new FormData(event.currentTarget), 'reason'))) setTarget(null)
      else setError('Enter a removal reason of 500 characters or fewer.')
    }}><p className={detailText}>This removes the experience from Traveler search. Existing bookings remain unchanged.</p><Field id="experience-moderation-reason" label="Removal reason"><TextArea id="experience-moderation-reason" name="reason" rows={3} maxLength={500} required /></Field>{error && <ErrorState>{error}</ErrorState>}<div className={actions}><Button type="submit">Confirm removal</Button><Button variant="secondary" onClick={() => setTarget(null)}>Cancel</Button></div></form></Modal>}
  </>
}

function Disputes({ id, data }: { id?: string; data: AdminData }) {
  const { propertyName, updateDispute } = useTraveler()
  const [filter, setFilter] = useState('Unresolved')
  const [error, setError] = useState('')
  const item = data.disputes.find((entry) => entry.bookingId === id)
  const trip = data.reservations.find((entry) => entry.id === id)
  if (id && (!item || !trip)) return <Heading title="Case not found" back="/admin/disputes">This dispute may have been removed or the link may be out of date.</Heading>
  if (item && trip) {
    const messages = data.messages.filter((entry) => entry.owner === trip.owner && entry.propertyId === trip.propertyId)
    return <><Heading title={propertyName(trip.propertyId)} back="/admin/disputes">Dispute opened {timestamp(item.at)} · Booking {trip.id.slice(0, 12)}</Heading>
      <div className="grid items-start gap-4 xl:grid-cols-[1.25fr_1fr]">
        <div className="space-y-4"><section className={`${panel} space-y-3`}><div className="flex flex-wrap items-center justify-between gap-2"><h2 className={sectionTitle}>Traveler complaint</h2><StatusBadge status={item.status} /></div><p className={`${detailText} wrap-break-word`}>{trip.owner} · {dateLabel(trip.start)} – {dateLabel(trip.end)}</p><p className="text-sm text-accent">{item.category || 'Other'}</p><p className="wrap-break-word whitespace-pre-wrap rounded-xl bg-icon p-3 text-sm">{item.text}</p>
          {item.attachments?.length > 0 && <div className="space-y-1"><p className="text-xs text-muted">Attachments</p><ul className="list-inside list-disc text-sm text-ink">{item.attachments.map((name, index) => <li key={`${name}-${index}`} className="wrap-break-word">{name}</li>)}</ul></div>}
        </section>
          <section className={`${panel} space-y-3`}><h2 className={sectionTitle}>Message history</h2><p className={detailText}>Conversation between this traveler and the property host.</p>{messages.length ? <ul className="space-y-2">{messages.map((message) => <li key={message.id} className="rounded-xl border border-line p-3 text-sm"><p className="font-bold">{message.from === 'host' ? 'Host' : 'Traveler'}</p><p className="mt-1 wrap-break-word whitespace-pre-wrap">{message.text}</p><MessageTime value={message.at} /></li>)}</ul> : <p className={detailText}>No messages for this traveler and property.</p>}</section>
        </div>
        <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>Resolution notes</h2>
          {item.notes.length ? <ul className="space-y-2">{item.notes.map((note, index) => <li key={`${note.at}-${index}`} className="rounded-xl bg-icon p-3 text-sm"><p className={detailText}>{timestamp(note.at)} · Administrator</p><p className="mt-1 wrap-break-word whitespace-pre-wrap">{note.text}</p></li>)}</ul> : <p className={detailText}>No notes yet. Notes are only visible in the admin area.</p>}
          <form className="space-y-3" onSubmit={(event) => { event.preventDefault(); const form = event.currentTarget; const fields = new FormData(form); if (!updateDispute(item.bookingId, formValue(fields, 'status') as CaseStatus, formValue(fields, 'note'))) { setError('Write a resolution note before saving.'); return }; setError(''); const note = form.elements.namedItem('note') as HTMLTextAreaElement; note.value = '' }}>
            <Field id="dispute-status" label="Case status"><select key={item.status} id="dispute-status" name="status" defaultValue={item.status} className={`${selectStyle} w-full`}>{['Open', 'In review', 'Resolved'].map((status) => <option key={status}>{status}</option>)}</select></Field>
            <Field id="dispute-notes" label="Add a resolution note"><TextArea id="dispute-notes" name="note" required rows={3} /></Field>{error && <ErrorState>{error}</ErrorState>}<Button type="submit">Save case update</Button>
          </form>
        </section>
      </div>
    </>
  }
  const entries = data.disputes.filter((entry) => filter === 'All' || (filter === 'Unresolved' ? entry.status !== 'Resolved' : entry.status === 'Resolved'))
  return <><Heading title="Disputes and complaints">Review traveler reports, read the related conversation, and track how cases are resolved.</Heading>
    <div className="mb-4"><Filters options={['Unresolved', 'Resolved', 'All']} active={filter} select={setFilter} label="Dispute status" /></div>
    {entries.length ? <ul className={`${panel} divide-y divide-line !py-1`}>{entries.map((entry) => {
      const booking = data.reservations.find((reservation) => reservation.id === entry.bookingId)
      return <li key={entry.bookingId} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="min-w-0"><p className="font-bold">{booking ? propertyName(booking.propertyId) : 'Stay booking'}</p><p className={`${detailText} wrap-break-word`}>{booking?.owner} · {timestamp(entry.at)}</p></div><div className={actions}><StatusBadge status={entry.status} /><Link className={linkButton} to={`/admin/disputes/${entry.bookingId}`}>View case</Link></div></li>
    })}</ul> : <EmptyState title="No cases in this view">Traveler booking complaints appear here.</EmptyState>}
  </>
}

function Reports() {
  const { activity, record, setToast } = useDemo()
  const [from, setFrom] = useState(() => addDays(dateKey(), -29))
  const [to, setTo] = useState(dateKey)
  const valid = Boolean(from && to && from <= to)
  const entries = valid ? activity.filter((item) => !item.admin && dateKey(new Date(item.at)) >= from && dateKey(new Date(item.at)) <= to) : []
  const categories = ['Account registered', 'Verification submitted', 'Listing published', 'Listing reported', 'Stay booked', 'Experience booked', 'Dispute opened']
  const totals = categories.map((label) => ({ label, count: entries.filter((item) => item.action === label).length }))
  const max = Math.max(1, ...totals.map((item) => item.count))
  function download() {
    if (!valid) return
    const blob = new Blob([['From,To,Activity,Count', ...totals.map((item) => `${from},${to},${item.label},${item.count}`)].join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `air-visitor-report-${from}-${to}.csv`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    record('Report exported', `${from} through ${to}`, true)
    setToast('CSV report downloaded.')
  }
  return <><Heading title="Platform reports">Track platform events by activity date.</Heading>
    <div className={`${panel} mb-4 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]`}><Field id="report-from" label="From date"><Input id="report-from" type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></Field><Field id="report-to" label="Through date"><Input id="report-to" type="date" value={to} onChange={(event) => setTo(event.target.value)} /></Field><Button onClick={download} disabled={!valid}><Icon name="upload" className="size-4 rotate-180" /> Export CSV</Button></div>
    {!valid && <ErrorState>Enter both dates, with the end on or after the start.</ErrorState>}
    {valid && <section className={`${panel} space-y-4`}><div><h2 className={sectionTitle}>Activity by category</h2><p className={detailText}>{dateLabel(from)} – {dateLabel(to)}</p></div><ul className="space-y-3">{totals.map((entry) => <li key={entry.label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[190px_minmax(0,1fr)_3ch]"><span>{entry.label}</span><span aria-hidden="true" className="col-span-2 row-start-2 h-2 overflow-hidden rounded-full bg-icon sm:col-span-1 sm:col-start-2 sm:row-start-auto"><span className="block h-full rounded-full bg-accent" style={{ width: `${100 * entry.count / max}%` }} /></span><strong className="col-start-2 row-start-1 text-right sm:col-start-3 sm:row-start-auto">{entry.count}</strong></li>)}</ul></section>}
  </>
}

function Audit({ id }: { id?: string }) {
  const { activity } = useDemo()
  const [query, setQuery] = useState('')
  const [scope, setScope] = useState('All activity')
  const [action, setAction] = useState('All actions')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const valid = !from || !to || from <= to
  const actionsList = [...new Set(activity.map((entry) => entry.action))].sort()
  const entries = valid ? activity.filter((entry) => {
    const day = dateKey(new Date(entry.at))
    return (scope === 'All activity' || (scope === 'Administrator' ? entry.admin : !entry.admin)) &&
      (action === 'All actions' || entry.action === action) && (!from || day >= from) && (!to || day <= to) &&
      `${entry.who} ${entry.action} ${entry.subject}`.toLowerCase().includes(query.trim().toLowerCase())
  }).sort((a, b) => b.at - a.at) : []
  const pages = Math.max(1, Math.ceil(entries.length / 10))
  const current = Math.min(page, pages)
  function reset() { setQuery(''); setScope('All activity'); setAction('All actions'); setFrom(''); setTo(''); setPage(1) }
  if (id) {
    const entry = activity.find((item) => item.id === id)
    if (!entry) return <ErrorPage status={404} homeTo="/admin/audit" />
    return <><Heading title="Audit entry" back="/admin/audit">Recorded activity details.</Heading>
      <section className={`${panel} space-y-4`}><h2 className={sectionTitle}>{entry.action}</h2>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">{[
          ['Recorded at', timestamp(entry.at)], ['Actor', entry.who], ['Subject', entry.subject],
          ['Activity type', entry.admin ? 'Administrator' : 'Platform'], ['Entry ID', entry.id],
        ].map(([label, value]) => <div key={label} className="min-w-0"><dt className="text-muted">{label}</dt><dd className="mt-1 wrap-break-word font-medium text-ink">{value}</dd></div>)}</dl>
      </section></>
  }
  return <><Heading title="Audit log">Review recorded administrator and platform activity.</Heading>
    <div className={`${panel} space-y-4`}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field id="audit-search" label="Search"><Input id="audit-search" type="search" placeholder="Actor, action, or subject" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1) }} /></Field>
        <Field id="audit-scope" label="Activity type"><select id="audit-scope" className={`${selectStyle} w-full`} value={scope} onChange={(event) => { setScope(event.target.value); setPage(1) }}>{['All activity', 'Administrator', 'Platform'].map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field id="audit-action" label="Action"><select id="audit-action" className={`${selectStyle} w-full`} value={action} onChange={(event) => { setAction(event.target.value); setPage(1) }}><option>All actions</option>{actionsList.map((item) => <option key={item}>{item}</option>)}</select></Field>
        <Field id="audit-from" label="From date"><Input id="audit-from" type="date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1) }} /></Field>
        <Field id="audit-to" label="Through date"><Input id="audit-to" type="date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1) }} /></Field>
      </div>
      {!valid && <p role="alert" className="text-sm text-red-700">The end date must be on or after the start date.</p>}
      <Button variant="secondary" onClick={reset}>Clear filters</Button>
      <p className={detailText}>{entries.length} {entries.length === 1 ? 'entry' : 'entries'}</p>
      {entries.length ? <ul className="divide-y divide-line">{entries.slice((current - 1) * 10, current * 10).map((entry) => <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0"><p className="text-sm font-semibold text-ink">{entry.action}</p><p className={`${detailText} wrap-break-word`}>{entry.subject} · {entry.who}</p><time className={detailText} dateTime={new Date(entry.at).toISOString()}>{timestamp(entry.at)}</time></div>
        <Link className={linkButton} to={`/admin/audit/${encodeURIComponent(entry.id)}`}>View entry</Link>
      </li>)}</ul> : valid && <EmptyState title="No matching entries">Adjust the filters to see more activity.</EmptyState>}
      {pages > 1 && <div className="flex items-center justify-between gap-2"><Button variant="secondary" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</Button><span className={detailText}>Page {current} of {pages}</span><Button variant="secondary" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</Button></div>}
    </div>
  </>
}

export default function AdminSection() {
  const { section, id } = useParams()
  const { adminData } = useTraveler()
  if (!adminData) return null
  if (section === 'verification') return <VerificationQueue key={id ?? 'queue'} id={id} />
  if (section === 'users') return <Users key={id ?? 'directory'} id={id} data={adminData} />
  if (section === 'listings' && !id) return <Listings data={adminData} />
  if (section === 'experiences' && !id) return <Experiences data={adminData} />
  if (section === 'disputes') return <Disputes key={id ?? 'cases'} id={id} data={adminData} />
  if (section === 'reports' && !id) return <Reports />
  if (section === 'audit') return <Audit id={id} />
  if (section === 'overview' && !id) return <Overview data={adminData} />
  return <ErrorPage status={404} homeTo="/admin/overview" />
}

