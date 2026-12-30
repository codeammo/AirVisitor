import 'dotenv/config'
import type { PoolConnection, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { closeDatabasePool, databasePool } from './db.js'
import { hashPassword } from './password.js'

const seedPassword = 'AirVisitorLocal2026!'
const hostEmail = 'host.seed@airvisitor.test'
const travelerEmail = 'traveler.seed@airvisitor.test'

type SeedUser = { name: string; email: string; phone: string }
type SeedListing = { kind: 'ENTIRE_PROPERTY' | 'PRIVATE_ROOM'; title: string; description: string; capacity: number; rate: number }

function assertLocalDevelopmentDatabase() {
  const host = process.env.DB_HOST?.trim().toLowerCase()
  const database = process.env.DB_NAME?.trim().toLowerCase()
  if (process.env.NODE_ENV === 'production' || !['localhost', '127.0.0.1', '::1'].includes(host ?? '') || database !== 'airvisitor') {
    throw new Error('Development seeding is restricted to the local airvisitor database.')
  }
}

async function upsertUser(connection: PoolConnection, user: SeedUser, passwordHash: string): Promise<number> {
  await connection.execute(
    `INSERT INTO users (name, email_normalized, phone_normalized, password_hash)
     VALUES (?, ?, ?, ?) AS seed_user
     ON DUPLICATE KEY UPDATE name = seed_user.name,
       phone_normalized = seed_user.phone_normalized,
       password_hash = seed_user.password_hash,
       account_status = 'ACTIVE'`,
    [user.name, user.email, user.phone, passwordHash],
  )
  const [rows] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM users WHERE email_normalized = ? LIMIT 1',
    [user.email],
  )
  const id = Number(rows[0]?.id)
  if (!Number.isSafeInteger(id) || id < 1) throw new Error(`Could not find seeded user ${user.email}`)
  return id
}

async function findRoleId(connection: PoolConnection, code: string): Promise<number> {
  const [rows] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM roles WHERE code = ? LIMIT 1',
    [code],
  )
  const id = Number(rows[0]?.id)
  if (!Number.isInteger(id) || id < 1) throw new Error(`Required role ${code} is missing; apply migration 001 first.`)
  return id
}

async function grantRole(connection: PoolConnection, userId: number, roleId: number) {
  await connection.execute(
    'INSERT IGNORE INTO user_roles (user_id, role_id) VALUES (?, ?)',
    [userId, roleId],
  )
}

async function ensureProperty(connection: PoolConnection, hostId: number): Promise<number> {
  const [existing] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM properties WHERE owner_user_id = ? AND name = ? LIMIT 1',
    [hostId, 'Dalawella Coast House'],
  )
  const propertyId = Number(existing[0]?.id)
  if (propertyId) {
    await connection.execute(
      `UPDATE properties SET property_type = ?, address_line_1 = ?, town = ?, district_code = ?,
        latitude = ?, longitude = ? WHERE id = ? AND owner_user_id = ?`,
      ['GUESTHOUSE', 'Dalawella Road', 'Unawatuna', 'GALLE', 6.0052, 80.2497, propertyId, hostId],
    )
    return propertyId
  }
  const [result] = await connection.execute<ResultSetHeader>(
    `INSERT INTO properties (owner_user_id, name, property_type, address_line_1, town, district_code, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [hostId, 'Dalawella Coast House', 'GUESTHOUSE', 'Dalawella Road', 'Unawatuna', 'GALLE', 6.0052, 80.2497],
  )
  return Number(result.insertId)
}

async function ensureUnit(connection: PoolConnection, propertyId: number, name: string, capacity: number): Promise<number> {
  const [existing] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM units WHERE property_id = ? AND name = ? LIMIT 1',
    [propertyId, name],
  )
  const unitId = Number(existing[0]?.id)
  if (unitId) {
    await connection.execute(
      'UPDATE units SET unit_kind = ?, guest_capacity = ?, is_active = 1 WHERE id = ? AND property_id = ?',
      ['PRIVATE_ROOM', capacity, unitId, propertyId],
    )
    return unitId
  }
  const [result] = await connection.execute<ResultSetHeader>(
    'INSERT INTO units (property_id, name, unit_kind, guest_capacity) VALUES (?, ?, ?, ?)',
    [propertyId, name, 'PRIVATE_ROOM', capacity],
  )
  return Number(result.insertId)
}

async function ensureListing(connection: PoolConnection, propertyId: number, listing: SeedListing): Promise<number> {
  const [existing] = await connection.execute<RowDataPacket[]>(
    'SELECT id FROM listings WHERE property_id = ? AND listing_kind = ? AND title = ? LIMIT 1',
    [propertyId, listing.kind, listing.title],
  )
  const values = [listing.description, listing.capacity, listing.rate, 'USD']
  const listingId = Number(existing[0]?.id)
  if (listingId) {
    await connection.execute(
      `UPDATE listings SET description = ?, guest_capacity = ?, base_rate = ?, currency = ?,
        publication_status = 'PUBLISHED', published_at = COALESCE(published_at, UTC_TIMESTAMP(3))
       WHERE id = ? AND property_id = ?`,
      [...values, listingId, propertyId],
    )
    return listingId
  }
  const [result] = await connection.execute<ResultSetHeader>(
    `INSERT INTO listings (property_id, listing_kind, title, description, guest_capacity, base_rate, currency, publication_status, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'PUBLISHED', UTC_TIMESTAMP(3))`,
    [propertyId, listing.kind, listing.title, ...values],
  )
  return Number(result.insertId)
}

async function linkUnits(connection: PoolConnection, propertyId: number, listingId: number, unitIds: number[]) {
  for (const unitId of unitIds) {
    await connection.execute(
      'INSERT IGNORE INTO listing_units (property_id, listing_id, unit_id) VALUES (?, ?, ?)',
      [propertyId, listingId, unitId],
    )
  }
}

async function seed() {
  assertLocalDevelopmentDatabase()
  const hostHash = await hashPassword(seedPassword)
  const travelerHash = await hashPassword(seedPassword)
  const connection = await databasePool().getConnection()
  try {
    await connection.beginTransaction()
    const hostId = await upsertUser(connection, { name: 'Sample Host', email: hostEmail, phone: '0770000901' }, hostHash)
    const travelerId = await upsertUser(connection, { name: 'Sample Traveler', email: travelerEmail, phone: '0770000902' }, travelerHash)
    const hostRoleId = await findRoleId(connection, 'HOST')
    const travelerRoleId = await findRoleId(connection, 'TRAVELER')
    await grantRole(connection, hostId, hostRoleId)
    await grantRole(connection, hostId, travelerRoleId)
    await grantRole(connection, travelerId, travelerRoleId)
    await grantRole(connection, travelerId, hostRoleId)

    const propertyId = await ensureProperty(connection, hostId)
    const roomDefinitions = [
      { name: 'Palm Suite', rate: 92 },
      { name: 'Reef Room', rate: 84 },
      { name: 'Garden Room', rate: 74 },
    ]
    const roomIds = new Map<string, number>()
    for (const room of roomDefinitions) roomIds.set(room.name, await ensureUnit(connection, propertyId, room.name, 2))

    const entirePropertyId = await ensureListing(connection, propertyId, {
      kind: 'ENTIRE_PROPERTY',
      title: 'Dalawella Coast House',
      description: 'A relaxed coastal home near Dalawella Beach, with garden spaces and room for the whole group.',
      capacity: 6,
      rate: 220,
    })
    await linkUnits(connection, propertyId, entirePropertyId, roomDefinitions.map(({ name }) => roomIds.get(name)!))

    for (const room of roomDefinitions) {
      const listingId = await ensureListing(connection, propertyId, {
        kind: 'PRIVATE_ROOM',
        title: room.name,
        description: `${room.name} at Dalawella Coast House, with access to the shared garden and common areas.`,
        capacity: 2,
        rate: room.rate,
      })
      await linkUnits(connection, propertyId, listingId, [roomIds.get(room.name)!])
    }

    await connection.execute(
      `INSERT INTO verification_submissions
        (user_id, document_kind, provider_code, provider_case_reference, status, decision_reason, decided_at)
       VALUES (?, 'NIC', 'DEV_SEED', 'development-host-verified-v1', 'APPROVED', 'Synthetic development fixture only.', UTC_TIMESTAMP(3))
       AS seed_verification
       ON DUPLICATE KEY UPDATE user_id = seed_verification.user_id,
         status = seed_verification.status,
         decision_reason = seed_verification.decision_reason,
         decided_at = seed_verification.decided_at`,
      [hostId],
    )

    await connection.commit()
    console.log('Local development data is ready.')
    console.log(`Host: ${hostEmail} / ${seedPassword}`)
    console.log(`Traveler: ${travelerEmail} / ${seedPassword}`)
    console.log('Property: Dalawella Coast House with Palm Suite, Reef Room, and Garden Room.')
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}

try {
  await seed()
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Development seeding failed.')
  process.exitCode = 1
} finally {
  await closeDatabasePool()
}
