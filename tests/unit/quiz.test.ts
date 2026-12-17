import test from 'node:test'
import assert from 'node:assert/strict'
import { buildQuiz, type Question } from '../../src/lib/quiz.ts'
import { quizReducer, startRun, type RunState } from '../../src/lib/quiz-run.ts'

const questions: Question[] = Array.from({ length: 30 }, (_, i) => ({
  id: `a-${i}`, course: i < 18 ? 'A' : 'B', topic: 't', lesson: 'l', text: `q${i}`, answer: 'yes', wrong: ['a', 'b', 'c'], why: 'w',
}))

test('a quiz respects course, count and missed questions', () => {
  assert.equal(buildQuiz(questions, { count: 10 }).length, 10)
  assert.equal(buildQuiz(questions, { course: 'B', count: 20 }).length, 12)
  assert.equal(buildQuiz(questions, { count: 'all' }).length, 30)
  assert.deepEqual(buildQuiz(questions, { onlyIds: ['a-3'], count: 20 }).map((i) => i.question.id), ['a-3'])
  assert.ok(buildQuiz(questions, { course: 'B', count: 'all' }).every((i) => i.question.course === 'B'))
})

test('questions do not repeat, options are complete and move around', () => {
  const quiz = buildQuiz(questions, { count: 'all' })
  assert.equal(new Set(quiz.map((i) => i.question.id)).size, 30)
  for (const item of quiz) {
    assert.deepEqual(item.options.map((o) => o.text).sort(), ['a', 'b', 'c', 'yes'])
    assert.equal(item.options.filter((o) => o.correct).length, 1)
  }
  assert.ok(new Set(quiz.map((i) => i.options.findIndex((o) => o.correct))).size > 1)
})

const start = startRun(buildQuiz(questions, { count: 10 }))
const pick = (s: RunState, correct: boolean) =>
  quizReducer(s, { type: 'answer', index: s.items[s.i].options.findIndex((o) => o.correct === correct) })
const playAll = (s: RunState, correct: (i: number) => boolean) => {
  while (!s.done) s = quizReducer(pick(s, correct(s.i)), { type: 'next' })
  return s
}

test('only the first answer counts', () => {
  const s = pick(pick(start, false), true)
  assert.deepEqual(s.missed, [start.items[0].question.id])
})

test('next without an answer does nothing; after the last one the quiz is done', () => {
  assert.equal(quizReducer(start, { type: 'next' }), start)
  assert.equal(playAll(start, () => true).done, true)
  assert.deepEqual(playAll(start, () => true).missed, [])
})

test('redo keeps only the missed questions', () => {
  const s = quizReducer(playAll(start, (i) => i !== 4), { type: 'redo' })
  assert.deepEqual(s.items.map((i) => i.question.id), [start.items[4].question.id])
  assert.deepEqual([s.i, s.picked, s.missed.length, s.done], [0, null, 0, false])
})

test('an out-of-range answer is ignored', () => {
  assert.equal(quizReducer(start, { type: 'answer', index: 9 }), start)
})
