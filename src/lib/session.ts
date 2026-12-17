import { createHmac, timingSafeEqual } from 'node:crypto'

export const COOKIE = 'rn_session'
export const MAX_AGE_SECONDS = 30 * 24 * 60 * 60

const sign = (text: string, key: string) => createHmac('sha256', key).update(text).digest()

/** The password is part of the key, so changing it signs every device out. */
export function sessionKey(): string {
  const { SESSION_SECRET, SITE_PASSWORD } = process.env
  if (!SESSION_SECRET || !SITE_PASSWORD) throw new Error('SESSION_SECRET and SITE_PASSWORD must be set')
  return `${SESSION_SECRET}\n${SITE_PASSWORD}`
}

export function createSession(key: string, now: number): string {
  const expires = String(now + MAX_AGE_SECONDS * 1000)
  return `${expires}.${sign(expires, key).toString('hex')}`
}

export function verifySession(token: string | undefined, key: string, now: number): boolean {
  const match = /^(\d{1,16})\.([0-9a-f]{64})$/.exec(token ?? '')
  if (!match) return false
  return timingSafeEqual(Buffer.from(match[2], 'hex'), sign(match[1], key)) && Number(match[1]) > now
}

/** Compares digests, so the time taken says nothing about the password. */
export function passwordMatches(input: string, expected: string): boolean {
  return timingSafeEqual(sign(input, 'password'), sign(expected, 'password'))
}
