import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { COOKIE, sessionKey, verifySession } from './session.ts'

export async function hasSession(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value
  try {
    return verifySession(token, sessionKey(), Date.now())
  } catch {
    return false
  }
}

export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect('/login')
}
