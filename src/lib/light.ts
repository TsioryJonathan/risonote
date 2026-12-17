import type { Course } from './notion/types.ts'
import type { Question } from './quiz.ts'

/** What lists and statuses need, without the text of the notes. */
export type LightLesson = { id: string; title: string }
export type LightCourse = { slug: string; code: string; title: string; lessons: LightLesson[] }
export type LightQuestion = Pick<Question, 'id' | 'course' | 'topic' | 'lesson'>

export const lightCourse = ({ slug, code, title, lessons }: Course): LightCourse => ({
  slug, code, title, lessons: lessons.map(({ id, title }) => ({ id, title })),
})
export const lightQuestion = ({ id, course, topic, lesson }: Question): LightQuestion => ({ id, course, topic, lesson })
