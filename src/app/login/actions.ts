'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { t } from '../../i18n.ts'
import { COOKIE, createSession, MAX_AGE_SECONDS, passwordMatches, sessionKey } from '../../lib/session.ts'

export type LoginState = { error: string | null }

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  let key: string
  try {
    key = sessionKey()
  } catch {
    return { error: t.login.notConfigured }
  }
  const input = form.get('password')
  if (typeof input !== 'string' || !passwordMatches(input, process.env.SITE_PASSWORD!)) {
    await new Promise((done) => setTimeout(done, 1000))
    return { error: t.login.wrong }
  }
  ;(await cookies()).set(COOKIE, createSession(key, Date.now()), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
  })
  redirect('/')
}
