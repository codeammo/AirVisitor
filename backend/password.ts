import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

const passwordLength = 64
const passwordCost = 16_384
const passwordBlockSize = 8
const passwordParallelization = 1

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, passwordLength, {
      N: passwordCost,
      r: passwordBlockSize,
      p: passwordParallelization,
      maxmem: 64 * 1024 * 1024,
    }, (error, derived) => error ? reject(error) : resolve(derived))
  })
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16)
  const derived = await derivePassword(password, salt)
  return `scrypt$${passwordCost}$${passwordBlockSize}$${passwordParallelization}$${salt.toString('base64url')}$${derived.toString('base64url')}`
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algorithm, cost, blockSize, parallelization, saltValue, digestValue] = stored.split('$')
  if (algorithm !== 'scrypt' || cost !== String(passwordCost) || blockSize !== String(passwordBlockSize) || parallelization !== String(passwordParallelization) || !saltValue || !digestValue) return false
  const salt = Buffer.from(saltValue, 'base64url')
  const expected = Buffer.from(digestValue, 'base64url')
  if (salt.length !== 16 || expected.length !== passwordLength) return false
  const actual = await derivePassword(password, salt)
  return timingSafeEqual(actual, expected)
}
