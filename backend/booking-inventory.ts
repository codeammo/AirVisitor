import type { PoolConnection, RowDataPacket } from 'mysql2/promise'
import { databasePool } from './db.js'

export class BookingInventoryError extends Error {
  constructor(public readonly code: 'NOT_FOUND' | 'INVALID_STATE' | 'INVALID_INVENTORY' | 'UNAVAILABLE') {
    super(code)
    this.name = 'BookingInventoryError'
  }
}

type BookingRow = RowDataPacket & {
  id: number
  property_id: number
  listing_id: number
  status: string
  start_date: string
  end_date: string
}

// All booking, inventory mapping and availability writers must take the property
// lock first. This also serializes a whole-property listing against every room.
async function lockBooking(connection: PoolConnection, bookingId: number): Promise<BookingRow> {
  const [scope] = await connection.execute<RowDataPacket[]>('SELECT property_id FROM bookings WHERE id = ?', [bookingId])
  if (!scope[0]) throw new BookingInventoryError('NOT_FOUND')
  const [properties] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM properties WHERE id = ? FOR UPDATE', [scope[0].property_id],
  )
  if (!properties[0]) throw new BookingInventoryError('NOT_FOUND')
  const [rows] = await connection.execute<BookingRow[]>(
    'SELECT id, property_id, listing_id, status, start_date, end_date FROM bookings WHERE id = ? FOR UPDATE', [bookingId],
  )
  if (!rows[0] || Number(rows[0].property_id) !== Number(scope[0].property_id)) throw new BookingInventoryError('NOT_FOUND')
  return rows[0]
}

async function listingUnits(connection: PoolConnection, booking: BookingRow): Promise<number[]> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    `SELECT lu.unit_id, u.is_active, l.listing_kind, l.publication_status
     FROM listings l JOIN listing_units lu ON lu.listing_id = l.id AND lu.property_id = l.property_id
     JOIN units u ON u.id = lu.unit_id AND u.property_id = lu.property_id
     WHERE l.id = ? AND l.property_id = ? ORDER BY lu.unit_id FOR UPDATE`,
    [booking.listing_id, booking.property_id],
  )
  if (!rows.length || rows.some((row) => !row.is_active || row.publication_status !== 'PUBLISHED')) {
    throw new BookingInventoryError('INVALID_INVENTORY')
  }
  if (rows[0].listing_kind === 'ENTIRE_PROPERTY') {
    const [all] = await connection.execute<RowDataPacket[]>(
      'SELECT id FROM units WHERE property_id = ? AND is_active = 1 ORDER BY id FOR UPDATE', [booking.property_id],
    )
    if (all.length !== rows.length) throw new BookingInventoryError('INVALID_INVENTORY')
  }
  return rows.map((row) => Number(row.unit_id))
}

async function assertAvailable(connection: PoolConnection, booking: BookingRow, unitIds: number[]) {
  const placeholders = unitIds.map(() => '?').join(',')
  // Half-open stays allow a new check-in on the previous guest's check-out date.
  const [conflicts] = await connection.execute<RowDataPacket[]>(
    `SELECT b.id FROM bookings b JOIN booking_units bu ON bu.booking_id = b.id
     WHERE bu.unit_id IN (${placeholders}) AND b.id <> ? AND b.status IN ('CONFIRMED', 'COMPLETED')
       AND b.start_date < ? AND b.end_date > ? LIMIT 1`,
    [...unitIds, booking.id, booking.end_date, booking.start_date],
  )
  if (conflicts.length) throw new BookingInventoryError('UNAVAILABLE')

  // Incomplete historical mappings cannot be checked safely.
  const [incomplete] = await connection.execute<RowDataPacket[]>(
    `SELECT b.id FROM bookings b WHERE b.property_id = ? AND b.status IN ('CONFIRMED', 'COMPLETED')
       AND b.start_date < ? AND b.end_date > ? AND (
         NOT EXISTS (SELECT 1 FROM listing_units lu WHERE lu.listing_id = b.listing_id) OR EXISTS (
           SELECT 1 FROM listing_units lu WHERE lu.listing_id = b.listing_id AND NOT EXISTS (
             SELECT 1 FROM booking_units bu WHERE bu.booking_id = b.id AND bu.unit_id = lu.unit_id
           )
         )
       ) LIMIT 1`,
    [booking.property_id, booking.end_date, booking.start_date],
  )
  if (incomplete.length) throw new BookingInventoryError('INVALID_INVENTORY')

  const [blocks] = await connection.execute<RowDataPacket[]>(
    `SELECT ab.id FROM availability_blocks ab WHERE ab.status = 'ACTIVE' AND ab.start_date < ? AND ab.end_date > ?
       AND (ab.unit_id IN (${placeholders}) OR EXISTS (
         SELECT 1 FROM listing_units lu WHERE lu.listing_id = ab.listing_id AND lu.unit_id IN (${placeholders})
       )) LIMIT 1`,
    [booking.end_date, booking.start_date, ...unitIds, ...unitIds],
  )
  if (blocks.length) throw new BookingInventoryError('UNAVAILABLE')

  const [external] = await connection.execute<RowDataPacket[]>(
    `SELECT e.id FROM external_calendar_events e JOIN calendar_connections c ON c.id = e.calendar_connection_id
     WHERE c.sync_status = 'CONNECTED' AND e.external_state = 'BUSY' AND e.blocks_availability = 1
       AND e.start_date < ? AND e.end_date > ? AND (c.unit_id IN (${placeholders}) OR EXISTS (
         SELECT 1 FROM listing_units lu WHERE lu.listing_id = c.listing_id AND lu.unit_id IN (${placeholders})
       )) LIMIT 1`,
    [booking.end_date, booking.start_date, ...unitIds, ...unitIds],
  )
  if (external.length) throw new BookingInventoryError('UNAVAILABLE')

  // The current schema has no stay dates on checkout holds. Treat any active,
  // unexpired hold on these units as occupied until dated holds are introduced.
  const [holds] = await connection.execute<RowDataPacket[]>(
    `SELECT h.id FROM checkout_holds h WHERE h.status = 'ACTIVE' AND h.expires_at > UTC_TIMESTAMP(3)
       AND (EXISTS (SELECT 1 FROM checkout_hold_units hu WHERE hu.checkout_hold_id = h.id AND hu.unit_id IN (${placeholders}))
         OR (h.property_id = ? AND NOT EXISTS (SELECT 1 FROM checkout_hold_units hu WHERE hu.checkout_hold_id = h.id))) LIMIT 1`,
    [...unitIds, booking.property_id],
  )
  if (holds.length) throw new BookingInventoryError('UNAVAILABLE')
}

// Internal operation. The caller must establish payment or request approval
// before confirmation. No client-facing route can invoke this directly.
export async function confirmBooking(bookingId: number): Promise<void> {
  const connection = await databasePool().getConnection()
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
    await connection.beginTransaction()
    const booking = await lockBooking(connection, bookingId)
    if (booking.status === 'CONFIRMED') { await connection.commit(); return }
    if (booking.status !== 'AWAITING_PAYMENT') throw new BookingInventoryError('INVALID_STATE')
    const units = await listingUnits(connection, booking)
    await assertAvailable(connection, booking, units)
    const [existing] = await connection.execute<RowDataPacket[]>('SELECT unit_id FROM booking_units WHERE booking_id = ?', [bookingId])
    if (existing.length && (existing.length !== units.length || existing.some((row) => !units.includes(Number(row.unit_id))))) {
      throw new BookingInventoryError('INVALID_INVENTORY')
    }
    if (!existing.length) {
      for (const unitId of units) await connection.execute(
        'INSERT INTO booking_units (booking_id, property_id, listing_id, unit_id) VALUES (?, ?, ?, ?)',
        [bookingId, booking.property_id, booking.listing_id, unitId],
      )
    }
    await connection.execute("UPDATE bookings SET status = 'CONFIRMED', confirmed_at = UTC_TIMESTAMP(3) WHERE id = ?", [bookingId])
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally { connection.release() }
}

// The caller handles cancellation policy and any refund before releasing inventory.
export async function cancelBooking(bookingId: number): Promise<void> {
  const connection = await databasePool().getConnection()
  try {
    await connection.beginTransaction()
    const booking = await lockBooking(connection, bookingId)
    if (booking.status === 'CANCELLED') { await connection.commit(); return }
    if (!['AWAITING_PAYMENT', 'CONFIRMED'].includes(booking.status)) throw new BookingInventoryError('INVALID_STATE')
    await connection.execute("UPDATE bookings SET status = 'CANCELLED', cancelled_at = UTC_TIMESTAMP(3) WHERE id = ?", [bookingId])
    await connection.commit()
  } catch (error) {
    await connection.rollback()
    throw error
  } finally { connection.release() }
}
