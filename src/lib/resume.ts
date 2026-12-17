type Found<C extends { lessons: { id: string }[] }> = { lesson: C['lessons'][number]; course: C; resumed: boolean }

/** The last lesson opened, or the first one when it no longer exists. */
export function resumeLesson<C extends { lessons: { id: string }[] }>(courses: C[], lastId: string | null | undefined): Found<C> | null {
  for (const course of courses) {
    const lesson = course.lessons.find((l) => l.id === lastId)
    if (lesson) return { lesson, course, resumed: true }
  }
  const course = courses.find((c) => c.lessons.length > 0)
  return course ? { lesson: course.lessons[0], course, resumed: false } : null
}
