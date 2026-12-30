import 'dotenv/config'
import express from 'express'
import { databasePool, closeDatabasePool } from './db.js'
import authRouter from './auth.js'
import propertiesRouter from './properties.js'
import type { RowDataPacket } from 'mysql2'

const app = express()
const port = Number(process.env.API_PORT ?? '3001')

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('API_PORT must be a valid TCP port')
}

app.disable('x-powered-by')
app.use(express.json({ limit: '1mb' }))
app.use('/api/auth', authRouter)
app.use('/api/properties', propertiesRouter)

app.get('/api/health', async (_request, response) => {
  try {
    const [rows] = await databasePool().query<RowDataPacket[]>('SELECT 1 AS ready')
    if (rows[0]?.ready !== 1) throw new Error('Database health query returned an unexpected result')
    response.json({ status: 'ok', database: 'connected' })
  } catch {
    response.status(503).json({ status: 'degraded', database: 'unavailable' })
  }
})

app.use((_request, response) => {
  response.status(404).json({ error: 'not_found' })
})

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  console.error('API request failed')
  response.status(500).json({ error: 'internal_error' })
})

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Air Visitor API listening on http://127.0.0.1:${port}`)
})

async function shutdown() {
  server.close(async () => {
    await closeDatabasePool()
    process.exit(0)
  })
}

process.on('SIGINT', () => void shutdown())
process.on('SIGTERM', () => void shutdown())
