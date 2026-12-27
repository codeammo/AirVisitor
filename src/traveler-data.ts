export const districts = ['Galle', 'Matara', 'Hambantota'] as const
export const listingTypes = ['Entire Property', 'Private Room', 'Shared Room'] as const
export type ListingType = (typeof listingTypes)[number]
export type Photo = { src: string; alt: string }
export const photoCategories = ['Bedroom', 'Kitchen', 'Bathroom', 'Living room', 'Garden', 'Pool', 'Balcony', 'Other'] as const
export type PhotoCategory = (typeof photoCategories)[number]
export type PhotoSpace = { id: string; category: PhotoCategory; name: string; photos: Photo[] }
export type CalendarDay = { manual?: boolean; external?: boolean; usd?: number }
export type CalendarRules = Record<string, Record<string, CalendarDay>>
export type Room = { id: string; name: string; type: 'Private Room' | 'Shared Room'; guests: number; usd: number }
export type Property = {
  id: string; name: string; town: string; district: (typeof districts)[number]; x: number; y: number
  photos: Photo[]; photoSpaces?: PhotoSpace[]; host: string; rating: string; description: string; amenities: string[]
  whole?: { guests: number; usd: number }; rooms: Room[]
  reviews: { name: string; rating: string; text: string }[]
  bookingMode?: 'request'; refundDays?: number
  propertyType?: string; houseRules?: string; availableFrom?: string; lateRefund?: number; calendar?: CalendarRules
}
const coast = { src: '/dalawella-coast.png', alt: 'Palm trees above the rocky shoreline at Dalawella Beach' }
const bedroom = { src: '/stays/galle-bedroom.webp', alt: 'A canopy bed beside an open terrace with palms' }
const villa = { src: '/stays/dalawella-villa.webp', alt: 'A white villa with arched doors and a turquoise pool' }
const loft = { src: '/stays/mirissa-loft.webp', alt: 'A teak A-frame loft in a lush tropical garden' }
const sand = { src: '/stays/tangalle-villa.webp', alt: 'An infinity pool overlooking the ocean beside a cream villa' }

export const properties: Property[] = [
  {
    id: 'dalawella', name: 'Dalawella Coast House', town: 'Unawatuna', district: 'Galle', x: 155, y: 336,
    photos: [villa, bedroom, coast], host: 'Maya', rating: '4.96',
    photoSpaces: [
      { id: 'dalawella-bedroom', category: 'Bedroom', name: 'Bedroom', photos: [
        { src: '/stays/dalawella-bedroom-1.webp', alt: 'Bedroom with a upholstered headboard and bedside lamps' },
        { src: '/stays/dalawella-bedroom-2.webp', alt: 'Close-up of the bedroom headboard and bedside lamp' },
      ] },
      { id: 'dalawella-garden', category: 'Garden', name: 'Garden', photos: [
        { src: '/stays/dalawella-garden.webp', alt: 'A hammock in the leafy garden' },
      ] },
    ],
    description: 'A whitewashed hideaway just inland from Dalawella Beach. Spend the morning by the pool, walk down to the reef at low tide, and come back for a slow dinner on the veranda. Rent the entire house for your group or book individual rooms.',
    amenities: ['Pool', 'Wi-Fi', 'Kitchen', 'Air conditioning', 'Free parking', 'Beach access'],
    whole: { guests: 6, usd: 220 },
    rooms: [{ id: 'palm', name: 'Palm Suite', type: 'Private Room', guests: 2, usd: 92 }, { id: 'reef', name: 'Reef Room', type: 'Private Room', guests: 2, usd: 84 }, { id: 'garden', name: 'Garden Room', type: 'Private Room', guests: 2, usd: 74 }],
    reviews: [{ name: 'Amelia', rating: '5.0', text: 'Maya pointed us to a quiet stretch of beach. The veranda was our favorite place to end the day.' }, { name: 'Nuwan', rating: '4.9', text: 'We took two rooms for a weekend away. It was easy to get to the beach and lovely to come back to the pool.' }],
  },
  {
    id: 'mirissa', name: 'Mirissa Garden Loft', town: 'Mirissa', district: 'Matara', x: 332, y: 423,
    bookingMode: 'request', refundDays: 3,
    photos: [loft, bedroom], host: 'Nadeesha', rating: '4.88',
    description: 'A timber loft tucked into a garden a short walk from Mirissa’s cafés and surf breaks. There’s a private loft upstairs and a shared room downstairs, with a little terrace for coffee under the trees.',
    amenities: ['Wi-Fi', 'Garden terrace', 'Shared kitchenette', 'Fan', 'Outdoor shower'],
    rooms: [{ id: 'loft', name: 'Canopy Loft', type: 'Private Room', guests: 2, usd: 74 }, { id: 'bunk', name: 'Garden Bunk Room', type: 'Shared Room', guests: 2, usd: 39 }],
    reviews: [{ name: 'Hannah', rating: '4.9', text: 'Close to the beach but quiet in the mornings. Nadeesha gave us great tips for breakfast.' }, { name: 'Ravi', rating: '4.9', text: 'The garden made it feel like we were miles away from the main road.' }],
  },
  {
    id: 'tangalle', name: 'Tangalle Sand Villa', town: 'Tangalle', district: 'Hambantota', x: 598, y: 384,
    photos: [sand, coast, bedroom], host: 'Isuru', rating: '4.93',
    description: 'A low, light-filled villa looking out to the Indian Ocean. Watch the fishing boats from the pool or take the sandy path down to the shoreline. Book one of the suites or take the whole villa.',
    amenities: ['Infinity pool', 'Ocean view', 'Wi-Fi', 'Air conditioning', 'Free parking'],
    whole: { guests: 4, usd: 248 },
    rooms: [{ id: 'ocean', name: 'Ocean Suite', type: 'Private Room', guests: 2, usd: 118 }, { id: 'sand', name: 'Sand Suite', type: 'Private Room', guests: 2, usd: 107 }],
    reviews: [{ name: 'Leah', rating: '5.0', text: 'A wonderful place to slow down. The sea view is every bit as good as the photos.' }, { name: 'Dinesh', rating: '4.9', text: 'Isuru made check-in easy and gave us a great dinner recommendation in town.' }],
  },
]

export const experiences = [
  { id: 'galle-fort', title: 'A walk through Galle Fort', town: 'Galle Fort', district: 'Galle', kind: 'Culture', duration: '2 hours', usd: 28, max: 8, host: 'Anjali', description: 'Follow the ramparts, meet local makers, and find a quiet courtyard for tea. Meet at the lighthouse entrance.', photo: { src: '/experience-fort.webp', alt: 'Galle Fort Lighthouse beside the ocean' } },
  { id: 'weligama-surf', title: 'First waves in Weligama', town: 'Weligama', district: 'Matara', kind: 'Outdoors', duration: '90 minutes', usd: 36, max: 6, host: 'Kasun', description: 'Get comfortable in the water with a local surf coach. Meet by the boards at Weligama Bay; equipment is included.', photo: { src: '/experience-surf.webp', alt: 'Surfboards on the shore of Weligama Bay' } },
  { id: 'bundala-wetlands', title: 'Dawn at Bundala wetlands', town: 'Bundala', district: 'Hambantota', kind: 'Wildlife', duration: '3 hours', usd: 54, max: 6, host: 'Dilani', description: 'Watch the wetlands wake up with a local guide. Meet at the park entrance; binoculars are provided, and wildlife sightings aren’t guaranteed.', photo: { src: '/experience-wetlands.webp', alt: 'An elephant and birds in the Bundala wetlands' } },
]

export type Currency = 'USD' | 'EUR'
export type Trip = { id: string; propertyId: string; owner: string; start: string; end: string; selection: string[]; guests: number; total: number; currency?: Currency; cancelled?: boolean; refund?: number; policy?: { refundDays?: number; lateRefund?: number }; hold?: boolean }
export type StaySelection = Pick<Trip, 'propertyId' | 'start' | 'end' | 'selection' | 'guests'>
export const bookingConfig = { serviceFee: null as number | null, holdMinutes: 10 }
export const serviceFeeLabel = 'Service fee (TBC)'
export const priceTotal = (subtotal: number) => subtotal + (bookingConfig.serviceFee ?? 0)
type RefundPolicy = Pick<Property, 'refundDays' | 'lateRefund'>
export const cancelDays = (policy: RefundPolicy) => policy.refundDays ?? 2
export const refundRule = (policy: RefundPolicy) => `Full refund through ${cancelDays(policy)} ${cancelDays(policy) === 1 ? 'day' : 'days'} before check-in (calendar days). ${policy.lateRefund ? `${policy.lateRefund}% refund after that.` : 'No refund after that.'}`
export function propertyRating(property: Property, guestReviews: { propertyId: string; rating: string }[]) {
  const added = guestReviews.filter((review) => review.propertyId === property.id)
  if (!added.length) return property.rating
  const sum = added.reduce((total, review) => total + Number(review.rating), 0)
  return (((Number(property.rating) || 0) * property.reviews.length + sum) / (property.reviews.length + added.length)).toFixed(2)
}
const DAY = 86400000
export function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}
export function addDays(value: string, days: number) {
  return new Date(Date.parse(`${value}T00:00:00Z`) + days * DAY).toISOString().slice(0, 10)
}
export function nightsBetween(start: string, end: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return 0
  const nights = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY
  return Number.isFinite(nights) && nights > 0 ? nights : 0
}
export function dateLabel(date: string) {
  return new Intl.DateTimeFormat('en', { timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T00:00:00Z`))
}
export function mockTrips(today = dateKey()): Trip[] {
  return [
    { id: 'sample-whole', propertyId: 'dalawella', owner: '', start: addDays(today, 2), end: addDays(today, 4), selection: ['whole'], guests: 4, total: 0 },
    { id: 'sample-room', propertyId: 'dalawella', owner: '', start: addDays(today, 6), end: addDays(today, 9), selection: ['palm'], guests: 2, total: 0 },
    { id: 'sample-villa', propertyId: 'tangalle', owner: '', start: addDays(today, 5), end: addDays(today, 7), selection: ['ocean'], guests: 2, total: 0 },
  ]
}

export function isAvailable(property: Property, selection: string[], start: string, end: string, trips: Trip[]) {
  if (property.availableFrom && start < property.availableFrom) return false
  if (Object.entries(property.calendar ?? {}).some(([unit, days]) => linkedSelection(selection, [unit]) &&
    Object.entries(days).some(([day, value]) => day >= start && day < end && (value.manual || value.external)))) return false
  return !trips.some((trip) => !trip.cancelled && trip.propertyId === property.id && start < trip.end && end > trip.start && linkedSelection(selection, trip.selection))
}

export const linkedSelection = (a: string[], b: string[]) => a.includes('whole') || b.includes('whole') || a.some((unit) => b.includes(unit))

export function selectionInfo(property: Property, selection: string[]) {
  if (selection.includes('whole') && property.whole) return { ...property.whole, name: 'Entire property' }
  const rooms = property.rooms.filter((room) => selection.includes(room.id))
  return { guests: rooms.reduce((sum, room) => sum + room.guests, 0), usd: rooms.reduce((sum, room) => sum + room.usd, 0), name: rooms.map((room) => room.name).join(', ') }
}

export function staySubtotal(property: Property, selection: string[], start: string, end: string) {
  const nights = nightsBetween(start, end)
  const units: { id: string; usd: number }[] = selection.includes('whole') && property.whole ? [{ id: 'whole', usd: property.whole.usd }] : property.rooms.filter((room) => selection.includes(room.id))
  return units.reduce((total, unit) => total + nights * unit.usd + Object.entries(property.calendar?.[unit.id] ?? {}).reduce((delta, [day, rule]) =>
    day >= start && day < end && rule.usd !== undefined ? delta + rule.usd - unit.usd : delta, 0), 0)
}

export function offers(property: Property, type: string, guests: number, start: string, end: string, trips: Trip[]) {
  const rooms = property.rooms.filter((room) => !type || room.type === type)
  const combinations = rooms.reduce<string[][]>((sets, room) => [...sets, ...sets.map((set) => [...set, room.id])], [[]]).filter((set) => set.length)
  if (property.whole && (!type || type === 'Entire Property')) combinations.push(['whole'])
  const nights = nightsBetween(start, end)
  return combinations.map((selection) => {
    const info = selectionInfo(property, selection)
    return { selection, ...info, usd: nights ? staySubtotal(property, selection, start, end) / nights : info.usd }
  })
    .filter((option) => option.guests >= guests && (!nightsBetween(start, end) || isAvailable(property, option.selection, start, end, trips)))
    .sort((a, b) => a.usd - b.usd)
}

export function money(usd: number, currency: 'USD' | 'EUR', decimals = 0) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(usd * (currency === 'EUR' ? 0.92 : 1))
}
