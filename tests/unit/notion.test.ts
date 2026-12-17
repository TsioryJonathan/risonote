import './env.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { HIDDEN, ROOT } from '../../src/lib/notion/config.ts'
import { demoReader, h1, p, raw, text, toBlock } from '../../src/lib/notion/demo.ts'
import { loadCourses, readContent } from '../../src/lib/notion/load.ts'
import { plainText, splitLessons } from '../../src/lib/notion/split.ts'
import type { Block, NotionReader } from '../../src/lib/notion/types.ts'

const page = { id: 'a'.repeat(32), url: 'https://www.notion.so/' + 'a'.repeat(32) }
const split = (...blocks: ReturnType<typeof raw>[]) => splitLessons(page, blocks.map(toBlock))

test('IDs are accepted with or without dashes', () => {
  assert.deepEqual(HIDDEN, ['e'.repeat(32), 'f'.repeat(32)])
})

test('splits at level-1 headings and skips empty sections', () => {
  assert.deepEqual(split(h1('Part 1'), h1('Cells'), p('text'), h1('Empty'), p('  '), raw('divider')).map((l) => l.title), ['Cells'])
})

test('a section keeps the ID of its heading, so progress survives edits', () => {
  const heading = h1('A')
  assert.equal(split(heading, p('x'))[0].id, heading.id.replaceAll('-', ''))
})

test('text before the first heading becomes an introduction', () => {
  assert.deepEqual(split(p('before'), h1('A'), p('x')).map((l) => l.title), ['Introduction', 'A'])
})

test('a date heading reads as a session', () => {
  assert.equal(split(h1('10/12/2026'), p('x'))[0].title, 'Session of 10/12/2026')
})

test('text inside a toggle heading is kept', () => {
  const [lesson] = splitLessons(page, [{ ...toBlock(h1('A')), children: [toBlock(p('folded'))] }])
  assert.equal(lesson.blocks.map(plainText).join(), 'folded')
})

test('courses come from the child pages, and hidden pages never appear', async () => {
  const courses = await loadCourses(demoReader)
  assert.deepEqual(courses.map((c) => [c.code, c.slug, c.title]), [['ART1', 'art1', 'Risograph printing'], ['CS1', 'cs1', 'Writing clear code'], ['MEM1', 'mem1', 'How to remember']])
  assert.deepEqual(courses[1].lessons.map((l) => l.title), ['Introduction', '1. Naming', '2. Small functions', '3. Every format'])
  assert.doesNotMatch(JSON.stringify(courses), /Private page|SECRET/)
})

const section = (block: Block) => splitLessons(page, [toBlock(h1('A')), block]).length

test('only what is hidden on purpose can make a section disappear', () => {
  const image = toBlock(raw('image', {}))
  assert.equal(section({ ...toBlock(raw('column_list')), children: [{ ...toBlock(raw('column')), children: [image] }] }), 1)
  assert.equal(section(toBlock(raw('embed'))), 1)
  assert.equal(section(toBlock(raw('unknown_type'))), 1)
  assert.equal(section({ ...toBlock(raw('embed')), id: HIDDEN[1] }), 0)
})

test('one unreadable block does not take the courses down', async () => {
  const broken = text('toggle', 'Shared elsewhere', {}, [p('x')])
  const reader = (code: string): NotionReader => ({
    children: async (id) => {
      if (id === ROOT) return [raw('child_page', { title: 'BIO' }, [], 'c'.repeat(32))]
      if (id === 'c'.repeat(32)) return [p('readable'), broken]
      throw Object.assign(new Error(code), { code })
    },
  })
  for (const code of ['object_not_found', 'validation_error']) {
    const [course] = await loadCourses(reader(code))
    assert.equal(course.lessons[0].blocks[1].children[0].type, 'unreadable')
  }
  await assert.rejects(loadCourses(reader('service_unavailable')))
})

const throws = (code: string): NotionReader => ({ children: async () => { throw Object.assign(new Error(code), { code }) } })

test('a missing key and a refused access are reported, not thrown', async () => {
  assert.deepEqual(await readContent(null), { ok: false, reason: 'config' })
  for (const code of ['object_not_found', 'unauthorized', 'restricted_resource']) assert.deepEqual(await readContent(throws(code)), { ok: false, reason: 'config' })
  assert.deepEqual(await readContent(throws('service_unavailable')), { ok: false, reason: 'unavailable' })
})
