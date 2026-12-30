import { Router, type Request, type Response } from 'express'
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import { sessionAccount } from './auth.js'
import { databasePool } from './db.js'

const router = Router()
const types = ['VILLA', 'COTTAGE', 'APARTMENT', 'GUESTHOUSE', 'HOUSE', 'LODGE', 'OTHER'] as const
const districts = ['GALLE', 'MATARA', 'HAMBANTOTA'] as const
const columns = 'id, name, property_type, address_line_1, address_line_2, town, district_code, postal_code, latitude, longitude'

type PropertyRow = RowDataPacket & {
  id: number; name: string; property_type: string; address_line_1: string; address_line_2: string | null
  town: string; district_code: string; postal_code: string | null; latitude: string | null; longitude: string | null
}

function propertyView(row: PropertyRow) {
  return { id: Number(row.id), name: row.name, propertyType: row.property_type, address: row.address_line_1,
    addressExtra: row.address_line_2 ?? '', town: row.town, district: row.district_code, postalCode: row.postal_code ?? '',
    latitude: row.latitude == null ? null : Number(row.latitude), longitude: row.longitude == null ? null : Number(row.longitude) }
}

function propertyInput(body: unknown) {
  const data = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : {}
  const text = (key: string) => typeof data[key] === 'string' ? data[key].trim() : ''
  const coordinate = (key: string) => data[key] === null || data[key] === undefined || data[key] === '' ? null : Number(data[key])
  const input = { name: text('name'), propertyType: text('propertyType').toUpperCase(), address: text('address'),
    addressExtra: text('addressExtra'), town: text('town'), district: text('district').toUpperCase(), postalCode: text('postalCode'),
    latitude: coordinate('latitude'), longitude: coordinate('longitude') }
  if (!input.name || input.name.length > 160 || !types.some((type) => type === input.propertyType) || !input.address || input.address.length > 190 ||
    input.addressExtra.length > 190 || !input.town || input.town.length > 100 || !districts.some((district) => district === input.district) ||
    input.postalCode.length > 24 || (input.latitude === null) !== (input.longitude === null) ||
    (input.latitude !== null && (!Number.isFinite(input.latitude) || Math.abs(input.latitude) > 90)) ||
    (input.longitude !== null && (!Number.isFinite(input.longitude) || Math.abs(input.longitude) > 180))) return null
  return input
}

async function ownerId(request: Request, response: Response): Promise<number | null> {
  const account = await sessionAccount(request)
  if (!account) { response.status(401).json({ error: 'unauthenticated' }); return null }
  if (account.mode !== 'Host' || account.verification !== 'Verified') {
    response.status(403).json({ error: 'host_mode_required' }); return null
  }
  return account.id
}

function propertyId(request: Request) {
  const id = Number(request.params.id)
  return Number.isSafeInteger(id) && id > 0 ? id : null
}

router.get('/', async (request, response) => {
  const owner = await ownerId(request, response)
  if (owner === null) return
  const [rows] = await databasePool().execute<PropertyRow[]>(`SELECT ${columns} FROM properties WHERE owner_user_id = ? ORDER BY name, id`, [owner])
  response.json({ properties: rows.map(propertyView) })
})

router.get('/:id', async (request, response) => {
  const owner = await ownerId(request, response)
  if (owner === null) return
  const id = propertyId(request)
  const [rows] = await databasePool().execute<PropertyRow[]>(`SELECT ${columns} FROM properties WHERE id = ? AND owner_user_id = ?`, [id, owner])
  if (!rows[0]) { response.status(404).json({ error: 'not_found' }); return }
  response.json({ property: propertyView(rows[0]) })
})

router.post('/', async (request, response) => {
  const owner = await ownerId(request, response)
  if (owner === null) return
  const input = propertyInput(request.body)
  if (!input) { response.status(400).json({ error: 'invalid_property' }); return }
  const [result] = await databasePool().execute<ResultSetHeader>(
    `INSERT INTO properties (owner_user_id, name, property_type, address_line_1, address_line_2, town, district_code, postal_code, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [owner, input.name, input.propertyType, input.address, input.addressExtra || null, input.town, input.district, input.postalCode || null, input.latitude, input.longitude],
  )
  response.status(201).json({ property: { ...input, id: Number(result.insertId) } })
})

router.put('/:id', async (request, response) => {
  const owner = await ownerId(request, response)
  if (owner === null) return
  const id = propertyId(request)
  const input = propertyInput(request.body)
  if (id === null) { response.status(404).json({ error: 'not_found' }); return }
  if (!input) { response.status(400).json({ error: 'invalid_property' }); return }
  const [result] = await databasePool().execute<ResultSetHeader>(
    `UPDATE properties SET name = ?, property_type = ?, address_line_1 = ?, address_line_2 = ?, town = ?, district_code = ?, postal_code = ?, latitude = ?, longitude = ?
     WHERE id = ? AND owner_user_id = ?`,
    [input.name, input.propertyType, input.address, input.addressExtra || null, input.town, input.district, input.postalCode || null, input.latitude, input.longitude, id, owner],
  )
  if (!result.affectedRows) { response.status(404).json({ error: 'not_found' }); return }
  response.json({ property: { ...input, id } })
})

export default router
