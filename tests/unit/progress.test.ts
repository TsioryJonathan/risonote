import test from 'node:test'
import assert from 'node:assert/strict'
import { mergeEntries, parseLocal, sanitize, settle } from '../../src/lib/progress.ts'
import { readRows, saveRows } from '../../src/lib/progress-store.ts'

test('the most recent answer wins, in either order', () => {
  const old = { key: 'q:a', value: 'ok', at: 1 }
  const recent = { key: 'q:a', value: 'ko', at: 2 }
  assert.deepEqual(mergeEntries([old], [recent]), [recent])
  assert.deepEqual(mergeEntries([recent], [old]), [recent])
  assert.equal(mergeEntries([old], [{ ...recent, key: 'q:b' }]).length, 2)
})

test('broken browser data is ignored', () => {
  for (const raw of [null, '', '{', '{"a":1}', 'null', '[null,3]', '[{"key":"q:a","value":"bad","at":1}]'])
    assert.deepEqual(parseLocal(raw), [])
  assert.deepEqual(parseLocal('[{"key":"q:a","value":"ok","at":1}]'), [{ key: 'q:a', value: 'ok', at: 1 }])
})

test('a future date is brought back to server time', () => {
  assert.deepEqual(sanitize([{ key: 'q:a', value: 'ok', at: 9999 }], 1000), [{ key: 'q:a', value: 'ok', at: 1000 }])
})

test('answers are dated by the server clock, whatever the device clock says', () => {
  const answer = [{ key: 'q:a', value: 'ok', at: 5000 }]
  assert.equal(sanitize(answer, 105_000, 6000)![0].at, 104_000) // device far behind
  assert.equal(sanitize(answer, 3000, 6000)![0].at, 2000) // device ahead
  assert.equal(sanitize(answer, 105_000, 'x')![0].at, 5000)
})

const e = (key: string, value: string, at: number) => ({ key, value, at })

test('another tab never loses its unsent answers', () => {
  const r = settle({ known: [e('q:a', 'ok', 1), e('l:1', 'read', 2)], unsent: [e('l:1', 'read', 2), e('q:b', 'ko', 3)] })
  assert.deepEqual(r.unsent.map((x) => x.key), ['l:1', 'q:b'])
  assert.deepEqual(r.known.map((x) => x.key).sort(), ['l:1', 'q:a', 'q:b'])
})

test('once saved, the server copy replaces the local one, even with an older date', () => {
  const sent = [e('q:a', 'ok', 9000)]
  assert.deepEqual(settle({ known: sent, unsent: sent, sent, saved: [e('q:a', 'ko', 5000)] }), { known: [e('q:a', 'ko', 5000)], unsent: [] })
})

test('an answer given while saving stays shown and waits its turn', () => {
  const sent = [e('q:a', 'ok', 1)]
  const later = e('q:a', 'ko', 2)
  assert.deepEqual(settle({ known: [later], unsent: [later], sent, saved: [e('q:a', 'ok', 8000)] }), { known: [later], unsent: [later] })
})

test('malformed input is refused', () => {
  const good = { key: 'q:a', value: 'ok', at: 1 }
  for (const input of [null, {}, 'x', [{ ...good, key: 'page:x' }], [{ ...good, value: 'read' }], [{ ...good, at: '1' }], [{ ...good, at: NaN }], Array(21).fill(good)])
    assert.equal(sanitize(input, 1000), null)
  assert.ok(sanitize([{ key: 'last', value: 'a'.repeat(32), at: 1 }, { key: 'l:' + 'b'.repeat(32), value: 'read', at: 1 }], 1000))
})

type Row = { id: string; properties: unknown }
const row = (id: string, key: string, value: string, at: number): Row => ({
  id,
  properties: { Key: { title: [{ plain_text: key }] }, Value: { rich_text: [{ plain_text: `${value} ${at}` }] } },
})

function fakeClient(rows: Row[]) {
  const updated: string[] = []
  const createdIn: string[] = []
  return {
    updated,
    createdIn,
    dataSources: {
      query: async ({ start_cursor }: { start_cursor?: string }) =>
        start_cursor ? { results: rows.slice(1), next_cursor: null } : { results: rows.slice(0, 1), next_cursor: rows.length > 1 ? 'next' : null },
    },
    pages: {
      create: async (args: { parent: { data_source_id: string } }) => { createdIn.push(args.parent.data_source_id) },
      update: async (args: { page_id: string }) => { updated.push(args.page_id) },
    },
  }
}

test('writes only reach the progress database', async () => {
  const c = fakeClient([row('row1', 'q:a', 'ok', 1)])
  const all = await saveRows(c, 'SRC', [{ key: 'q:a', value: 'ko', at: 2 }, { key: 'q:b', value: 'ok', at: 2 }])
  assert.deepEqual(c.updated, ['row1'])
  assert.deepEqual(c.createdIn, ['SRC'])
  assert.deepEqual(all, [{ key: 'q:a', value: 'ko', at: 2 }, { key: 'q:b', value: 'ok', at: 2 }])
})

test('an older entry does not overwrite a newer row', async () => {
  const c = fakeClient([row('row1', 'q:a', 'ok', 5)])
  assert.deepEqual(await saveRows(c, 'SRC', [{ key: 'q:a', value: 'ko', at: 2 }]), [{ key: 'q:a', value: 'ok', at: 5 }])
  assert.deepEqual([...c.updated, ...c.createdIn], [])
})

test('duplicate rows resolve to the latest, unreadable rows are skipped', async () => {
  const c = fakeClient([row('1', 'q:a', 'ok', 1), row('2', 'q:a', 'ko', 2), row('3', 'a note to myself', 'x', 1)])
  assert.deepEqual(await readRows(c, 'SRC'), [{ key: 'q:a', value: 'ko', at: 2 }])
})
