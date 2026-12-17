import test from 'node:test'
import assert from 'node:assert/strict'
import { QUESTIONS } from '../../src/lib/questions.ts'

test('IDs are unique: progress is attached to them', () => {
  assert.equal(new Set(QUESTIONS.map((q) => q.id)).size, QUESTIONS.length)
  for (const q of QUESTIONS) assert.match(q.id, /^[\w-]{1,64}$/)
})

test('every question is complete, with distinct options', () => {
  for (const q of QUESTIONS) {
    assert.ok(q.wrong.length >= 1 && q.wrong.length <= 3, `${q.id} needs one to three wrong answers`)
    assert.equal(new Set([q.answer, ...q.wrong].map((o) => o.trim().toLowerCase())).size, q.wrong.length + 1, `${q.id} repeats an option`)
    for (const part of [q.course, q.topic, q.lesson, q.text, q.answer, q.why, ...q.wrong]) assert.ok(part.trim(), `${q.id} has an empty field`)
  }
})

for (const course of new Set(QUESTIONS.map((q) => q.course)))
  test(`${course}: answers cannot be guessed from their length`, (context) => {
    const all = QUESTIONS.filter((q) => q.course === course)
    if (all.length < 10) return context.skip('too few questions to tell')
    const lengths = (list: string[]) => list.map((o) => o.length)
    const longest = all.filter((q) => q.answer.length > Math.max(...lengths(q.wrong)))
    const shortest = all.filter((q) => q.answer.length < Math.min(...lengths(q.wrong)))
    assert.ok(longest.length <= all.length * 0.4, `the right answer is the longest too often: ${longest.map((q) => q.id)}`)
    assert.ok(shortest.length <= all.length * 0.4, `the right answer is the shortest too often: ${shortest.map((q) => q.id)}`)
  })
