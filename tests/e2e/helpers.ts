import { COOKIE, createSession, sessionKey } from '../../src/lib/session.ts'

const BASE = process.env.BASE_URL ?? 'http://localhost:3000'

export const anonymous = (path: string, init: RequestInit = {}) =>
  fetch(BASE + path, { redirect: 'manual', ...init })

export const signedIn = (path: string, init: RequestInit = {}) =>
  anonymous(path, { ...init, headers: { ...init.headers, cookie: `${COOKIE}=${createSession(sessionKey(), Date.now())}` } })
