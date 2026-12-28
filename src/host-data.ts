import { addDays, dateKey, nightsBetween, properties, type CalendarRules, type Property, type Trip } from './traveler-data'
import { allowedDistrict } from './listing-location'
export { allowedDistrict, mapAnchors, nearestDistrict } from './listing-location'
export { listingIssues, propertyTypes } from './listing-validation'
export const sharedPropertyId = 'dalawella'
export const newListingPath = '/workspace/listings/new'
export const editListingPath = (id: string) => `/workspace/listings/${id}/edit`
export const calendarPath = (id: string) => `/workspace/calendar?listing=${encodeURIComponent(id)}`
export const defaultHouseRules = 'Check-in after 2 p.m. and check-out by 11 a.m. No indoor smoking or parties. Quiet hours start at 10 p.m.'
export const samplePhotos = properties.flatMap((property) => property.photos).filter((photo, index, all) => all.findIndex((item) => item.src === photo.src) === index)

export type ListingInput = Omit<Property, 'id' | 'host' | 'rating' | 'reviews' | 'calendar' | 'district'> & { district: string }
export type HostListing = { id: string; owner: string; hostName?: string; status: 'Draft' | 'Published' | 'Hidden' | 'Removed'; input: ListingInput; working?: ListingInput; calendar: CalendarRules }
export type CalendarAction = 'block' | 'unblock' | 'price' | 'reset-price' | 'sync' | 'clear-sync'

export function emptyListing(): ListingInput {
  return { name: '', propertyType: 'Villa', town: '', district: '', x: 0, y: 0, photos: [], description: '', amenities: [], houseRules: '', whole: { guests: 2, usd: 100 }, rooms: [], refundDays: 2, lateRefund: 0 }
}

export function seedListings(managerEmail: string): HostListing[] {
  const today = dateKey()
  const drafts: HostListing[] = properties.map(({ id, host: _host, rating: _rating, reviews: _reviews, ...input }) => {
    const calendar: CalendarRules = {}
    if (id === 'tangalle') calendar.sand = { [addDays(today, 3)]: { external: true }, [addDays(today, 4)]: { manual: true } }
    if (id === sharedPropertyId) {
      calendar.reef = { [addDays(today, 1)]: { external: true } }
      calendar.garden = { [addDays(today, 5)]: { manual: true } }
    }
    return { id, owner: id === sharedPropertyId ? 'maya@airvisitor.example' : managerEmail, status: 'Published',
      input: { ...input, propertyType: id === 'mirissa' ? 'Guesthouse' : 'Villa', houseRules: defaultHouseRules }, calendar }
  })
  drafts.push({ id: 'host-draft', owner: managerEmail, status: 'Draft', input: { ...emptyListing(), name: 'Polhena Courtyard Retreat', propertyType: 'Guesthouse', town: 'Polhena', district: 'Matara', x: 397, y: 423, photos: [samplePhotos[3]] }, calendar: {} })
  drafts.push({ id: 'host-removed', owner: managerEmail, status: 'Removed', input: { ...emptyListing(), name: 'Old Harbour Annex', propertyType: 'Apartment', town: 'Tangalle', district: 'Hambantota', x: 598, y: 384, photos: [properties[2].photos[0]], description: 'A small apartment near the harbour.', houseRules: defaultHouseRules }, calendar: {} })
  return drafts
}

export function toProperty(listing: HostListing): Property | null {
  const { input, id, calendar } = listing
  if (!allowedDistrict(input.district) || !input.photos.length) return null
  const original = properties.find((property) => property.id === id)
  return { ...input, id, district: input.district, calendar, host: original?.host ?? listing.hostName ?? 'Air Visitor host', rating: original?.rating ?? 'New', reviews: original?.reviews ?? [] }
}


export const unitRows = (input: ListingInput) => [
  ...(input.whole ? [{ ...input.whole, id: 'whole', name: 'Full property', type: 'Entire property' }] : []),
  ...input.rooms,
]

export type CellStatus = 'Available' | 'Booked' | 'Manually blocked' | 'Externally synced' | 'Auto-blocked' | 'Checkout hold'
export function calendarStatus(listing: HostListing, unit: string, day: string, trips: Trip[]): CellStatus {
  const active = trips.filter((trip) => !trip.cancelled && trip.propertyId === listing.id && day >= trip.start && day < trip.end)
  if (active.some((trip) => !trip.hold && trip.selection.includes(unit))) return 'Booked'
  if (active.some((trip) => trip.hold && trip.selection.includes(unit))) return 'Checkout hold'
  const dates = listing.calendar[unit]?.[day]
  if (dates?.external) return 'Externally synced'
  if (dates?.manual) return 'Manually blocked'
  if (listing.input.availableFrom && day < listing.input.availableFrom) return 'Auto-blocked'
  if (active.some((trip) => unit === 'whole' || trip.selection.includes('whole'))) return 'Auto-blocked'
  if (Object.entries(listing.calendar).some(([id, days]) => id !== unit && (unit === 'whole' || id === 'whole') && (days[day]?.manual || days[day]?.external))) return 'Auto-blocked'
  return 'Available'
}

export function calendarExplanation(listing: HostListing, unit: string, day: string, trips: Trip[]) {
  const status = calendarStatus(listing, unit, day, trips)
  const active = trips.filter((trip) => !trip.cancelled && trip.propertyId === listing.id && day >= trip.start && day < trip.end)
  if (status === 'Auto-blocked') {
    if (active.some((trip) => trip.selection.includes('whole'))) return 'An entire-property booking or checkout hold blocks this room.'
    if (unit === 'whole' && active.length) return 'A room booking or checkout hold blocks the entire property.'
    if (listing.input.availableFrom && day < listing.input.availableFrom) return 'This property is not available until its opening date.'
    return unit === 'whole' ? 'A linked room is blocked or synced for this night.' : 'The entire property is blocked or synced for this night.'
  }
  if (status === 'Booked') return 'A confirmed reservation occupies this booking option.'
  if (status === 'Checkout hold') return 'A traveler is completing checkout for this booking option.'
  if (status === 'Externally synced') return 'This night was blocked by an external calendar.'
  if (status === 'Manually blocked') return 'This night was blocked in your Air Visitor calendar.'
  return 'This night is available for booking.'
}

export function updateCalendar(rules: CalendarRules, unit: string, start: string, end: string, action: CalendarAction, usd: number): CalendarRules {
  const days = nightsBetween(start, end)
  if (!days || days > 366 || (action === 'price' && (!Number.isFinite(usd) || usd <= 0 || usd > 100000))) return rules
  const edits = { ...rules[unit] }
  for (let index = 0; index < days; index++) {
    const day = addDays(start, index)
    const next = { ...edits[day] }
    if (action === 'block') next.manual = true
    if (action === 'unblock') delete next.manual
    if (action === 'sync') next.external = true
    if (action === 'clear-sync') delete next.external
    if (action === 'price') next.usd = usd
    if (action === 'reset-price') delete next.usd
    if (Object.keys(next).length) edits[day] = next
    else delete edits[day]
  }
  return { ...rules, [unit]: edits }
}
