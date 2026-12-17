import './env.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import { demoReader } from '../../src/lib/notion/demo.ts'
import { loadCourses } from '../../src/lib/notion/load.ts'
import { resumeLesson } from '../../src/lib/resume.ts'
import { searchLessons } from '../../src/lib/search.ts'

const courses = await loadCourses(demoReader)

test('search ignores case and accents and reads the text', () => {
  assert.equal(searchLessons(courses, 'STÉNCIL')[0].title, 'What it is')
  assert.equal(searchLessons(courses, 'greyscale')[0].course, 'ART1')
  assert.deepEqual(searchLessons(courses, '  '), [])
  assert.deepEqual(searchLessons(courses, 'nowhere-to-be-found'), [])
})

test('titles come before text', () => {
  assert.equal(searchLessons(courses, 'naming')[0].title, '1. Naming')
})

test('a deleted last lesson falls back to the first one', () => {
  assert.deepEqual(resumeLesson(courses, 'gone'), { lesson: courses[0].lessons[0], course: courses[0], resumed: false })
  assert.equal(resumeLesson(courses, courses[2].lessons[0].id)?.resumed, true)
  assert.equal(resumeLesson([], null), null)
})
