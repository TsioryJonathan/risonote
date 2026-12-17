import { plainText } from './notion/split.ts'
import type { Course } from './notion/types.ts'
import { normalize } from './text.ts'

export type Hit = { href: string; title: string; course: string }

export function searchLessons(courses: Course[], query: string, limit = 8): Hit[] {
  const wanted = normalize(query).trim()
  if (!wanted) return []
  const inTitle: Hit[] = []
  const inText: Hit[] = []
  for (const course of courses)
    for (const lesson of course.lessons) {
      const hit = { href: `/courses/${course.slug}/${lesson.id}`, title: lesson.title, course: course.code }
      if (normalize(`${course.code} ${lesson.title}`).includes(wanted)) inTitle.push(hit)
      else if (normalize(lesson.blocks.map(plainText).join(' ')).includes(wanted)) inText.push(hit)
    }
  return [...inTitle, ...inText].slice(0, limit)
}
