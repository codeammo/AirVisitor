import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { BookingInventoryError, cancelBooking, confirmBooking } from './booking-inventory.js'
import { closeDatabasePool, databasePool } from './db.js'

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message)
}

async function expectUnavailable(bookingId: number) {
  try { await confirmBooking(bookingId) } catch (error) {
    if (error instanceof BookingInventoryError && error.code === 'UNAVAILABLE') return
    throw error
  }
  throw new Error('Expected an inventory conflict')
}

async function verify() {
  const host = process.env.DB_HOST?.trim().toLowerCase()
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '::1'].includes(host ?? '') || process.env.DB_NAME?.trim().toLowerCase() !== 'airvisitor') {
    throw new Error('Inventory verification is restricted to the local airvisitor database.')
  }
  const pool = databasePool()
  const [users] = await pool.execute<RowDataPacket[]>(
    "SELECT email_normalized, id FROM users WHERE email_normalized IN ('host.seed@airvisitor.test', 'traveler.seed@airvisitor.test')",
  )
  const hostId = Number(users.find((user) => user.email_normalized === 'host.seed@airvisitor.test')?.id)
  const travelerId = Number(users.find((user) => user.email_normalized === 'traveler.seed@airvisitor.test')?.id)
  assert(hostId && travelerId, 'Run npm run seed:dev first.')

  let propertyId = 0
  try {
    const [property] = await pool.execute<ResultSetHeader>(
      "INSERT INTO properties (owner_user_id, name, property_type, address_line_1, town, district_code) VALUES (?, ?, 'GUESTHOUSE', 'Synthetic fixture', 'Unawatuna', 'GALLE')",
      [hostId, `Inventory verification ${randomUUID()}`],
    )
    propertyId = Number(property.insertId)
    const unitIds: number[] = []
    for (const name of ['Room A', 'Room B']) {
      const [unit] = await pool.execute<ResultSetHeader>(
        "INSERT INTO units (property_id, name, unit_kind, guest_capacity) VALUES (?, ?, 'PRIVATE_ROOM', 2)", [propertyId, name],
      )
      unitIds.push(Number(unit.insertId))
    }
    const listingIds: number[] = []
    for (const [index, kind] of ['ENTIRE_PROPERTY', 'PRIVATE_ROOM', 'PRIVATE_ROOM'].entries()) {
      const [listing] = await pool.execute<ResultSetHeader>(
        `INSERT INTO listings (property_id, listing_kind, title, description, guest_capacity, base_rate, currency, publication_status)
         VALUES (?, ?, ?, 'Synthetic inventory verification', ?, 0, 'USD', 'PUBLISHED')`,
        [propertyId, kind, `Verification ${index}`, index === 0 ? 4 : 2],
      )
      const listingId = Number(listing.insertId)
      listingIds.push(listingId)
      for (const unitId of index === 0 ? unitIds : [unitIds[index - 1]]) {
        await pool.execute('INSERT INTO listing_units (property_id, listing_id, unit_id) VALUES (?, ?, ?)', [propertyId, listingId, unitId])
      }
    }
    async function pending(listing: number, start: string, end: string) {
      const [booking] = await pool.execute<ResultSetHeader>(
        `INSERT INTO bookings (traveler_user_id, property_id, listing_id, booking_source, status, start_date, end_date, guest_count, currency, subtotal, total)
         VALUES (?, ?, ?, 'INSTANT_BOOK', 'AWAITING_PAYMENT', ?, ?, 1, 'USD', 0, 0)`,
        [travelerId, propertyId, listing, start, end],
      )
      return Number(booking.insertId)
    }
    const whole = await pending(listingIds[0], '2035-01-10', '2035-01-13')
    const roomA = await pending(listingIds[1], '2035-01-11', '2035-01-12')
    const roomB = await pending(listingIds[2], '2035-01-11', '2035-01-12')
    await confirmBooking(whole)
    await expectUnavailable(roomA)
    await cancelBooking(whole)
    await confirmBooking(roomA)
    await confirmBooking(roomB)
    const anotherWhole = await pending(listingIds[0], '2035-01-10', '2035-01-13')
    await expectUnavailable(anotherWhole)
    const adjacent = await pending(listingIds[1], '2035-01-12', '2035-01-14')
    await confirmBooking(adjacent)

    const competingWhole = await pending(listingIds[0], '2035-02-10', '2035-02-13')
    const competingRoom = await pending(listingIds[1], '2035-02-11', '2035-02-12')
    const results = await Promise.allSettled([confirmBooking(competingWhole), confirmBooking(competingRoom)])
    assert(results.filter((result) => result.status === 'fulfilled').length === 1, 'Exactly one competing booking must confirm')
    const rejected = results.find((result) => result.status === 'rejected')
    assert(rejected?.status === 'rejected' && rejected.reason instanceof BookingInventoryError && rejected.reason.code === 'UNAVAILABLE', 'The other booking must report unavailable')

    const [counts] = await pool.execute<RowDataPacket[]>(
      "SELECT COUNT(*) AS count FROM bookings WHERE property_id = ? AND start_date >= '2035-02-10' AND status = 'CONFIRMED'", [propertyId],
    )
    assert(Number(counts[0]?.count) === 1, 'Database must contain exactly one confirmed competing booking')
    console.log('Booking inventory checks passed: linked rooms, whole property, cancellation, date boundaries and concurrent confirmation.')
  } finally {
    if (propertyId) {
      const connection = await pool.getConnection()
      try {
        await connection.beginTransaction()
        await connection.execute('DELETE FROM booking_units WHERE property_id = ?', [propertyId])
        await connection.execute('DELETE FROM bookings WHERE property_id = ?', [propertyId])
        await connection.execute('DELETE FROM listing_units WHERE property_id = ?', [propertyId])
        await connection.execute('DELETE FROM listings WHERE property_id = ?', [propertyId])
        await connection.execute('DELETE FROM units WHERE property_id = ?', [propertyId])
        await connection.execute('DELETE FROM properties WHERE id = ?', [propertyId])
        await connection.commit()
      } catch (error) { await connection.rollback(); throw error } finally { connection.release() }
    }
  }
}

try { await verify() } catch (error) {
  console.error(error instanceof Error ? error.message : 'Booking inventory verification failed.')
  process.exitCode = 1
} finally { await closeDatabasePool() }
