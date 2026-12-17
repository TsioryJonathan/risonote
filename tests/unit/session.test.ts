import test from 'node:test'
import assert from 'node:assert/strict'
import { createSession, passwordMatches, sessionKey, verifySession } from '../../src/lib/session.ts'

const DAY = 86_400_000
const t0 = 1_800_000_000_000

test('session is valid for 30 days, then expires', () => {
  const s = createSession('k', t0)
  assert.equal(verifySession(s, 'k', t0 + 29 * DAY), true)
  assert.equal(verifySession(s, 'k', t0 + 31 * DAY), false)
})

test('tampered, missing or foreign sessions are refused', () => {
  const s = createSession('k', t0)
  assert.equal(verifySession(s.replace(/^\d/, '9'), 'k', t0), false)
  assert.equal(verifySession(s, 'other', t0), false)
  assert.equal(verifySession(undefined, 'k', t0), false)
  assert.equal(verifySession('junk', 'k', t0), false)
  assert.equal(verifySession('é.é', 'k', t0), false)
})

test('changing the password ends old sessions', () => {
  process.env.SESSION_SECRET = 's'
  process.env.SITE_PASSWORD = 'old'
  const s = createSession(sessionKey(), t0)
  process.env.SITE_PASSWORD = 'new'
  assert.equal(verifySession(s, sessionKey(), t0), false)
})

test('a missing secret is an error, never an open door', () => {
  process.env.SESSION_SECRET = ''
  process.env.SITE_PASSWORD = 'x'
  assert.throws(() => sessionKey())
  process.env.SESSION_SECRET = 's'
  process.env.SITE_PASSWORD = ''
  assert.throws(() => sessionKey())
})

test('password comparison', () => {
  assert.equal(passwordMatches('été', 'été'), true)
  assert.equal(passwordMatches('ete', 'été'), false)
  assert.equal(passwordMatches('', 'été'), false)
})
