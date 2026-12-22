import { unitRows, type HostListing } from './host-data'
import { addDays, dateKey, isAvailable, type Property, type Trip } from './traveler-data'

export const permissions = ['Full Control', 'Messaging', 'Block Calendar', 'Handle Bookings'] as const
export type Permission = (typeof permissions)[number]
export type Invitation = {
  id: string; propertyId: string; recipient: string; sender: string; permissions: Permission[]
  status: 'Pending' | 'Accepted' | 'Declined' | 'Revoked'
}

export const managementTools = [
  { id: 'listings', name: 'My listings', permission: 'Full Control' },
  { id: 'calendar', name: 'Calendar', permission: 'Block Calendar' },
  { id: 'reservations', name: 'Bookings & requests', permission: 'Handle Bookings' },
  { id: 'host-inbox', name: 'Messages', permission: 'Messaging' },
  { id: 'payouts', name: 'Payouts', permission: 'Full Control' },
  { id: 'co-hosts', name: 'Co-hosts', permission: 'Full Control' },
  { id: 'host-experiences', name: 'Experiences', permission: 'Full Control' },
] as const satisfies readonly { id: string; name: string; permission: Permission }[]

export function hasPermission(invites: Invitation[], propertyId: string, recipient: string, permission: Permission) {
  return invites.some((invite) => invite.propertyId === propertyId && invite.recipient === recipient && invite.status === 'Accepted' &&
    (invite.permissions.includes('Full Control') || invite.permissions.includes(permission)))
}

export type SyncSource = { url?: string; connected?: boolean; last?: number; error?: string; days?: string[] }
export type UnitSync = { ical?: SyncSource; google?: SyncSource }
export const sampleFeed = 'https://calendar.example/air-visitor-demo.ics'

export function withSyncBlocks(listing: HostListing, sources?: Record<string, UnitSync>): HostListing {
  if (!sources) return listing
  const calendar = { ...listing.calendar }
  const units = new Set(unitRows(listing.input).map((unit) => unit.id))
  for (const [unit, source] of Object.entries(sources)) {
    if (!units.has(unit)) continue
    const days = [...(source.ical?.days ?? []), ...(source.google?.days ?? [])]
    if (!days.length) continue
    calendar[unit] = { ...calendar[unit] }
    for (const day of days) calendar[unit][day] = { ...calendar[unit][day], external: true }
  }
  return { ...listing, calendar }
}

export function exportCalendar(property: Property, unit: string, trips: Trip[], today = dateKey()) {
  const confirmed = trips.filter((trip) => !trip.hold && !trip.cancelled && trip.propertyId === property.id)
  const compact = (day: string) => day.replaceAll('-', '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Air Visitor//Demo calendar//EN', 'CALSCALE:GREGORIAN']
  for (let offset = 0; offset < 365; offset++) {
    const day = addDays(today, offset)
    const end = addDays(day, 1)
    if (!isAvailable(property, [unit], day, end, confirmed)) lines.push(
      'BEGIN:VEVENT', `UID:${property.id}-${unit}-${day}@airvisitor.example`, `DTSTAMP:${compact(today)}T000000Z`,
      `DTSTART;VALUE=DATE:${compact(day)}`, `DTEND;VALUE=DATE:${compact(end)}`, 'SUMMARY:Unavailable', 'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR', ''].join('\r\n')
}
