import test from 'node:test'
import assert from 'node:assert/strict'
import { signedIn } from './helpers.ts'

const NAMING = `/courses/cs1/${'b1'.repeat(16)}`
const html = async (path: string) => {
  const r = await signedIn(path)
  assert.equal(r.status, 200, path)
  return (await r.text()).replaceAll('<!-- -->', '')
}

test('home shows the courses and never the hidden pages', async () => {
  const page = await html('/')
  for (const code of ['ART1', 'CS1', 'MEM1']) assert.match(page, new RegExp(code))
  assert.doesNotMatch(page, /Private page|SECRET/)
})

test('a course lists its lessons', async () => {
  assert.match(await html('/courses/mem1'), /Session of 05\/10\/2026/)
})

test('every kind of block is shown, safely', async () => {
  const page = await html(NAMING)
  const body = page.slice(page.indexOf('<article'), page.indexOf('</article>'))
  for (const part of [/<h2 id="[0-9a-f]{32}">Say what you mean/, /<strong>saves the reader/, /<code>n<\/code>/, /<ul><li>/, /<ol>/, /class="box on"/, /<blockquote>/, /class="callout"/, /<th scope="col">Before/, /class="katex/, /shiki/, /<details><summary>A detail/, /<hr/, /Open in Notion/, /Before<\/button>/, /After<\/button>/, /Test me on this lesson/])
    assert.match(body, part)
  assert.match(body, /&lt;b&gt;tags/)
  assert.doesNotMatch(body, /href="javascript:/)
  assert.match(body, /href="https:\/\/example\.com"/)
})

test('colours, highlights, columns, tabs and links are shown', async () => {
  const page = await html(`/courses/cs1/${'b3'.repeat(16)}`)
  const body = page.slice(page.indexOf('<article'), page.indexOf('</article>'))
  for (const part of [
    /<u>Underlined<\/u>/, /<s>struck out/, /<span class="ink-red">in red/, /<mark class="hl hl-yellow">highlighted/, /<mark class="hl hl-green"><strong>in green/, /class="mention">December 17, 2026/,
    /<p class="hl hl-blue">/, /class="callout hl hl-purple"/, /<ol start="3" style="list-style-type:lower-alpha">/, /grid-template-columns:minmax\(0,\s*0?\.6fr\)/,
    /class="tab" aria-pressed="true">Question/, /class="tabpanel" hidden="">.*?look for first/, /<details class="fold"><summary><h3/, /<th scope="row">Colour/, /<a class="card" href="https:\/\/example\.com\/guide"/,
  ]) assert.match(body, part)
  const [, id] = /<nav class="contents"[^>]*><a class="in-heading_2" href="#([0-9a-f]{32})">Text/.exec(body)!
  assert.match(body, new RegExp(`<h2 id="${id}">Text`))
  assert.doesNotMatch(body, /Open in Notion/)
})

test('hidden and unknown pages answer 404', async () => {
  for (const path of ['/nowhere', `/courses/art1/${'e'.repeat(32)}`, '/courses/nope', '/courses/cs1/nope']) assert.equal((await signedIn(path)).status, 404, path)
})

test('the quiz opens for everything, a course, a lesson and an unknown course', async () => {
  for (const path of ['/quiz', '/quiz?course=art1', `/quiz?course=cs1&lesson=${'b1'.repeat(16)}`, '/quiz?course=zzz', '/quiz?review=1']) await html(path)
})

test('the progress API checks what it receives', async () => {
  assert.deepEqual(await (await signedIn('/api/progress')).json(), { entries: [] })
  const post = (body: string) => signedIn('/api/progress', { method: 'POST', body })
  assert.equal((await post('{')).status, 400)
  assert.equal((await post('{"entries":[{"key":"page:x","value":"ok","at":1}]}')).status, 400)
  assert.equal((await post('{"entries":[{"key":"q:art1-001","value":"ok","at":1}]}')).status, 200)
})
