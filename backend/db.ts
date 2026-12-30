import { readFileSync } from 'node:fs'
import mysql, { type Pool } from 'mysql2/promise'

let pool: Pool | undefined

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing required database configuration: ${name}`)
  return value
}

export function databasePool(): Pool {
  if (pool) return pool

  const port = Number(process.env.DB_PORT ?? '3306')
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a valid TCP port')
  }

  const sslCaPath = process.env.DB_SSL_CA?.trim()
  const serverPublicKeyPath = process.env.DB_SERVER_PUBLIC_KEY?.trim()
  if (sslCaPath && serverPublicKeyPath) {
    throw new Error('Configure either DB_SSL_CA or DB_SERVER_PUBLIC_KEY, not both')
  }

  pool = mysql.createPool({
    host: required('DB_HOST'),
    port,
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    database: required('DB_NAME'),
    ssl: sslCaPath ? { ca: readFileSync(sslCaPath) } : undefined,
    serverPublicKey: serverPublicKeyPath ? readFileSync(serverPublicKeyPath) : undefined,
    charset: 'utf8mb4',
    timezone: 'Z',
    dateStrings: true,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  })

  return pool
}

export async function closeDatabasePool(): Promise<void> {
  if (!pool) return
  await pool.end()
  pool = undefined
}
