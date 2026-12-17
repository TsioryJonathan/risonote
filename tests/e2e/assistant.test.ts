import test from 'node:test'
import assert from 'node:assert/strict'
import { anonymous, signedIn } from './helpers.ts'

const post = (path: string, body: unknown, as = signedIn) => as(path, { method: 'POST', body: JSON.stringify(body) })
const events = async (body: unknown) => {
  const r = await post('/api/assistant', body)
  assert.equal(r.status, 200)
  return (await r.text()).trim().split('\n').map((line) => JSON.parse(line))
}
const chat = (content: string) => ({ mode: 'chat', messages: [{ role: 'user', content }] })

test('the assistant is closed without a session and refuses bad requests', async () => {
  assert.equal((await post('/api/assistant', chat('x'), anonymous)).status, 401)
  assert.equal((await post('/api/assistant/questions', {}, anonymous)).status, 401)
  for (const body of [null, {}, chat('x'.repeat(2001))]) assert.equal((await post('/api/assistant', body)).status, 400)
})

test('an answer comes with its sources, from the visible notes only', async () => {
  const list = await events(chat('How does the machine print?'))
  assert.equal(list[0].sources[0].lesson, 'What it is')
  assert.match(list[0].sources[0].href, /^\/courses\/art1\/[0-9a-f]{32}$/)
  assert.match(JSON.stringify(list), /notes received/)
  assert.doesNotMatch(JSON.stringify(list), /LEAK|Private page/)
  assert.deepEqual(list.at(-1), { done: true })
})

test('an empty balance and a cut answer are explained', async () => {
  assert.match((await events(chat('BALANCE'))).at(-1).error, /balance/)
  const cut = await events(chat('CUT'))
  assert.match(cut.at(-1).error, /not answering/)
  assert.ok(!cut.some((e) => e.done))
})

test('oral: a question, then a correction on the same passages', async () => {
  const asked = await events({ mode: 'oral', messages: [], course: 'MEM1' })
  assert.ok(asked[0].sources.every((s: { course: string }) => s.course === 'MEM1'))
  const sources = asked[0].sources.map((s: { id: string }) => s.id)
  const checked = await events({ mode: 'oral', sources, messages: [{ role: 'assistant', content: 'Why?' }, { role: 'user', content: 'Because' }] })
  assert.deepEqual(checked[0].sources.map((s: { id: string }) => s.id), sources)
})

test('a quiz mistake is explained, an invented one is refused', async () => {
  assert.equal((await events({ mode: 'explain', questionId: 'art1-002', picked: 'A white gap' })).at(-1).done, true)
  assert.match((await events({ mode: 'explain', questionId: 'art1-002', picked: 'A third colour' })).at(-1).error, /no longer exists/)
})

test('written questions are checked, marked and linked', async () => {
  const { questions, links } = (await (await post('/api/assistant/questions', { course: 'CS1' })).json()) as { questions: { id: string; ai: boolean; course: string }[]; links: Record<string, string> }
  assert.equal(questions.length, 1)
  assert.deepEqual([questions[0].ai, questions[0].course], [true, 'CS1'])
  assert.match(links[questions[0].id], /^\/courses\/cs1\//)
})

test('the assistant is offered where it belongs', async () => {
  const page = async (path: string) => (await signedIn(path)).text()
  assert.match(await page(`/courses/cs1/${'b1'.repeat(16)}`), /A question about this lesson/)
  assert.match(await page('/courses/mem1'), /A question about this course/)
  assert.match(await page('/'), /Open the assistant/)
  assert.doesNotMatch(await page('/quiz'), /Open the assistant/)
  assert.equal((await signedIn('/assistant')).status, 200)
})

test('without a key, the site works and shows no assistant', { skip: !process.env.NO_AI_URL }, async () => {
  const { COOKIE, createSession, sessionKey } = await import('../../src/lib/session.ts')
  const headers = { cookie: `${COOKIE}=${createSession(sessionKey(), Date.now())}` }
  const open = (path: string) => fetch(process.env.NO_AI_URL + path, { headers, redirect: 'manual' })
  for (const path of ['/', '/quiz', '/courses/mem1']) {
    const r = await open(path)
    assert.equal(r.status, 200, path)
    assert.doesNotMatch(await r.text(), /Open the assistant|Write new questions|A question about this course\?<|href="\/assistant"/, path)
  }
  assert.equal((await open('/assistant')).status, 404)
})
