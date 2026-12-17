import './env.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { pickQuestions, validateGenerated } from '../../src/lib/assistant/generated.ts'
import { OUTSIDE, splitOutside } from '../../src/lib/assistant/outside.ts'
import { doubtsAbout, passagesOf, sample } from '../../src/lib/assistant/passages.ts'
import { parseRequest } from '../../src/lib/assistant/request.ts'
import { retrieve } from '../../src/lib/assistant/retrieve.ts'
import { AssistantError, errorFor, readStream } from '../../src/lib/assistant/stream.ts'
import { HIDDEN } from '../../src/lib/notion/config.ts'
import { demoReader, p, raw, text, toBlock } from '../../src/lib/notion/demo.ts'
import { loadCourses } from '../../src/lib/notion/load.ts'
import type { Block, Course } from '../../src/lib/notion/types.ts'
import { isEntry } from '../../src/lib/progress.ts'

const course = (code: string, ...lessons: [string, Block[]][]): Course => ({
  id: code, slug: code.toLowerCase(), code, title: code,
  lessons: lessons.map(([title, blocks], i) => ({ id: `${code}${i}`.padEnd(32, '0'), title, url: '', blocks })),
})
const b = (...blocks: ReturnType<typeof raw>[]) => blocks.map(toBlock)
const h2 = (value: string) => text('heading_2', value)

test('passages follow the subheadings and keep lists, tables and code readable', () => {
  const table: Block = { ...toBlock(raw('table')), children: [{ ...toBlock(raw('table_row')), cells: [[{ text: 'Net' }], [{ text: '2,400' }]] }] }
  const found = passagesOf([course('X', ['L', [...b(p('intro'), h2('A'), text('bulleted_list_item', 'one'), text('code', 'int a;', { language: 'java' })), table]])])
  assert.deepEqual(found.map((x) => x.heading), ['', 'A'])
  assert.match(found[1].text, /- one\n```java\nint a;\n```\nNet \| 2,400/)
})

test('long text is cut into pieces of 1200 characters at most, without losing a word', () => {
  const words = Array.from({ length: 700 }, (_, i) => `word${i}`)
  const found = passagesOf([course('X', ['L', b(p(words.join(' ')), p('end'))])])
  assert.ok(found.length > 3 && found.every((x) => x.text.length <= 1200))
  const all = found.map((x) => x.text).join(' ')
  for (const word of words) assert.ok(all.includes(word))
})

test('hidden pages never reach the assistant', async () => {
  const hidden: Block = { ...toBlock(raw('toggle')), children: [{ ...toBlock(raw('child_page', { title: 'SECRET' })), id: HIDDEN[0] }] }
  assert.doesNotMatch(JSON.stringify(passagesOf([...(await loadCourses(demoReader)), course('X', ['L', [...b(p('a')), hidden]])])), /SECRET|Private page/)
})

const notes = [
  course('BIO1',
    ['Membranes', b(h2('Osmosis'), p('Water crosses a membrane towards the side with more solutes.'), h2('Active transport'), p('A pump spends energy to move ions against their gradient.'))],
    ['Photosynthèse', b(p('Les feuilles captent la lumière et produisent du sucre. La chlorophylle est verte.'))]),
  course('LAW1',
    ['Contracts', b(h2('Forming a contract'), p('An offer, an acceptance and an intention. Nobody may be forced.'), h2('Ending a contract'), p('Termination may carry a penalty agreed when signing.'))],
    ['Companies', b(p('A limited company owns its assets separately, so shareholders risk only what they put in.'))]),
  course('CS1',
    ['Naming', b(p('A clear name saves guessing.'))],
    ['Coupling', b(p('How much a class depends on another. Separation through an interface lowers it.'))],
    ['To check', b(h2('To check'), p('The exam may last two hours.'))]),
]
const passages = passagesOf(notes)
const CASES: [string, string][] = [
  ['why does water cross a membrane?', 'Osmosis'], ['moving ions with energy', 'Active transport'], ['role de la chlorophylle', 'Photosynthèse'], ['PHOTOSYNTHESE', 'Photosynthèse'],
  ['can I terminate a contract early?', 'Ending a contract'], ['what makes a contract valid: offer and acceptance', 'Forming a contract'], ['shareholder risk', 'Companies'], ['separate classes', 'Coupling'], ['good names', 'Naming'],
]
for (const [query, expected] of CASES)
  test(`"${query}" finds "${expected}"`, () => {
    const top = retrieve(query, passages, { limit: 2 })
    assert.ok(top.some((x) => `${x.lesson} ${x.heading}`.includes(expected)), top.map((x) => `${x.lesson} > ${x.heading}`).join(' | '))
  })

test('search works in other alphabets', () => {
  const found = passagesOf([course('RU', ['Клетка', b(p('Мембрана окружает клетку.'))], ['Право', b(p('Договор требует согласия.'))])])
  assert.equal(retrieve('договор', found, { limit: 1 })[0].lesson, 'Право')
})

test('search respects the course, keeps the open lesson, and admits finding nothing', () => {
  assert.ok(retrieve('energy contract', passages, { course: 'LAW1', limit: 8 }).every((x) => x.course === 'LAW1'))
  const lessonId = notes[0].lessons[0].id
  assert.ok(retrieve('summarise this lesson', passages, { lessonId, limit: 8 }).every((x) => x.lessonId === lessonId))
  const mixed = retrieve('contract penalty', passages, { lessonId, limit: 8 })
  assert.ok(mixed.some((x) => x.lessonId === lessonId) && mixed.some((x) => x.course === 'LAW1'))
  assert.deepEqual(retrieve('zzz of the', passages, { limit: 8 }), [])
})

test('uncertain points are never asked, and are given as a warning', () => {
  const chosen = sample(passages, {}, 99)
  assert.ok(chosen.length > 5 && chosen.every((x) => x.heading !== 'To check'))
  assert.ok(sample(passages, { course: 'BIO1' }, 2).every((x) => x.course === 'BIO1'))
  const own = passagesOf([course('X', ['L', b(h2('A'), p('sure'), h2('À vérifier'), p('maybe'))])])
  assert.equal(doubtsAbout(own, sample(own, {}, 9)), 'maybe')
})

async function* bytes(...parts: string[]) {
  const all = new TextEncoder().encode(parts.join(''))
  for (let i = 0; i < all.length; i += 7) yield all.slice(i, i + 7) // cuts lines and characters in two
}
const chunk = (content: string, finish: string | null = null) => `data: ${JSON.stringify({ choices: [{ delta: { content }, finish_reason: finish }] })}\n\n`
const collect = async (stream: AsyncIterable<string>) => {
  let out = ''
  for await (const part of stream) out += part
  return out
}

test('an answer is read whatever the cuts and keep-alives', async () => {
  assert.equal(await collect(readStream(bytes(': keep-alive\n\n', chunk('Cohésion '), ': keep-alive\n\n', chunk('✓'), chunk('', 'stop'), 'data: [DONE]\n\n'))), 'Cohésion ✓')
})

test('an error or a cut is never taken for a full answer', async () => {
  await assert.rejects(collect(readStream(bytes(chunk('a'), 'data: {"error":{"message":"x"},"choices":[]}\n\n'))), AssistantError)
  await assert.rejects(collect(readStream(bytes(chunk('a')))), AssistantError)
  assert.match(await collect(readStream(bytes(chunk('a', 'length'), 'data: [DONE]\n\n'))), /cut short/)
})

test('service errors are explained', () => {
  for (const [status, message] of [[401, /AI_API_KEY/], [402, /balance/], [429, /Too many/], [503, /not answering/]] as const) assert.match(errorFor(status).message, message)
})

test('what does not come from the notes is set apart, even while it is being written', () => {
  assert.deepEqual(splitOutside(`From notes [1].\n${OUTSIDE}\nFrom elsewhere`), { inside: 'From notes [1].', outside: 'From elsewhere' })
  assert.deepEqual(splitOutside(`${OUTSIDE}\nAll of it`), { inside: '', outside: 'All of it' })
  for (let i = 2; i < OUTSIDE.length; i++) assert.equal(splitOutside(`Text\n${OUTSIDE.slice(0, i)}`).inside, 'Text')
  assert.equal(splitOutside('See [1] and tab[0]').inside, 'See [1] and tab[0]')
})

const good = { question: 'Where does water go?', answer: 'Towards more solutes', wrong: ['Out of every cell, always', 'Towards less salt', 'Nowhere at all'], why: 'Water evens out concentrations.', source: 1 }
const used = passages.slice(0, 2)

test('generated questions are checked one by one', () => {
  const [q] = validateGenerated({ questions: [good] }, used)
  assert.deepEqual([q.ai, q.lesson, q.wrong.length], [true, used[0].lessonId, 3])
  const bad = [
    { ...good, wrong: good.wrong.slice(1) }, { ...good, wrong: ['a', 'A ', 'b'] }, { ...good, source: 9 }, { ...good, question: '' }, { ...good, answer: good.wrong[0] },
    { ...good, answer: 'x'.repeat(90) }, { ...good, why: 3 }, { ...good, question: 'What does the excerpt say?' }, null,
  ]
  for (const item of bad) assert.deepEqual(validateGenerated({ questions: [item] }, used), [], JSON.stringify(item))
  for (const input of [null, {}, { questions: 'x' }]) assert.deepEqual(validateGenerated(input, used), [])
})

test('generated answers do not give themselves away by their length', () => {
  const long = { ...good, answer: 'Towards the side with more solutes' }
  const short = { ...good, answer: 'Inwards' }
  const run = (...list: object[]) => {
    const kept = validateGenerated({ questions: list.map((q, i) => ({ ...q, question: `q${i}?` })) }, used).map((q) => q.answer)
    return [kept.length, kept.filter((a) => a === long.answer).length, kept.filter((a) => a === short.answer).length]
  }
  const times = (n: number, q: object) => Array(n).fill(q) as object[]
  assert.deepEqual(run(...times(4, long), ...times(4, short), ...times(5, good)), [5, 0, 0])
  assert.deepEqual(run(...times(4, long), ...times(4, short), ...times(2, good)), [5, 1, 2])
  assert.equal(pickQuestions([[{ questions: [good] }, used], [{ questions: [good] }, used]]).length, 1)
})

test('questions written by the assistant can never enter the progress', () => {
  assert.equal(isEntry({ key: 'q:ai-123', value: 'ok', at: 1 }), false)
  assert.equal(isEntry({ key: 'q:bio1-001', value: 'ok', at: 1 }), true)
})

test('requests are checked', () => {
  const user = (content: string) => ({ role: 'user', content })
  assert.ok(parseRequest({ mode: 'chat', messages: [user('hi')] }))
  assert.ok(parseRequest({ mode: 'oral', messages: [] }))
  assert.ok(parseRequest({ mode: 'explain', questionId: 'a', picked: 'x' }))
  for (const input of [null, {}, { mode: 'zzz' }, { mode: 'explain' }, { mode: 'chat', messages: [] }, { mode: 'chat', messages: [user('x'.repeat(2001))] }, { mode: 'chat', messages: [{ role: 'system', content: 'x' }] }])
    assert.equal(parseRequest(input), null)
  const many = parseRequest({ mode: 'chat', messages: Array.from({ length: 31 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `${i}` })) })
  assert.equal(many?.mode === 'chat' && many.messages.length, 12)
})
