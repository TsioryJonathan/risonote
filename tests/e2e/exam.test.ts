import test from 'node:test'
import assert from 'node:assert/strict'
import { anonymous, signedIn } from './helpers.ts'

const post = (path: string, body: unknown, as = signedIn) => as(path, { method: 'POST', body: JSON.stringify(body) })
type Marked = { model: string; criteria: string[]; error?: string; grading?: { score: number } }

test('the exam page gives questions but no answer', async () => {
  const page = await (await signedIn('/exam')).text()
  assert.match(page, /You rename a confusing variable/)
  assert.doesNotMatch(page, /A rename leaves the behaviour alone|The computer does ignore names|Open the assistant/)
})

test('the exam is offered on the home page and on its course only', async () => {
  const page = async (path: string) => (await signedIn(path)).text()
  assert.match(await page('/'), /href="\/exam"/)
  assert.match(await page('/courses/cs1'), /href="\/exam"/)
  assert.doesNotMatch(await page('/courses/mem1'), /href="\/exam"/)
})

test('marking is closed without a session', async () => {
  assert.equal((await post('/api/exam', {}, anonymous)).status, 401)
  assert.equal((await post('/api/exam/open', {}, anonymous)).status, 401)
})

test('choices are marked, unknown questions ignored', async () => {
  const { results } = (await (await post('/api/exam', { exam: 'cs1', answers: { 'cs1-a1': [0], 'cs1-a2': [0], 'cs1-b1': [], 'cs1-c1': [0], nope: [0] } })).json()) as { results: Record<string, { score: number }> }
  assert.deepEqual(Object.entries(results).map(([id, r]) => [id, r.score]).sort(), [['cs1-a1', 1], ['cs1-a2', 0.5], ['cs1-b1', 0]])
  assert.equal((await post('/api/exam', { exam: 'zzz', answers: {} })).status, 400)
})

test('open answers are marked, and the guide survives a failure', async () => {
  const mark = async (answer: string) => (await (await post('/api/exam/open', { exam: 'cs1', id: 'cs1-c1', answer })).json()) as Marked
  assert.equal((await mark('My answer')).grading?.score, 0.5)
  assert.equal((await mark('  ')).grading?.score, 0)
  for (const [answer, message] of [['INCOMPLETE', /could not mark/], ['BALANCE', /balance/]] as const) {
    const failed = await mark(answer)
    assert.match(failed.error!, message)
    assert.ok(failed.model && failed.criteria.length === 3)
  }
  assert.equal((await post('/api/exam/open', { exam: 'cs1', id: 'cs1-c1', answer: 'x'.repeat(3001) })).status, 400)
  assert.equal((await post('/api/exam/open', { exam: 'cs1', id: 'cs1-a1', answer: 'x' })).status, 400)
})

test('any question of the exam can be explained from the notes', async () => {
  const explain = async (body: object) => (await (await post('/api/assistant', { mode: 'exam', exam: 'cs1', ...body })).text()).trim().split('\n').map((line) => JSON.parse(line))
  for (const body of [{ item: 'cs1-a1', picks: [1] }, { item: 'cs1-c1', answer: 'My paper' }]) {
    const events = await explain(body)
    assert.ok(events[0].sources.every((s: { course: string }) => s.course === 'CS1'))
    assert.deepEqual(events.at(-1), { done: true })
  }
  assert.match((await explain({ item: 'nope' })).at(-1).error, /no longer exists/)
})

test('without a key, the student gets the guide to mark the answer', { skip: !process.env.NO_AI_URL }, async () => {
  const { COOKIE, createSession, sessionKey } = await import('../../src/lib/session.ts')
  const headers = { cookie: `${COOKIE}=${createSession(sessionKey(), Date.now())}`, 'Content-Type': 'application/json' }
  const page = await fetch(`${process.env.NO_AI_URL}/exam`, { headers })
  assert.equal(page.status, 200)
  const response = await fetch(`${process.env.NO_AI_URL}/api/exam/open`, { method: 'POST', headers, body: JSON.stringify({ exam: 'cs1', id: 'cs1-c1', answer: 'My answer' }) })
  const body = (await response.json()) as Marked
  assert.ok(body.model && body.criteria.length === 3 && !body.grading && !body.error)
})
