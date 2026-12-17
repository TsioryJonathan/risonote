import test from 'node:test'
import assert from 'node:assert/strict'
import { anonymous, signedIn } from './helpers.ts'

for (const path of ['/', '/quiz', '/courses/x/y', '/login/x']) {
  test(`${path} redirects to /login without a cookie`, async () => {
    const r = await anonymous(path)
    assert.equal(r.status, 307)
    assert.equal(new URL(r.headers.get('location')!, 'http://x').pathname, '/login')
  })
}

test('API routes answer 401 without a cookie', async () => {
  assert.equal((await anonymous('/api/progress')).status, 401)
  assert.equal((await anonymous('/api/image/abc')).status, 401)
})

test('a forged cookie is refused', async () => {
  const r = await anonymous('/', { headers: { cookie: 'rn_session=9999999999999.' + 'a'.repeat(64) } })
  assert.equal(r.status, 307)
})

test('login page is open and not indexed', async () => {
  const r = await anonymous('/login')
  assert.equal(r.status, 200)
  assert.match(r.headers.get('x-robots-tag')!, /noindex/)
  assert.match(await r.text(), /<html lang="en"/)
})

test('home opens with a session', async () => {
  assert.equal((await signedIn('/')).status, 200)
})
