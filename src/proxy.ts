import { NextResponse, type NextRequest } from 'next/server'
import { COOKIE, sessionKey, verifySession } from './lib/session.ts'

function signedIn(request: NextRequest): boolean {
  try {
    return verifySession(request.cookies.get(COOKIE)?.value, sessionKey(), Date.now())
  } catch {
    return false
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/login' || signedIn(request)) return NextResponse.next()
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  return NextResponse.redirect(new URL('/login', request.url))
}

export const config = { matcher: ['/((?!_next/static|_next/image|icon.svg|apple-icon.png).*)'] }
