import './env.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { draw, gradeOpen, gradeSelf, parseGrading, publicItem, scoreChoice, scoreOn20, type ExamItem } from '../../src/lib/exam.ts'
import { EXAMS } from '../../src/lib/exams.ts'
import { parseRequest } from '../../src/lib/assistant/request.ts'
import { isEntry } from '../../src/lib/progress.ts'

test('exam IDs are unique, and can be used as progress keys', () => {
  assert.equal(new Set(EXAMS.map((e) => e.id)).size, EXAMS.length)
  for (const { id } of EXAMS) assert.ok(isEntry({ key: `e:${id}`, value: '14.5', at: 1 }), id)
})

for (const exam of EXAMS) {
  const items = exam.items
  test(`${exam.id}: every question is complete`, () => {
    assert.equal(new Set(items.map((i) => i.id)).size, items.length, 'an ID is used twice')
    for (const i of items) {
      assert.ok(i.text.trim() && i.lesson.trim(), `${i.id} has an empty field`)
      assert.ok(exam.parts.some((p) => p.part === i.part), `${i.id} is in an unknown part`)
      if (i.type === 'open') {
        assert.ok(i.criteria.length > 0 && new Set(i.criteria).size === i.criteria.length, `${i.id} needs distinct criteria`)
        assert.ok(i.model.trim(), `${i.id} needs a model answer`)
      } else {
        assert.ok(i.options.length >= 2 && new Set(i.options).size === i.options.length, `${i.id} needs distinct options`)
        assert.ok(i.correct.length > 0 && i.correct.length < i.options.length && i.correct.every((c) => i.options[c]), `${i.id} has wrong "correct" numbers`)
        assert.ok(i.why.trim(), `${i.id} needs an explanation`)
      }
    }
  })
  test(`${exam.id}: a draw follows the plan, without repeats`, () => {
    const drawn = draw(items.map(publicItem), exam.plan)
    assert.deepEqual(exam.plan.map(({ part }) => drawn.filter((d) => d.part === part).length), exam.plan.map((x) => x.count), 'a part has fewer questions than the plan asks for')
    assert.equal(new Set(drawn.map((d) => d.id)).size, drawn.length)
    for (const d of drawn) {
      const item = items.find((i) => i.id === d.id)!
      assert.deepEqual([...d.order].sort(), item.type === 'choice' ? item.options.map((_, k) => k) : [])
    }
  })
  test(`${exam.id}: answers cannot be guessed from their length`, (context) => {
    const single = items.filter((i) => i.type === 'choice').filter((i) => i.correct.length === 1)
    if (single.length < 10) return context.skip('too few questions to tell')
    const stands = (beats: (a: number, b: number) => boolean) =>
      single.filter(({ options, correct: [right] }) => options.every((o, k) => k === right || beats(options[right].length, o.length))).length
    assert.ok(stands((a, b) => a > b) <= single.length * 0.4, 'the right answer is the longest too often')
    assert.ok(stands((a, b) => a < b) <= single.length * 0.4, 'the right answer is the shortest too often')
  })
}

test('what the browser receives holds no answer', () => {
  const sent = JSON.stringify(EXAMS.flatMap((e) => e.items.map(publicItem)))
  for (const key of ['correct', 'why', 'model', 'criteria']) assert.ok(!sent.includes(`"${key}"`), key)
})

test('several answers: each right one counts, each wrong one costs', () => {
  assert.equal(scoreChoice([0], [0]), 1)
  assert.equal(scoreChoice([1], [0]), 0)
  assert.equal(scoreChoice([], [0]), 0)
  assert.equal(scoreChoice([0, 1], [0, 1]), 1)
  assert.equal(scoreChoice([0], [0, 1]), 0.5)
  assert.equal(scoreChoice([0, 2], [0, 1]), 0)
  assert.equal(scoreChoice([0, 1, 2, 3], [0, 1]), 0)
  assert.equal(scoreChoice([0, 0], [0, 1]), 0.5)
})

const open = { id: 'x', part: 'C', type: 'open', text: 't', lesson: 'l', criteria: ['a', 'b', 'c'], model: 'm' } as ExamItem & { type: 'open' }
test('an open answer is marked criterion by criterion', () => {
  const ok = parseGrading({ criteria: [{ mark: 1, comment: 'yes' }, { mark: 0.5, comment: 'a bit' }, { mark: 0, comment: 'no' }], summary: 'Fair' }, open)
  assert.deepEqual(ok, { score: 0.5, criteria: [{ text: 'a', mark: 1, comment: 'yes' }, { text: 'b', mark: 0.5, comment: 'a bit' }, { text: 'c', mark: 0, comment: 'no' }], summary: 'Fair' })
  for (const bad of [null, {}, { criteria: [] }, { criteria: Array(3).fill({ mark: 9, comment: 'x' }), summary: 'b' }, { criteria: Array(3).fill({ mark: 1 }), summary: 'b' }]) assert.equal(parseGrading(bad, open), null)
})

test('marking yourself gives a score once every point has a mark, zero included', () => {
  assert.equal(gradeSelf(['a', 'b'], { 0: 1 }), null)
  assert.equal(gradeSelf(['a', 'b'], { 0: 1, 1: 0 })?.score, 0.5)
})

test('an empty answer is worth zero without asking anyone', () => {
  assert.equal(gradeOpen('   ', open)?.score, 0)
  assert.equal(gradeOpen('a real answer', open), null)
})

test('the mark is out of 20, weighted by points', () => {
  assert.equal(scoreOn20([{ score: 1, points: 1 }, { score: 0, points: 3 }]), 5)
  assert.equal(scoreOn20([{ score: 0.5, points: 3 }]), 10)
  assert.equal(scoreOn20([]), 0)
})

test('only real marks can be synced', () => {
  for (const value of ['21', '-1', 'x', '']) assert.equal(isEntry({ key: 'e:cs1', value, at: 1 }), false)
})

test('requests to explain an exam question are checked', () => {
  assert.ok(parseRequest({ mode: 'exam', exam: 'a', item: 'b', picks: [1] }))
  for (const bad of [{}, { exam: 'a' }, { exam: 'a', item: 'b', picks: ['x'] }, { exam: 'a', item: 'b', answer: 'x'.repeat(3001) }]) assert.equal(parseRequest({ mode: 'exam', ...bad }), null)
})
