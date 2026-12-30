import { createHash, randomBytes } from 'node:crypto'
import { Router, type Request, type Response } from 'express'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'
import { databasePool } from './db.js'
import { hashPassword, verifyPassword } from './password.js'

const router = Router()
const cookieName = 'av_session'
const sessionMinutes = 30
type UserRow = RowDataPacket & {
  id: number
  name: string
  email_normalized: string
  phone_normalized: string
  password_hash: string
  account_status: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED'
  active_role: 'TRAVELER' | 'HOST' | null
}

type SessionUser = {
  id: number
  name: string
  email: string
  phone: string
  verification: 'Not started' | 'Checking' | 'Under manual review' | 'Verified' | 'Rejected'
  status: 'Active' | 'Suspended' | 'Deactivated'
  mode: 'Traveler' | 'Host'
}

function objectBody(request: Request): Record<string, unknown> {
  return request.body && typeof request.body === 'object' && !Array.isArray(request.body)
    ? request.body as Record<string, unknown>
    : {}
}

function stringValue(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

function normalizePhone(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('0094')) digits = `0${digits.slice(4)}`
  else if (digits.startsWith('94') && digits.length === 11) digits = `0${digits.slice(2)}`
  return digits
}

function verificationState(status: string | null): SessionUser['verification'] {
  if (!status) return 'Not started'
  const normalized = status.toUpperCase()
  if (normalized === 'APPROVED' || normalized === 'VERIFIED') return 'Verified'
  if (normalized === 'REJECTED') return 'Rejected'
  if (normalized === 'UNDER_MANUAL_REVIEW' || normalized === 'MANUAL_REVIEW') return 'Under manual review'
  return 'Checking'
}

function roleCode(mode: unknown): 'TRAVELER' | 'HOST' {
  return typeof mode === 'string' && mode.toUpperCase() === 'HOST' ? 'HOST' : 'TRAVELER'
}

function hashToken(token: string): Buffer {
  return createHash('sha256').update(token).digest()
}

function setSessionCookie(response: Response, token: string) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.append('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMinutes * 60}${secure}`)
}

function clearSessionCookie(response: Response) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.append('Set-Cookie', `${cookieName}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure}`)
}

function sessionToken(request: Request): string | null {
  const cookie = request.headers.cookie
  if (!cookie) return null
  for (const part of cookie.split(';')) {
    const separator = part.indexOf('=')
    if (separator < 0 || part.slice(0, separator).trim() !== cookieName) continue
    try {
      return decodeURIComponent(part.slice(separator + 1).trim()) || null
    } catch {
      return null
    }
  }
  return null
}

async function findRoleId(code: string): Promise<number> {
  const [rows] = await databasePool().execute<RowDataPacket[]>('SELECT id FROM roles WHERE code = ?', [code])
  const id = Number(rows[0]?.id)
  if (!Number.isInteger(id) || id <= 0) throw new Error(`Required role is missing: ${code}`)
  return id
}

async function createSession(userId: number, roleId: number): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  await databasePool().execute(
    'INSERT INTO auth_sessions (user_id, session_token_hash, active_role_id, expires_at) VALUES (?, ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? MINUTE))',
    [userId, hashToken(token), roleId, sessionMinutes],
  )
  return token
}

async function latestVerification(userId: number): Promise<SessionUser['verification']> {
  const [rows] = await databasePool().execute<RowDataPacket[]>(
    'SELECT status FROM verification_submissions WHERE user_id = ? ORDER BY submitted_at DESC, id DESC LIMIT 1',
    [userId],
  )
  return verificationState(rows[0]?.status ?? null)
}

// Shared account lookup for application routes using the existing session.
export async function sessionAccount(request: Request): Promise<SessionUser | null> {
  const token = sessionToken(request)
  if (!token) return null
  const [rows] = await databasePool().execute<UserRow[]>(
    `SELECT u.id, u.name, u.email_normalized, u.phone_normalized, u.password_hash, u.account_status, r.code AS active_role
     FROM auth_sessions s JOIN users u ON u.id = s.user_id LEFT JOIN roles r ON r.id = s.active_role_id
     WHERE s.session_token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP(3)
       AND u.account_status = 'ACTIVE' LIMIT 1`, [hashToken(token)],
  )
  return rows[0] ? publicUser(rows[0], await latestVerification(Number(rows[0].id))) : null
}

function publicUser(row: UserRow, verification: SessionUser['verification'], mode?: 'Traveler' | 'Host'): SessionUser {
  return {
    id: Number(row.id),
    name: row.name,
    email: row.email_normalized,
    phone: row.phone_normalized,
    verification,
    status: row.account_status === 'SUSPENDED' ? 'Suspended' : row.account_status === 'DEACTIVATED' ? 'Deactivated' : 'Active',
    mode: mode ?? (row.active_role === 'HOST' ? 'Host' : 'Traveler'),
  }
}

router.post('/register', async (request, response) => {
  const body = objectBody(request)
  const name = stringValue(body.name).trim()
  const email = normalizeEmail(stringValue(body.email))
  const phone = normalizePhone(stringValue(body.phone))
  const password = stringValue(body.password)
  if (!name || name.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || phone.length < 8 || phone.length > 15 || !/^\d+$/.test(phone) || password.length < 8 || password.length > 128) {
    response.status(400).json({ error: 'invalid_registration' })
    return
  }

  const connection = await databasePool().getConnection()
  try {
    await connection.beginTransaction()
    const passwordHash = await hashPassword(password)
    const [insert] = await connection.execute<ResultSetHeader>(
      'INSERT INTO users (name, email_normalized, phone_normalized, password_hash) VALUES (?, ?, ?, ?)',
      [name, email, phone, passwordHash],
    )
    const userId = Number(insert.insertId)
    const [roles] = await connection.execute<RowDataPacket[]>(
      "SELECT id, code FROM roles WHERE code IN ('TRAVELER', 'HOST')",
    )
    if (roles.length !== 2) throw new Error('Traveler and host roles are required')
    for (const role of roles) {
      await connection.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [userId, role.id])
    }
    const travelerRoleId = Number(roles.find((role) => role.code === 'TRAVELER')?.id)
    const token = randomBytes(32).toString('base64url')
    await connection.execute(
      'INSERT INTO auth_sessions (user_id, session_token_hash, active_role_id, expires_at) VALUES (?, ?, ?, DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? MINUTE))',
      [userId, hashToken(token), travelerRoleId, sessionMinutes],
    )
    await connection.commit()
    setSessionCookie(response, token)
    response.status(201).json({ user: { id: userId, name, email, phone, verification: 'Not started', status: 'Active', mode: 'Traveler' } })
  } catch (error) {
    await connection.rollback()
    if ((error as { code?: string }).code === 'ER_DUP_ENTRY') {
      response.status(409).json({ error: 'account_exists' })
      return
    }
    throw error
  } finally {
    connection.release()
  }
})

router.post('/login', async (request, response) => {
  const body = objectBody(request)
  const email = normalizeEmail(stringValue(body.email))
  const password = stringValue(body.password)
  if (!email || !password || email.length > 254 || password.length > 128) {
    response.status(400).json({ error: 'invalid_credentials' })
    return
  }
  const [rows] = await databasePool().execute<UserRow[]>(
    `SELECT u.id, u.name, u.email_normalized, u.phone_normalized, u.password_hash, u.account_status, NULL AS active_role
     FROM users u WHERE u.email_normalized = ? LIMIT 1`,
    [email],
  )
  const user = rows[0]
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    response.status(401).json({ error: 'invalid_credentials' })
    return
  }
  if (user.account_status !== 'ACTIVE') {
    response.status(403).json({ error: 'account_unavailable', status: user.account_status })
    return
  }
  const verification = await latestVerification(user.id)
  const requestedRole = roleCode(body.mode)
  const roleId = await findRoleId(requestedRole)
  const [membership] = await databasePool().execute<RowDataPacket[]>(
    'SELECT 1 AS allowed FROM user_roles WHERE user_id = ? AND role_id = ? LIMIT 1',
    [user.id, roleId],
  )
  const mode = requestedRole === 'HOST' && verification === 'Verified' && membership.length ? 'Host' : 'Traveler'
  const chosenRoleId = mode === 'Host' ? roleId : await findRoleId('TRAVELER')
  const token = await createSession(user.id, chosenRoleId)
  setSessionCookie(response, token)
  response.json({ user: publicUser(user, verification, mode) })
})

router.get('/session', async (request, response) => {
  const token = sessionToken(request)
  if (!token) {
    response.json({ authenticated: false })
    return
  }
  const [rows] = await databasePool().execute<UserRow[]>(
    `SELECT u.id, u.name, u.email_normalized, u.phone_normalized, u.password_hash, u.account_status, r.code AS active_role
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     LEFT JOIN roles r ON r.id = s.active_role_id
     WHERE s.session_token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP(3)
       AND u.account_status = 'ACTIVE' LIMIT 1`,
    [hashToken(token)],
  )
  const user = rows[0]
  if (!user) {
    clearSessionCookie(response)
    response.json({ authenticated: false })
    return
  }
  await databasePool().execute(
    'UPDATE auth_sessions SET last_seen_at = UTC_TIMESTAMP(3), expires_at = DATE_ADD(UTC_TIMESTAMP(3), INTERVAL ? MINUTE) WHERE session_token_hash = ? AND revoked_at IS NULL',
    [sessionMinutes, hashToken(token)],
  )
  setSessionCookie(response, token)
  response.json({ authenticated: true, user: publicUser(user, await latestVerification(user.id)) })
})

router.post('/mode', async (request, response) => {
  const token = sessionToken(request)
  if (!token) {
    response.status(401).json({ error: 'unauthenticated' })
    return
  }
  const requestedRole = roleCode(objectBody(request).mode)
  const [sessions] = await databasePool().execute<RowDataPacket[]>(
    `SELECT s.id, s.user_id FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.session_token_hash = ? AND s.revoked_at IS NULL AND s.expires_at > UTC_TIMESTAMP(3)
       AND u.account_status = 'ACTIVE' LIMIT 1`,
    [hashToken(token)],
  )
  const session = sessions[0]
  if (!session) {
    clearSessionCookie(response)
    response.status(401).json({ error: 'unauthenticated' })
    return
  }
  const roleId = await findRoleId(requestedRole)
  const [membership] = await databasePool().execute<RowDataPacket[]>(
    'SELECT 1 AS allowed FROM user_roles WHERE user_id = ? AND role_id = ? LIMIT 1',
    [session.user_id, roleId],
  )
  if (!membership.length) {
    response.status(403).json({ error: 'role_not_available' })
    return
  }
  if (requestedRole === 'HOST' && await latestVerification(Number(session.user_id)) !== 'Verified') {
    response.status(403).json({ error: 'verification_required' })
    return
  }
  await databasePool().execute('UPDATE auth_sessions SET active_role_id = ? WHERE id = ?', [roleId, session.id])
  response.json({ mode: requestedRole === 'HOST' ? 'Host' : 'Traveler' })
})

router.post('/logout', async (request, response) => {
  const token = sessionToken(request)
  if (token) {
    await databasePool().execute(
      'UPDATE auth_sessions SET revoked_at = UTC_TIMESTAMP(3) WHERE session_token_hash = ? AND revoked_at IS NULL',
      [hashToken(token)],
    )
  }
  clearSessionCookie(response)
  response.status(204).end()
})

export default router
