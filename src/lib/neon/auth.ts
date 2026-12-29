import crypto from 'node:crypto'

export const NEON_AUTH_COOKIE = 'cp_session'

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.length >= 16) {
    return process.env.AUTH_SECRET
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET environment variable must be set in production (minimum 16 characters)')
  }
  return process.env.DATABASE_URL || 'collegepass-local-dev-only-secret'
}

export function hashInviteToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken.trim()).digest('hex')
}

export function validatePasswordStrength(password: string): string | null {
  if (!password || password.length < 8) {
    return 'Password must be at least 8 characters long.'
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include both letters and numbers.'
  }
  return null
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const derived = crypto.scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${derived}`
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.includes(':')) {
    return false
  }
  const parts = storedHash.split(':')
  if (parts.length !== 2) {
    return false
  }
  const [salt, keyHex] = parts
  if (!salt || !keyHex) return false
  const keyBuf = Buffer.from(keyHex, 'hex')
  const derivedBuf = crypto.scryptSync(password, salt, 64)
  if (keyBuf.length !== derivedBuf.length) return false
  return crypto.timingSafeEqual(keyBuf, derivedBuf)
}

export interface SessionPayload {
  uid: string
  role: 'student' | 'tg' | 'hod' | 'guard'
  email?: string
  fullName?: string
  tv?: number
  exp: number
}

export function signSessionToken(
  uid: string,
  role: SessionPayload['role'],
  email?: string,
  fullName?: string,
  ttlSeconds = 60 * 60 * 24 * 7,
  tokenVersion = 0
): string {
  const payload: SessionPayload = {
    uid,
    role,
    email,
    fullName,
    tv: tokenVersion,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  }
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url')
  return `${encoded}.${sig}`
}

export function verifySessionToken(token: string | undefined | null): SessionPayload | null {
  if (!token || !token.includes('.')) return null
  const [encoded, sig] = token.split('.')
  if (!encoded || !sig) return null

  const expectedSig = crypto
    .createHmac('sha256', getAuthSecret())
    .update(encoded)
    .digest('base64url')

  const sigBuf = Buffer.from(sig, 'utf8')
  const expectedBuf = Buffer.from(expectedSig, 'utf8')
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload
    if (!parsed.uid || !parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}
