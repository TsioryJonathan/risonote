import './env.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { raw, text, toBlock } from '../../src/lib/notion/demo.ts'
import { headingsOf, isMediaFile, playerUrl, tone } from '../../src/lib/notion/look.ts'

test('colours become classes, and unknown ones are ignored', () => {
  assert.equal(tone('red'), 'ink-red')
  assert.equal(tone('red_background'), 'hl hl-red')
  for (const color of [undefined, '', 'default', 'default_background', 'red"><script>', 'red_background x']) assert.equal(tone(color), undefined)
})

test('known video sites get a player, the rest stays a link', () => {
  const youtube = 'https://www.youtube-nocookie.com/embed/abcdefghijk'
  for (const url of ['https://www.youtube.com/watch?v=abcdefghijk&t=3', 'https://youtu.be/abcdefghijk?si=x', 'https://m.youtube.com/shorts/abcdefghijk', 'https://youtube.com/embed/abcdefghijk']) assert.equal(playerUrl(url), youtube)
  assert.equal(playerUrl('https://vimeo.com/12345'), 'https://player.vimeo.com/video/12345?dnt=1')
  assert.equal(playerUrl(`https://www.loom.com/share/${'a'.repeat(32)}`), `https://www.loom.com/embed/${'a'.repeat(32)}`)
  for (const url of [undefined, 'nope', 'javascript:alert(1)', 'http://youtu.be/abcdefghijk', 'https://youtube.com/@channel', 'https://youtube.com.evil.example/watch?v=abcdefghijk', 'https://vimeo.com/about']) assert.equal(playerUrl(url), null)
})

test('video files are recognised, whatever follows the name', () => {
  assert.ok(isMediaFile('https://x.example/a.MP4?download=1'))
  assert.ok(!isMediaFile('https://x.example/a.html#b.mp4'))
})

test('a block keeps its colour, list start, column width and address', () => {
  const list = toBlock(text('numbered_list_item', 'x', { color: 'blue_background', list_start_index: 4, list_format: 'roman' }))
  assert.deepEqual([list.color, list.start, list.format], ['blue_background', 4, 'roman'])
  assert.equal(toBlock(raw('column', { width_ratio: 0.25 })).ratio, 0.25)
  assert.equal(toBlock(raw('video', { type: 'external', external: { url: 'https://youtu.be/abcdefghijk' } })).url, 'https://youtu.be/abcdefghijk')
  assert.equal(toBlock(raw('link_to_page', { type: 'page_id', page_id: '1234-56' })).url, 'https://www.notion.so/123456')
  assert.equal(toBlock(text('paragraph', 'x', { color: 'default' })).color, undefined)
})

test('links that expire are not kept', () => {
  const file = toBlock(raw('pdf', { type: 'file', name: 'a.pdf', file: { url: 'https://files.example/a.pdf?X-Amz-Expires=3600' } }))
  assert.deepEqual([file.url, file.name], [undefined, 'a.pdf'])
  assert.equal(toBlock(raw('embed', { url: 'https://files.example/a?X-Amz-Expires=3600' })).url, undefined)
})

test('the table of contents finds nested headings and skips empty ones', () => {
  const column = { ...toBlock(raw('column')), children: [toBlock(text('heading_3', 'B'))] }
  assert.deepEqual(headingsOf([toBlock(text('heading_2', 'A')), column, toBlock(text('heading_2', ' '))]).map((h) => h.text[0].text), ['A', 'B'])
})
