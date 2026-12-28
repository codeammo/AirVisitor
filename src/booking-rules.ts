import type { Property, StaySelection, Trip } from './traveler-data'
import { nightsBetween, validDateKey } from './date-rules.ts'

export const linkedSelection = (a: string[], b: string[]) => Boolean(a.length && b.length) &&
  (a.includes('whole') || b.includes('whole') || a.some((unit) => b.includes(unit)))

export function validSelection(property: Property, selection: string[]) {
  if (!selection.length || new Set(selection).size !== selection.length) return false
  if (selection.includes('whole')) return selection.length === 1 && Boolean(property.whole)
  return selection.every((unit) => property.rooms.some((room) => room.id === unit))
}

export function selectionInfo(property: Property, selection: string[]) {
  if (!validSelection(property, selection)) return { guests: 0, usd: 0, name: '' }
  if (selection.includes('whole') && property.whole) return { ...property.whole, name: 'Entire property' }
  const rooms = property.rooms.filter((room) => selection.includes(room.id))
  return { guests: rooms.reduce((sum, room) => sum + room.guests, 0), usd: rooms.reduce((sum, room) => sum + room.usd, 0), name: rooms.map((room) => room.name).join(', ') }
}

export function isAvailable(property: Property, selection: string[], start: string, end: string, trips: Trip[]) {
  if (!validSelection(property, selection) || !nightsBetween(start, end)) return false
  if (property.availableFrom && start < property.availableFrom) return false
  if (Object.entries(property.calendar ?? {}).some(([unit, days]) => linkedSelection(selection, [unit]) &&
    Object.entries(days).some(([day, value]) => day >= start && day < end && (value.manual || value.external)))) return false
  return !trips.some((trip) => !trip.cancelled && trip.propertyId === property.id && start < trip.end && end > trip.start && linkedSelection(selection, trip.selection))
}

export function bookingIssue(property: Property | undefined, stay: StaySelection, today: string, trips: Trip[]) {
  if (!property || property.id !== stay.propertyId) return 'This property is no longer available.'
  if (!validDateKey(stay.start) || !validDateKey(stay.end) || stay.start < today || !nightsBetween(stay.start, stay.end)) return 'Choose a valid check-in and a later check-out date.'
  if (!validSelection(property, stay.selection)) return 'Choose the entire property or valid individual rooms.'
  if (!Number.isInteger(stay.guests) || stay.guests < 1) return 'Enter a whole number of guests above zero.'
  const capacity = selectionInfo(property, stay.selection).guests
  if (stay.guests > capacity) return `This selection accommodates up to ${capacity} guests.`
  if (!isAvailable(property, stay.selection, stay.start, stay.end, trips)) return 'The selected dates or units are unavailable. Choose another selection.'
  return ''
}
