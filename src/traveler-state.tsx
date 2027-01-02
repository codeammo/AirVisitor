import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { neatEmail, sampleEmail, useDemo } from './demo-account'
import { allowedDistrict, listingIssues, seedListings, sharedPropertyId, toProperty, unitRows, updateCalendar, type CalendarAction, type HostListing, type ListingInput } from './host-data'
import { permissions, withSyncBlocks, type Invitation, type Permission, type SyncSource, type UnitSync } from './host-operations'
import { canManageProperty } from './access-rules'
import { bookingIssue } from './booking-rules'
import { paymentIssue, refundAmount, roundMoney } from './payment-rules'
import { canModerateContent } from './review-rules'
import { canReplyToConversation, canStartConversation, messageIssue, reviewIssue } from './communication-rules'
import { payoutSummary, type PayoutDestination, type PayoutRecord } from './payout-data'
import { addDays, bookingConfig, cancelDays, dateKey, dateLabel, experiences as seedExperiences, isAvailable, linkedSelection, mockTrips, nightsBetween, priceTotal, properties, selectionInfo, staySubtotal, type Currency, type StaySelection, type Trip } from './traveler-data'

type RequestStatus = 'Pending' | 'Approved' | 'Declined' | 'Expired' | 'Booked'
type StayRequest = StaySelection & { id: string; owner: string; message: string; status: RequestStatus; expires: number; bookingId?: string }
type ExperienceChoice = { experienceId: string; day: string; guests: number; tripId?: string }
type ExperienceBooking = ExperienceChoice & { id: string; owner: string; total: number; currency: Currency }
type Draft = { id: string; owner: string; stay?: StaySelection; experience?: ExperienceChoice; requestId?: string; holdUntil: number; quotedStaySubtotal?: number; status: 'Ready' | 'Pending' | 'Failed' | 'Unavailable' | 'Confirmed'; bookingId?: string; experienceBookingId?: string; transactionId?: string }
type Transaction = { id: string; owner: string; title: string; status: 'Pending' | 'Succeeded' | 'Failed' | 'Refunded'; total: number; currency: Currency; at: number; bookingId?: string; checkoutId?: string; subtotal?: number; fee?: number; refundOf?: string }
type Notice = { id: string; owner: string; title: string; text: string; to: string; at: number; read: boolean }
type Message = { id: string; owner: string; propertyId: string; from: 'you' | 'host'; text: string; at: number; requestId?: string }
type Review = { tripId: string; propertyId: string; name: string; rating: string; text: string }
export type CaseStatus = 'Open' | 'In review' | 'Resolved'
type Dispute = { bookingId: string; category: string; text: string; attachments: string[]; status: CaseStatus; at: number; notes: { text: string; at: number }[] }
type ListingReport = { id: string; propertyId: string; owner: string; reason: string; at: number }
type ExperienceInput = Omit<(typeof seedExperiences)[number], 'id' | 'host' | 'max'> & { max: number | null; status: 'Draft' | 'Published' | 'Hidden' | 'Archived' | 'Removed' }
export type ManagedExperience = Omit<(typeof seedExperiences)[number], 'max'> & { max: number | null; owner: string; status: ExperienceInput['status']; working?: ExperienceInput }
const key = () => crypto.randomUUID()
const bookingsPath = '/workspace/trips'
const bookingPath = (id: string) => `/bookings/${id}`
const seedRequests = (): StayRequest[] => [{ id: 'host-request-1', owner: 'isha@airvisitor.example', propertyId: 'mirissa', start: addDays(dateKey(), 4), end: addDays(dateKey(), 6), selection: ['loft'], guests: 2, message: 'We’re arriving from Galle by train. Would a late afternoon check-in work?', status: 'Pending', expires: Date.now() + 24 * 3600000 }]
const seededTrips = (): Trip[] => {
  const today = dateKey()
  return [...mockTrips(today).map((trip) => ({ ...trip, total: staySubtotal(properties.find((item) => item.id === trip.propertyId)!, trip.selection, trip.start, trip.end) })), { id: 'past-stay', owner: sampleEmail, propertyId: 'mirissa', start: addDays(today, -12), end: addDays(today, -9), selection: ['loft'], guests: 2, total: 222, currency: 'USD' },
    { id: 'demo-payout-queued', owner: 'dev@airvisitor.example', propertyId: 'tangalle', start: addDays(today, -4), end: addDays(today, -1), selection: ['ocean'], guests: 2, total: 354, currency: 'USD' },
    { id: 'upcoming-stay', owner: sampleEmail, propertyId: 'tangalle', start: addDays(today, 12), end: addDays(today, 15), selection: ['sand'], guests: 2, total: 321, currency: 'USD' }]
}

function useTravelerState() {
  const { account, mode, setToast, admin, record } = useDemo()
  const owner = account?.email ?? ''
  const [saved, setSaved] = useState<Record<string, string[]>>({})
  const [reservations, setTrips] = useState<Trip[]>(seededTrips)
  const [drafts, setDrafts] = useState<Draft[]>([])
  const [requests, setRequests] = useState<StayRequest[]>(seedRequests)
  const [listings, setListings] = useState<HostListing[]>(() => seedListings(sampleEmail))
  const [invites, setInvites] = useState<Invitation[]>([
    { id: 'maya-invite', propertyId: sharedPropertyId, sender: 'Maya', recipient: sampleEmail, permissions: ['Messaging', 'Block Calendar'], status: 'Pending' },
    { id: 'demo-outbound-invite', propertyId: 'mirissa', sender: 'Sam Perera', recipient: 'isha@airvisitor.example', permissions: ['Handle Bookings'], status: 'Pending' },
  ])
  const [sync, setSync] = useState<Record<string, Record<string, UnitSync>>>({})
  const [experiences, setExperiences] = useState<ManagedExperience[]>(() => seedExperiences.map((item, index) => ({ ...item, owner: index === 0 ? 'maya@airvisitor.example' : sampleEmail, status: 'Published' })))
  const [experienceBlocks, setExperienceBlocks] = useState<Record<string, string[]>>({})
  const [hostRead, setHostRead] = useState<Record<string, string[]>>({})
  const [activities, setActivities] = useState<ExperienceBooking[]>([])
  const [transactions, setTransactions] = useState<Transaction[]>(() => seededTrips().filter((trip) => trip.owner).map((trip) => ({ id: trip.id, owner: trip.owner, title: properties.find((property) => property.id === trip.propertyId)!.name, status: 'Succeeded', total: trip.total, currency: 'USD', at: Date.now() - 14 * 86400000 })))
  const [payoutRecords, setPayoutRecords] = useState<Record<string, PayoutRecord>>(() => ({
    'past-stay': { status: 'Paid', paidAt: addDays(dateKey(), -8), feeAmount: 0 },
    'demo-payout-queued': { status: 'Failed', reason: 'The payout destination needs verification.' },
  }))
  const [payoutDestinations, setPayoutDestinations] = useState<Record<string, PayoutDestination>>({})
  const [notices, setNotices] = useState<Notice[]>(() => [
    { id: 'reminder', owner: sampleEmail, title: 'Stay reminder', text: 'Your Tangalle stay is coming up. Check your booking for arrival details.', to: bookingPath('demo-upcoming'), at: Date.now() - 3600000, read: false },
    { id: 'update', owner: sampleEmail, title: 'Traveler update', text: 'You can now add a local experience to your stay.', to: '/workspace/experiences', at: Date.now() - 86400000, read: false },
    { id: 'first-message', owner: sampleEmail, title: 'New message from Isuru', text: 'Your host sent a note about your Tangalle stay.', to: '/messages/tangalle', at: Date.now() - 1800000, read: false },
  ])
  const [messages, setMessages] = useState<Message[]>(() => [
    { id: 'welcome', owner: sampleEmail, propertyId: 'tangalle', from: 'host', text: 'Hi Sam! Let me know if you have any questions before your stay in Tangalle.', at: Date.now() - 1800000 },
    { id: 'host-inbox-mirissa', owner: 'isha@airvisitor.example', propertyId: 'mirissa', from: 'you', text: 'Hello! Is there somewhere to leave our bags before check-in?', at: Date.now() - 2400000 },
    { id: 'host-inbox-tangalle', owner: 'dev@airvisitor.example', propertyId: 'tangalle', from: 'you', text: 'Is there parking near the villa? We’re driving down on Friday.', at: Date.now() - 800000 },
    { id: 'host-inbox-shared', owner: 'leah@airvisitor.example', propertyId: sharedPropertyId, from: 'you', text: 'What’s the easiest way to walk to Dalawella Beach from the house?', at: Date.now() - 1600000 },
  ])
  const [conversations, setConversations] = useState<Record<string, string[]>>({})
  const [reviews, setReviews] = useState<Review[]>([])
  const [disputes, setDisputes] = useState<Dispute[]>(() => [
    { bookingId: 'demo-payout-queued', category: 'Property not as described', text: 'The parking instructions didn’t match the listing. I’d like help clarifying what was included.', attachments: [], status: 'Open', at: Date.now() - 14400000, notes: [] },
  ])
  const [reports, setReports] = useState<ListingReport[]>(() => [
    { id: 'seed-report', propertyId: sharedPropertyId, owner: 'leah@airvisitor.example', reason: 'Beach access description may be out of date.', at: Date.now() - 3600000 },
  ])
  const [moderated, setModerated] = useState<Record<string, string>>({})
  const [moderatedExperiences, setModeratedExperiences] = useState<Record<string, string>>({})
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])
  const wishlist = saved[owner] ?? []
  const effectiveListings = listings.map((listing) => withSyncBlocks(listing, sync[listing.id]))
  const catalog = effectiveListings.flatMap((listing) => { const property = toProperty(listing); return property ? [property] : [] })
  const published = catalog.filter((property) => listings.some((listing) => listing.id === property.id && listing.status === 'Published'))
  const incomingInvites = invites.filter((invite) => invite.recipient === owner)
  const can = (id: string, permission: Permission) => canManageProperty({
    verified: account?.verification === 'Verified', mode, owner, propertyId: id, permission, listings, invites,
  })
  const managed = effectiveListings.filter((listing) => permissions.some((permission) => can(listing.id, permission)))
  const listingById = (id: string) => listings.find((listing) => listing.id === id)
  const outgoingInvites = invites.filter((invite) => invite.recipient !== owner && can(invite.propertyId, 'Full Control'))
  const publicExperiences = experiences.filter((item) => item.status === 'Published')
  const experienceById = (id?: string) => experiences.find((entry) => entry.id === id)
  const propertyById = (id?: string) => catalog.find((property) => property.id === id)
  const liveRequest = (request: StayRequest, time: number): StayRequest => (request.status === 'Pending' || request.status === 'Approved') && (request.expires <= time || request.start < dateKey()) ? { ...request, status: 'Expired' } : request
  const hold = (draft: Draft, time: number) => Boolean(draft.stay && (draft.status === 'Ready' || draft.status === 'Failed' || draft.status === 'Pending') && draft.holdUntil > time)
  function inventory(time: number, ignoreId?: string, ignoreOwner?: string) {
    return [...reservations.filter((trip) => !trip.cancelled), ...drafts.flatMap((draft): Trip[] => draft.stay && hold(draft, time) && draft.id !== ignoreId && draft.owner !== ignoreOwner ? [{ ...draft.stay, id: draft.id, owner: '', total: 0, hold: true }] : [])]
  }
  function available(stay: StaySelection, time: number, ignoreId?: string, ignoreOwner?: string) {
    const property = published.find((item) => item.id === stay.propertyId)
    return !bookingIssue(property, stay, dateKey(new Date(time)), inventory(time, ignoreId, ignoreOwner))
  }
  function saveListing(id: string | undefined, input: ListingInput, publish: boolean) {
    const old = listings.find((item) => item.id === id)
    if (account?.verification !== 'Verified' || (id ? !can(id, 'Full Control') : mode !== 'Host')) return 'No permission to make this change.'
    if (publish) {
      if (id && moderated[id]) return 'This listing was removed by an administrator and cannot be republished.'
      const issues = listingIssues(input)
      if (issues.length) {
        record('Listing validation failed', input.name || 'Untitled listing')
        return issues[0].text
      }
      if (old) {
        const units = unitRows(input)
        const inUse = [...reservations.filter((trip) => !trip.cancelled), ...inventory(Date.now()).filter((trip) => trip.hold)].filter((trip) => trip.propertyId === old.id)
        if (inUse.some((trip) => trip.selection.some((unit) => !units.some((entry) => entry.id === unit)))) return 'A unit with a booking or checkout hold can’t be removed. Keep the unit to preserve the reservation.'
      }
    }
    const next: HostListing = { id: old?.id ?? key(), owner: old?.owner ?? owner, hostName: old ? old.hostName : account.name, status: publish ? 'Published' : 'Draft', input, calendar: old?.calendar ?? {} }
    const saved = !publish && old && old.status !== 'Draft' ? { ...old, working: input } : next
    setListings((items) => old ? items.map((item) => item.id === old.id ? saved : item) : [...items, saved])
    record(publish ? old?.status === 'Published' ? 'Listing updated' : 'Listing published' : 'Listing draft saved', input.name || 'Untitled listing')
    setToast(publish ? 'Listing published and visible to travelers.' : old?.status === 'Published' ? 'Draft changes saved. The published listing is unchanged.' : old?.status === 'Hidden' ? 'Draft changes saved. The listing remains hidden.' : old?.status === 'Removed' ? 'Draft changes saved. The listing remains removed.' : 'Listing saved as a draft.')
    return ''
  }
  function removeListing(id: string) {
    const listing = listings.find((item) => item.id === id)
    if (!listing || !can(id, 'Full Control') || listing.status === 'Removed') return
    setListings((items) => items.map((item) => item.id === id ? { ...item, status: 'Removed' } : item))
    record('Listing removed by host', listing.input.name || id)
    setToast('Listing removed from Traveler search. Existing bookings are unchanged.')
  }
  function setListingVisibility(id: string, visible: boolean) {
    const listing = listings.find((item) => item.id === id)
    if (!listing || !can(id, 'Full Control') || moderated[id]) return
    if (visible ? listing.status !== 'Hidden' : listing.status !== 'Published') return
    if (visible) {
      const issues = listingIssues(listing.input)
      if (issues.length) { setToast('Update the listing before making it visible: ' + issues[0].text); return }
    }
    setListings((items) => items.map((item) => item.id === id ? { ...item, status: visible ? 'Published' : 'Hidden' } : item))
    record(visible ? 'Listing made visible' : 'Listing hidden', listing.input.name || id)
    setToast(visible ? 'Listing is visible to travelers again.' : 'Listing hidden from Traveler search. Existing bookings are unchanged.')
  }
  function reportListing(propertyId: string, reason: string) {
    if (account?.verification !== 'Verified' || !published.some((item) => item.id === propertyId) || !reason.trim()) return 'Enter a reason for reporting this published listing.'
    if (reports.some((item) => item.owner === owner && item.propertyId === propertyId)) return 'You’ve already reported this listing.'
    setReports((items) => [{ id: key(), propertyId, owner, reason: reason.trim(), at: Date.now() }, ...items])
    record('Listing reported', propertyById(propertyId)?.name ?? propertyId)
    setToast('Your listing report has been submitted.')
    return ''
  }
  function moderateListing(id: string, reason: string) {
    const listing = listingById(id)
    if (!listing || !canModerateContent({ isAdmin: admin, status: listing.status, reason })) return false
    setModerated((items) => ({ ...items, [id]: reason.trim() }))
    setListings((items) => items.map((item) => item.id === id ? { ...item, status: 'Removed' } : item))
    record('Listing removed', `${listing.input.name || id} · ${reason.trim()}`, true)
    notify('Listing removed by moderation', reason.trim(), '/workspace/listings', listing.owner)
    setToast('Listing removed from search. Existing bookings were kept.')
    return true
  }
  function editCalendar(id: string, unit: string, start: string, end: string, action: CalendarAction, price: number) {
    const listing = listings.find((item) => item.id === id && item.status !== 'Removed')
    if (!can(id, action === 'block' || action === 'unblock' ? 'Block Calendar' : 'Full Control')) return 'No permission to change these dates.'
    if (!listing || !unitRows(listing.input).some((entry) => entry.id === unit) || start < dateKey()) return 'Choose a valid unit and a date from today onward.'
    const conflict = (action === 'block' || action === 'sync') && inventory(Date.now()).find((trip) => trip.propertyId === id && start < trip.end && end > trip.start && linkedSelection([unit], trip.selection))
    if (conflict) return `${conflict.hold ? 'A checkout hold' : 'A reservation'} overlaps ${dateLabel(start > conflict.start ? start : conflict.start)} for this option or a linked unit. Choose different dates.`
    const updated = updateCalendar(listing.calendar, unit, start, end, action, price)
    if (updated === listing.calendar) return 'Choose an end date after the start, up to 366 nights. A rate must be greater than zero.'
    setListings((items) => items.map((item) => item.id === id ? { ...item, calendar: updated } : item))
    record('Listing calendar updated', `${listing.input.name || id} · ${unit} · ${start} to ${end} · ${action}`)
    setToast('Calendar updated.')
    return ''
  }
  function notify(title: string, text: string, to: string, recipient = owner) {
    setNotices((items) => [{ id: key(), owner: recipient, title, text, to, at: Date.now(), read: false }, ...items])
  }
  function savePayoutDestination(bank: string, lastFour: string) {
    if (mode !== 'Host' || !owner || !bank.trim() || !/^\d{4}$/.test(lastFour)) return false
    setPayoutDestinations((items) => ({ ...items, [owner]: { bank: bank.trim(), lastFour, status: 'Awaiting verification' } }))
    setToast('Payout destination details saved for verification.')
    return true
  }
  function retryPayout(id: string) {
    const trip = reservations.find((item) => item.id === id && !item.cancelled && can(item.propertyId, 'Full Control'))
    if (!trip || mode !== 'Host' || listingById(trip.propertyId)?.owner !== owner || payoutRecords[id]?.status !== 'Failed' || !payoutDestinations[owner]) return false
    setPayoutRecords((items) => ({ ...items, [id]: { status: 'Pending' } }))
    setToast('Payout returned to pending review.')
    return true
  }

  function saveInvite(id: string | undefined, propertyId: string, email: string, chosen: Permission[]) {
    const recipient = neatEmail(email)
    const listing = listingById(propertyId)
    const old = id ? outgoingInvites.find((invite) => invite.id === id && invite.propertyId === propertyId && invite.recipient === recipient && (invite.status === 'Pending' || invite.status === 'Accepted')) : undefined
    if (!listing || !can(propertyId, 'Full Control') || (id && !old)) return 'No permission to change this invitation.'
    if (!id && listing.status === 'Removed') return 'Choose an active property.'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient) || recipient === owner || recipient === listing.owner) return 'Enter another person’s valid email address.'
    if (!chosen.length || chosen.some((item) => !permissions.includes(item))) return 'Choose at least one permission.'
    if (!old && invites.some((invite) => invite.propertyId === propertyId && invite.recipient === recipient && (invite.status === 'Pending' || invite.status === 'Accepted'))) return 'This email already has an invitation or access to this property.'
    const next: Invitation = { id: old?.id ?? key(), propertyId, recipient, sender: old?.sender ?? account!.name, permissions: chosen.includes('Full Control') ? ['Full Control'] : [...new Set(chosen)], status: old?.status ?? 'Pending' }
    setInvites((items) => old ? items.map((invite) => invite.id === id ? next : invite) : [next, ...items])
    setToast(old ? 'Permissions updated.' : 'Invitation created and sent.')
    return ''
  }
  function revokeInvite(id: string) {
    if (!outgoingInvites.some((invite) => invite.id === id && (invite.status === 'Pending' || invite.status === 'Accepted'))) return
    setInvites((items) => items.map((invite) => invite.id === id ? { ...invite, status: 'Revoked' } : invite))
    setToast('Invitation revoked. Property access was removed.')
  }
  function respondToInvite(id: string, accept: boolean) {
    if (account?.verification !== 'Verified' || !incomingInvites.some((invite) => invite.id === id && invite.status === 'Pending')) return
    setInvites((items) => items.map((invite) => invite.id === id ? { ...invite, status: accept ? 'Accepted' : 'Declined' } : invite))
    setToast(accept ? 'Invitation accepted. Co-host mode is now available.' : 'Invitation declined.')
  }

  function syncCalendar(id: string, unit: string, source: keyof UnitSync, action: 'sync' | 'error' | 'disconnect', url?: string) {
    const listing = listingById(id)
    if (!listing || listing.status === 'Removed' || !can(id, 'Full Control') || !unitRows(listing.input).some((entry) => entry.id === unit)) return
    const current = sync[id]?.[unit]?.[source]
    const save = (next?: SyncSource) => setSync((previous) => ({ ...previous, [id]: { ...previous[id], [unit]: { ...previous[id]?.[unit], [source]: next } } }))
    if (action === 'disconnect') { save(); setToast('Calendar disconnected. Imported blocks were removed.'); return }
    if (action === 'error') { save({ ...current, error: 'The calendar source did not respond. Existing blocks were kept. Select Sync now to retry.' }); return }
    const incoming = url ?? current?.url
    if (source === 'ical') {
      const parsed = URL.canParse(incoming ?? '') ? new URL(incoming!) : null
      if (!parsed || !['http:', 'https:', 'webcal:'].includes(parsed.protocol) || parsed.username || parsed.password) {
        save({ ...current, error: 'Enter an HTTP, HTTPS, or webcal calendar URL without embedded credentials.' })
        return
      }
    }
    const withoutCurrent = withSyncBlocks(listing, { ...sync[id], [unit]: { ...sync[id]?.[unit], [source]: undefined } })
    const property = toProperty(withoutCurrent)
    const time = Date.now()
    const busy = inventory(time)
    const today = dateKey()
    const first = Array.from({ length: 30 }, (_, index) => addDays(today, (source === 'ical' ? 8 : 15) + index))
      .find((day) => property && isAvailable(property, [unit], day, addDays(day, 1), busy))
    if (!first) { save({ ...current, error: 'No open night was found in the selected sync window. Existing blocks were kept.' }); return }
    save({ url: source === 'ical' ? incoming : undefined, connected: true, last: time, days: [first] })
    setToast('Calendar synced.')
  }

  function saveExperience(id: string | undefined, input: ExperienceInput) {
    const old = experienceById(id)
    if (!account || account.verification !== 'Verified' || mode !== 'Host' || (id && (!old || old.owner !== owner))) return 'No permission to manage this experience.'
    if (id && moderatedExperiences[id]) return 'This experience was removed by an administrator and cannot be edited or republished.'
    if (input.status === 'Published' && (!input.title.trim() || !input.town.trim() || !input.duration.trim() || !input.description.trim() || !allowedDistrict(input.district) || !['free', 'paid'].includes(input.ticketing) || !Number.isFinite(input.usd) || (input.ticketing === 'paid' && input.usd <= 0) || input.usd > 100000 || (input.max !== null && (!Number.isInteger(input.max) || input.max < 1 || input.max > 30)))) return 'Complete the experience details and enter a valid ticket price and participant limit.'
    const next = { ...input, id: id ?? key(), host: old?.host ?? account.name, owner }
    const saved: ManagedExperience = old?.status === 'Published' && input.status === 'Draft' ? { ...old, working: input } : { ...next, working: undefined }
    setExperiences((items) => old ? items.map((item) => item.id === id ? saved : item) : [saved, ...items])
    setToast(old?.status === 'Published' && input.status === 'Draft' ? 'Experience draft saved. The published version is unchanged.' : `Experience ${input.status.toLowerCase()}.`)
    return ''
  }

  function setExperienceVisibility(id: string, visible: boolean) {
    const item = experienceById(id)
    if (!item || moderatedExperiences[id] || mode !== 'Host' || item.owner !== owner || item.status !== (visible ? 'Hidden' : 'Published')) return
    setExperiences((items) => items.map((entry) => entry.id === id ? { ...entry, status: visible ? 'Published' : 'Hidden' } : entry))
    setToast(visible ? 'Experience is visible to travelers again.' : 'Experience hidden from travelers.')
  }

  function moderateExperience(id: string, reason: string) {
    const item = experienceById(id)
    if (!item || !canModerateContent({ isAdmin: admin, status: item.status, reason })) return false
    setModeratedExperiences((items) => ({ ...items, [id]: reason.trim() }))
    setExperiences((items) => items.map((entry) => entry.id === id ? { ...entry, status: 'Removed', working: undefined } : entry))
    record('Experience removed', `${item.title || id} · ${reason.trim()}`, true)
    notify('Experience removed by moderation', reason.trim(), '/workspace/host-experiences', item.owner)
    setToast('Experience removed from Traveler search. Existing bookings were kept.')
    return true
  }

  function toggleExperienceDate(id: string, day: string) {
    const item = experienceById(id)
    if (!item || mode !== 'Host' || item.owner !== owner || !/^\d{4}-\d{2}-\d{2}$/.test(day) || day < dateKey()) return
    setExperienceBlocks((current) => {
      const days = current[id] ?? []
      return { ...current, [id]: days.includes(day) ? days.filter((value) => value !== day) : [...days, day].sort() }
    })
  }

  function toggleSaved(id: string) {
    const exists = wishlist.includes(id)
    setSaved((previous) => ({ ...previous, [owner]: (previous[owner] ?? []).includes(id) ? previous[owner].filter((value) => value !== id) : [...(previous[owner] ?? []), id] }))
    setToast(exists ? 'Removed from your wishlist.' : 'Saved to your wishlist.')
  }

  function createDraft(stay?: StaySelection, experience?: ExperienceChoice, requestId?: string) {
    const time = Date.now()
    if (account?.verification !== 'Verified') return ''
    const current = requestId ? requests.find((item) => item.id === requestId && item.owner === owner) : undefined
    if (requestId && (!current || liveRequest(current, time).status !== 'Approved')) return ''
    stay = current ?? stay
    if (stay && !current && propertyById(stay.propertyId)?.bookingMode === 'request') return ''
    const ready = (!stay || available(stay, time, undefined, owner)) && (!experience || validExperience(experience, stay))
    const property = published.find((item) => item.id === stay?.propertyId)
    const quotedStaySubtotal = stay && property ? staySubtotal(property, stay.selection, stay.start, stay.end) : undefined
    const draft: Draft = { id: key(), owner, stay, experience, requestId, quotedStaySubtotal, holdUntil: Math.min(time + bookingConfig.holdMinutes * 60000, current?.expires ?? Infinity), status: ready ? 'Ready' : 'Unavailable' }
    setNow(time)
    setDrafts((items) => [...items.map((item): Draft => item.owner === owner && hold(item, time) ? { ...item, status: 'Unavailable' } : item), draft])
    return draft.id
  }
  function validExperience(choice: ExperienceChoice, stay?: StaySelection) {
    const item = publicExperiences.find((entry) => entry.id === choice.experienceId)
    const linked = choice.tripId ? reservations.find((trip) => trip.id === choice.tripId && trip.owner === owner && !trip.cancelled) : stay
    return Boolean(item && !experienceBlocks[item.id]?.includes(choice.day) && choice.day >= dateKey() && nightsBetween(dateKey(), choice.day) + (choice.day === dateKey() ? 1 : 0) > 0 && Number.isInteger(choice.guests) && choice.guests >= 1 && (item.max === null || choice.guests <= item.max) &&
      (!(stay || choice.tripId) || (linked && choice.day >= linked.start && choice.day <= linked.end && choice.guests <= linked.guests)))
  }
  function reserveFreeExperience(choice: ExperienceChoice, currency: Currency) {
    const item = publicExperiences.find((entry) => entry.id === choice.experienceId)
    if (account?.verification !== 'Verified' || item?.ticketing !== 'free' || !validExperience(choice)) return false
    const id = key()
    setActivities((items) => [...items, { ...choice, id, owner, total: 0, currency }])
    record('Free experience reserved', item.title)
    notify('Spot reserved', `Your place for ${item.title} is confirmed.`, bookingsPath)
    return true
  }
  function attachExperience(id: string, experience?: ExperienceChoice) {
    const draft = drafts.find((entry) => entry.id === id && entry.owner === owner)
    if (!draft?.stay || !hold(draft, Date.now()) || (experience && !validExperience(experience, draft.stay))) return false
    setDrafts((items) => items.map((entry) => entry.id === id ? { ...entry, experience } : entry))
    return true
  }
  function releaseDraft(id: string) {
    setDrafts((items) => items.map((entry) => entry.id === id && entry.owner === owner ? { ...entry, status: 'Unavailable' } : entry))
  }
  function pay(id: string, outcome: 'success' | 'failure' | 'taken' | 'pending', currency: Currency) {
    const draft = drafts.find((entry) => entry.id === id && entry.owner === owner)
    if (!draft || !['Failed', 'Ready', 'Pending'].includes(draft.status) || account?.verification !== 'Verified') return
    const time = Date.now()
    const property = propertyById(draft.stay?.propertyId)
    const activity = experiences.find((item) => item.id === draft.experience?.experienceId)
    const request = requests.find((item) => item.id === draft.requestId)
    const quotedSubtotal = (draft.stay && property ? staySubtotal(property, draft.stay.selection, draft.stay.start, draft.stay.end) : 0) +
      (activity && draft.experience ? activity.usd * draft.experience.guests : 0)
    const issue = paymentIssue({
      amount: priceTotal(quotedSubtotal),
      holdActive: draft.holdUntil > time,
      inventoryAvailable: !draft.stay || available(draft.stay, time, id),
      requestApproved: !request || liveRequest(request, time).status === 'Approved',
      experienceAvailable: !draft.experience || validExperience(draft.experience, draft.stay),
    })
    if (issue || outcome === 'taken') {
      if (outcome === 'taken' && draft.stay && draft.holdUntil > time && available(draft.stay, time, id)) {
        const stay = draft.stay
        setTrips((items) => [...items, { ...stay, id: key(), owner: '', total: 0 }])
      }
      releaseDraft(id)
      if (draft.status === 'Pending' && draft.transactionId) setTransactions((items) => items.map((item) => item.id === draft.transactionId ? { ...item, status: 'Failed' } : item))
      if (issue) setToast(issue)
      return
    }
    const stayAmount = draft.stay && property ? staySubtotal(property, draft.stay.selection, draft.stay.start, draft.stay.end) : 0
    const activitySubtotal = activity && draft.experience ? roundMoney(activity.usd * draft.experience.guests) : 0
    const subtotal = roundMoney(stayAmount + activitySubtotal)
    const total = priceTotal(subtotal)
    if (draft.status === 'Pending' && draft.transactionId) {
      const previous = transactions.find((item) => item.id === draft.transactionId)
      if (previous && previous.total !== total) {
        setTransactions((items) => items.map((item) => item.id === previous.id ? { ...item, status: 'Failed' } : item))
        setDrafts((items) => items.map((entry) => entry.id === id ? { ...entry, status: 'Ready', transactionId: undefined } : entry))
        return
      }
    }
    const title = [property?.name, activity?.title].filter(Boolean).join(' + ')
    const transactionId = draft.status === 'Pending' && draft.transactionId ? draft.transactionId : key()
    const transaction: Transaction = { id: transactionId, owner, title, status: outcome === 'pending' ? 'Pending' : outcome === 'failure' ? 'Failed' : 'Succeeded', total, currency, at: time, subtotal, fee: total - subtotal, checkoutId: id }
    setTransactions((items) => [transaction, ...items.filter((item) => item.id !== transactionId)])
    if (outcome === 'pending') {
      setDrafts((items) => items.map((entry) => entry.id === id ? { ...entry, status: 'Pending', transactionId } : entry))
      return
    }
    if (outcome === 'failure') {
      setDrafts((items) => items.map((entry) => entry.id === id ? { ...entry, status: 'Failed' } : entry))
      notify('Payment failed', 'No booking was confirmed. You can retry while checkout is active.', `/checkout/${id}`)
      return
    }
    const bookingId = draft.stay ? key() : undefined
    const experienceBookingId = draft.experience ? key() : undefined
    const activityTotal = subtotal ? roundMoney(total * activitySubtotal / subtotal) : 0
    if (draft.stay && bookingId) {
      const stay = draft.stay
      setTrips((items) => [...items, { ...stay, id: bookingId, owner, total: roundMoney(total - activityTotal), currency, policy: { refundDays: property?.refundDays, lateRefund: property?.lateRefund } }])
      record('Stay booked', property?.name ?? stay.propertyId)
    }
    if (draft.experience && experienceBookingId) {
      const choice = draft.experience
      setActivities((items) => [...items, { ...choice, tripId: bookingId ?? choice.tripId, id: experienceBookingId, owner, total: activityTotal, currency }])
      record('Experience booked', activity?.title ?? choice.experienceId)
    }
    if (request) setRequests((items) => items.map((item) => item.id === request.id ? { ...item, status: 'Booked', bookingId } : item))
    setTransactions((items) => items.map((item) => item.id === transactionId ? { ...item, bookingId } : item))
    setDrafts((items) => items.map((entry) => entry.id === id ? { ...entry, status: 'Confirmed', bookingId, experienceBookingId, transactionId } : entry))
    notify('Payment successful', title, '/workspace/payments')
    notify('Booking confirmed', title, bookingId ? bookingPath(bookingId) : bookingsPath)
  }
  function sendRequest(stay: StaySelection, message: string) {
    const time = Date.now()
    if (account?.verification !== 'Verified' || !available(stay, time) || messageIssue(message)) return ''
    const id = key()
    setRequests((items) => [{ ...stay, id, owner, message, status: 'Pending', expires: time + 24 * 3600000 }, ...items])
    notify('Request sent', 'Your host has 24 hours to respond.', `/requests/${id}`)
    setToast('Booking request sent.')
    return id
  }
  function resolveRequest(id: string, status: 'Approved' | 'Declined' | 'Expired', hostAction = false) {
    const request = requests.find((entry) => entry.id === id && (hostAction ? can(entry.propertyId, 'Handle Bookings') : mode === 'Traveler' && entry.owner === owner))
    if (!request || liveRequest(request, Date.now()).status !== 'Pending') return 'This request is no longer open or you don’t have permission.'
    if (status === 'Approved' && !available(request, Date.now(), undefined, request.owner)) return 'The selected dates or units are no longer available. Reply or decline instead.'
    setRequests((items) => items.map((item) => item.id === id ? { ...item, status, expires: Date.now() + 24 * 3600000 } : item))
    notify(`Request ${status.toLowerCase()}`, status === 'Approved' ? 'Pay within 24 hours to confirm, subject to availability.' : 'No booking was made and no payment was taken.', `/requests/${id}`, request.owner)
    return ''
  }
  function refundFor(trip: Trip) {
    const policy = trip.policy ?? propertyById(trip.propertyId)
    if (!policy) return 0
    return refundAmount(trip.total, trip.start, dateKey(), policy)
  }
  function cancelTrip(id: string) {
    const trip = reservations.find((item) => item.id === id && item.owner === owner && !item.cancelled && item.start >= dateKey())
    if (!trip || mode !== 'Traveler') return false
    const payment = transactions.find((item) => item.status === 'Succeeded' && (item.bookingId === id || item.id === id && !item.bookingId))
    if (!payment) { setToast('A confirmed payment is required to cancel this booking.'); return false }
    const refund = refundFor(trip)
    setTrips((items) => items.map((item) => item.id === id ? { ...item, cancelled: true, refund } : item))
    if (refund) setTransactions((items) => [{ id: key(), owner, title: propertyById(trip.propertyId)?.name ?? 'Stay', status: 'Refunded', total: refund, currency: trip.currency ?? 'USD', at: Date.now(), bookingId: id, refundOf: payment.id }, ...items])
    setToast(refund ? 'Booking cancelled. Your refund is available in Payments.' : 'Booking cancelled.')
    notify('Booking cancelled', refund ? 'Your refund appears in Payments.' : 'This stay was cancelled outside the full refund window.', bookingPath(id))
    return true
  }
  function reportProblem(id: string, category: string, text: string, attachments: string[] = []) {
    const trip = reservations.find((item) => item.id === id && item.owner === owner)
    if (!trip || !category.trim() || !text.trim()) return
    const old = disputes.find((item) => item.bookingId === id)
    const next: Dispute = { bookingId: id, category: category.trim(), text: text.trim(), attachments: [...attachments], status: old?.status ?? 'Open', at: old?.at ?? Date.now(), notes: old?.notes ?? [] }
    setDisputes((items) => old ? items.map((item) => item.bookingId === id ? next : item) : [next, ...items])
    record(old ? 'Dispute updated' : 'Dispute opened', propertyById(trip.propertyId)?.name ?? id)
    notify('Problem reported', 'Your report has been submitted.', bookingPath(id))
  }
  function updateDispute(id: string, status: CaseStatus, note: string) {
    if (!admin || !note.trim() || !disputes.some((item) => item.bookingId === id)) return false
    setDisputes((items) => items.map((item) => item.bookingId === id ? { ...item, status, notes: [...item.notes, { text: note.trim(), at: Date.now() }] } : item))
    record('Dispute reviewed', `${id} · ${status}`, true)
    setToast('Dispute status and note saved.')
    return true
  }
  function writeReview(id: string, rating: number, text: string) {
    const trip = reservations.find((item) => item.id === id && item.owner === owner)
    const issue = reviewIssue({
      verified: account?.verification === 'Verified', ownsStay: Boolean(trip), completed: Boolean(trip && trip.end <= dateKey()),
      cancelled: Boolean(trip?.cancelled), alreadyReviewed: reviews.some((item) => item.tripId === id), rating, text,
    })
    if (!trip || !account || issue) { if (issue) setToast(issue); return false }
    setReviews((items) => [...items, { tripId: id, propertyId: trip.propertyId, name: account.name, rating: rating.toFixed(1), text: text.trim() }])
    record('Review published', propertyById(trip.propertyId)?.name ?? trip.propertyId)
    setToast('Your review has been published.')
    return true
  }
  function openConversation(propertyId: string) {
    const property = propertyById(propertyId)
    const hasBooking = reservations.some((trip) => trip.owner === owner && trip.propertyId === propertyId)
    if (!canStartConversation({ verified: account?.verification === 'Verified', propertyAvailable: published.some((item) => item.id === propertyId), hasBooking, isOwnProperty: listingById(propertyId)?.owner === owner }) || !property) return false
    setConversations((items) => ({ ...items, [owner]: [...new Set([...(items[owner] ?? []), propertyId])] }))
    return true
  }
  function sendMessage(propertyId: string, text: string) {
    const property = propertyById(propertyId)
    const hasBooking = reservations.some((trip) => trip.owner === owner && trip.propertyId === propertyId)
    if (!property || !owner || !canStartConversation({ verified: account?.verification === 'Verified', propertyAvailable: published.some((item) => item.id === propertyId), hasBooking, isOwnProperty: listingById(propertyId)?.owner === owner }) || messageIssue(text)) return false
    const message: Message = { id: key(), owner, propertyId, from: 'you', text: text.trim(), at: Date.now() }
    setMessages((items) => [...items, message])
    setConversations((items) => ({ ...items, [owner]: [...new Set([...(items[owner] ?? []), propertyId])] }))
    notify('New traveler message', property.name, `/workspace/host-inbox?listing=${propertyId}`, listingById(propertyId)?.owner)
    setToast('Message sent.')
    return true
  }
  const hostMessages = messages.filter((item) => can(item.propertyId, 'Messaging'))
  const hostUnread = hostMessages.filter((item) => item.from === 'you' && !(hostRead[owner] ?? []).includes(item.id))
  function readHostThread(propertyId: string, recipient: string) {
    if (!can(propertyId, 'Messaging')) return
    setHostRead((items) => ({ ...items, [owner]: [...new Set([...(items[owner] ?? []), ...hostMessages.filter((message) => message.propertyId === propertyId && message.owner === recipient).map((message) => message.id)])] }))
  }
  function replyToGuest(propertyId: string, recipient: string, text: string) {
    if (messageIssue(text) || !canReplyToConversation({ canMessage: can(propertyId, 'Messaging'), hasGuestMessage: hostMessages.some((item) => item.propertyId === propertyId && item.owner === recipient && item.from === 'you'), recipient, host: owner })) return false
    setMessages((items) => [...items, { id: key(), owner: recipient, propertyId, from: 'host', text: text.trim(), at: Date.now() }])
    notify('New message from your host', propertyById(propertyId)?.name ?? 'Air Visitor stay', `/messages/${propertyId}`, recipient)
    readHostThread(propertyId, recipient)
    setToast('Reply sent.')
    return true
  }
  function replyToRequest(id: string, text: string) {
    const request = requests.find((entry) => entry.id === id && can(entry.propertyId, 'Handle Bookings'))
    if (!request || messageIssue(text)) return false
    setMessages((items) => [...items, { id: key(), owner: request.owner, propertyId: request.propertyId, from: 'host', text: text.trim(), at: Date.now(), requestId: id }])
    notify('Reply to your booking request', propertyById(request.propertyId)?.name ?? 'Air Visitor stay', `/requests/${id}`, request.owner)
    setToast('Your reply has been sent.')
    return true
  }

  const myMessages = messages.filter((item) => item.owner === owner && owner)
  return {
    catalog, published, propertyById, managed, can, saveListing, removeListing, setListingVisibility, editCalendar,
    syncCalendar, sync: Object.fromEntries(Object.entries(sync).filter(([id]) => can(id, 'Full Control'))),
    incomingInvites, outgoingInvites, saveInvite, revokeInvite, respondToInvite, propertyName: (id: string) => listingById(id)?.input.name || 'Untitled property',
    publicExperiences, experienceById, saveExperience, setExperienceVisibility, experienceBlocks, toggleExperienceDate, reserveFreeExperience, hostExperiences: experiences.filter((item) => mode === 'Host' && item.owner === owner),
    payoutTrips: reservations.filter((trip) => can(trip.propertyId, 'Full Control') && !trip.cancelled && trip.total > 0),
    payoutInfo: (trip: Trip) => payoutSummary(trip, payoutRecords[trip.id]),
    payoutDestination: payoutDestinations[owner], savePayoutDestination, retryPayout,
    hostTrips: reservations.filter((trip) => can(trip.propertyId, 'Handle Bookings')),
    hostRequests: requests.filter((entry) => can(entry.propertyId, 'Handle Bookings')).map((entry) => liveRequest(entry, now)),
    hostRequestReplies: messages.filter((item) => item.requestId && can(item.propertyId, 'Handle Bookings')), replyToRequest,
    hostMessages, hostUnread, readHostThread, replyToGuest,
    now, wishlist, toggleSaved, trips: inventory(now), checkAvailability: (stay: StaySelection) => available(stay, Date.now(), undefined, owner), myTrips: reservations.filter((trip) => trip.owner === owner && owner),
    drafts: drafts.filter((item) => item.owner === owner), createDraft, releaseDraft, attachExperience, pay, validExperience,
    requests: requests.filter((item) => item.owner === owner).map((item) => liveRequest(item, now)), sendRequest, resolveRequest,
    activities: activities.filter((item) => item.owner === owner), transactions: transactions.filter((item) => item.owner === owner),
    notices: notices.filter((item) => item.owner === owner), markNotices: () => setNotices((items) => items.map((item) => item.owner === owner ? { ...item, read: true } : item)),
    refundFor, cancelTrip, reportProblem, reportListing,
    complaints: Object.fromEntries(disputes.filter((item) => reservations.some((trip) => trip.id === item.bookingId && trip.owner === owner)).map((item) => [item.bookingId, item.text])),
    adminData: admin ? { listings, reports, moderated, experiences, moderatedExperiences, reservations, activities, disputes, messages } : null, moderateListing, moderateExperience, updateDispute,
    writeReview, reviews, messages: myMessages, openConversation, sendMessage,
    conversations: [...new Set([...(conversations[owner] ?? []), ...myMessages.map((item) => item.propertyId)])],
  }
}

const TravelerContext = createContext<ReturnType<typeof useTravelerState> | null>(null)

export function TravelerProvider({ children }: { children: ReactNode }) {
  return <TravelerContext.Provider value={useTravelerState()}>{children}</TravelerContext.Provider>
}

export function useTraveler() {
  const traveler = useContext(TravelerContext)
  if (!traveler) throw new Error('Traveler provider is missing')
  return traveler
}
