import test from 'node:test'
import assert from 'node:assert/strict'
import { safeHref, splitBeforeAfter } from '../../src/lib/code.ts'

test('a block with both comments becomes two tabs', () => {
  assert.deepEqual(splitBeforeAfter('// Before\na\n\n// After: y\nb'), { before: '// Before\na', after: '// After: y\nb' })
  assert.deepEqual(splitBeforeAfter('// Avant : x\na\n\n// Après\nb'), { before: '// Avant : x\na', after: '// Après\nb' })
  assert.deepEqual(splitBeforeAfter('# Avant\na\n# Mieux\nb'), { before: '# Avant\na', after: '# Mieux\nb' })
  assert.ok(splitBeforeAfter('// À éviter : x\na\n// Mieux : y\nb'))
  assert.ok(splitBeforeAfter('// Mauvais : x\na\n// Mieux\nb'))
  assert.ok(splitBeforeAfter('-- avant\na\n-- après\nb'))
})

test('anything else stays one block', () => {
  for (const src of ['// Avant\na', 'a\n// Avant\n// Après', '// Avantage\na\n// Après\nb', '// Après\na\n// Avant\nb', ''])
    assert.equal(splitBeforeAfter(src), null)
})

test('only web and mail links are kept', () => {
  assert.equal(safeHref('https://a.b/c'), 'https://a.b/c')
  assert.equal(safeHref('mailto:a@b.c'), 'mailto:a@b.c')
  assert.equal(safeHref('/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'), 'https://www.notion.so/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa')
  for (const href of ['javascript:alert(1)', 'data:text/html,x', '//evil.example', 'x']) assert.equal(safeHref(href), undefined)
})
