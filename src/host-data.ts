import { addDays, dateKey, districts, nightsBetween, properties, type CalendarRules, type Property, type Trip } from './traveler-data'
export const sharedPropertyId = 'dalawella'
export const newListingPath = '/workspace/listings/new'
export const editListingPath = (id: string) => `/workspace/listings/${id}/edit`
export const calendarPath = (id: string) => `/workspace/calendar?listing=${encodeURIComponent(id)}`
export const defaultHouseRules = 'Check-in after 2 p.m. and check-out by 11 a.m. No indoor smoking or parties. Quiet hours start at 10 p.m.'
export const propertyTypes = ['Villa', 'Cottage', 'Apartment', 'Guesthouse', 'House', 'Lodge', 'Other']
export const samplePhotos = properties.flatMap((property) => property.photos).filter((photo, index, all) => all.findIndex((item) => item.src === photo.src) === index)
export const mapAnchors = [
  { id: 'galle-fort', district: 'Galle', x: 142, y: 321, label: 'Galle Fort' },
  { id: 'unawatuna', district: 'Galle', x: 174, y: 354, label: 'Unawatuna' },
  { id: 'hikkaduwa', district: 'Galle', x: 115, y: 280, label: 'Hikkaduwa' },
  { id: 'weligama', district: 'Matara', x: 275, y: 418, label: 'Weligama' },
  { id: 'mirissa', district: 'Matara', x: 332, y: 423, label: 'Mirissa' },
  { id: 'matara', district: 'Matara', x: 410, y: 430, label: 'Matara' },
  { id: 'tangalle', district: 'Hambantota', x: 598, y: 384, label: 'Tangalle' },
  { id: 'hambantota', district: 'Hambantota', x: 755, y: 324, label: 'Hambantota' },
  { id: 'bundala', district: 'Hambantota', x: 820, y: 278, label: 'Bundala' },
]

export type ListingInput = Omit<Property, 'id' | 'host' | 'rating' | 'reviews' | 'calendar' | 'district'> & { district: string }
export type HostListing = { id: string; owner: string; hostName?: string; status: 'Draft' | 'Published' | 'Hidden' | 'Removed'; input: ListingInput; working?: ListingInput; calendar: CalendarRules }
export type CalendarAction = 'block' | 'unblock' | 'price' | 'reset-price' | 'sync' | 'clear-sync'
export const allowedDistrict = (district: string): district is Property['district'] => districts.some((entry) => entry === district)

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

export function listingIssues(input: ListingInput) {
  const issues: { step: number; text: string }[] = []
  const add = (step: number, text: string) => issues.push({ step, text })
  const rate = (value: number) => Number.isFinite(value) && value > 0 && value <= 100000
  const capacity = (value: number) => Number.isInteger(value) && value >= 1 && value <= 30
  if (!input.name.trim()) add(0, 'Enter a listing name.')
  if (!allowedDistrict(input.district)) add(0, 'Only Galle, Matara, and Hambantota are supported. Listings outside the Southern Province cannot be published.')
  else if (!input.town.trim() || !input.x || !input.y) add(0, 'Enter the town and choose an approximate map pin within the selected district.')
  if (!input.photos.length) add(1, 'Add at least one photo.')
  if (!input.description.trim()) add(1, 'Write a short description.')
  if (!input.houseRules?.trim()) add(2, 'Enter your house rules.')
  if (!input.whole && !input.rooms.length) add(3, 'Offer the full property or at least one room.')
  if (input.whole && (!capacity(input.whole.guests) || !rate(input.whole.usd))) add(3, 'Enter a valid capacity and nightly rate for the full property.')
  if (input.rooms.some((room) => !room.name.trim() || !capacity(room.guests) || !rate(room.usd))) add(3, 'Each room needs a name, a valid guest limit, and a nightly rate.')
  return issues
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
