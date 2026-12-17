import type { Metadata } from 'next'
import { QuizScreen } from '../../../components/quiz/QuizScreen.tsx'
import { t } from '../../../i18n.ts'
import { hasAssistant } from '../../../lib/assistant/provider.ts'
import { requireSession } from '../../../lib/guard.ts'
import { getContent } from '../../../lib/notion/content.ts'
import { QUESTIONS } from '../../../lib/questions.ts'
import { isAbout } from '../../../lib/quiz.ts'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }
export const metadata: Metadata = { title: t.quiz.title }

export default async function QuizPage({ searchParams }: Props) {
  await requireSession()
  const { course: slug, lesson: lessonId, review } = await searchParams
  const content = await getContent()
  // The quiz works without Notion: only the links to the lessons need it.
  const courses = content.ok ? content.courses : []
  const course = courses.find((c) => c.slug === slug)
  const lesson = course?.lessons.find((l) => l.id === lessonId)
  const links: Record<string, string> = {}
  for (const c of courses)
    for (const l of c.lessons)
      for (const q of QUESTIONS) if (q.course === c.code && isAbout(q, l)) links[q.id] ??= `/courses/${c.slug}/${l.id}`

  return (
    <QuizScreen
      key={`${course?.code}-${lesson?.id}-${review}`}
      questions={lesson ? QUESTIONS.filter((q) => q.course === course!.code && isAbout(q, lesson)) : QUESTIONS}
      links={links}
      course={course?.code ?? null}
      lesson={lesson ? { id: lesson.id, title: lesson.title } : null}
      review={review === '1'}
      assistant={content.ok && hasAssistant()}
    />
  )
}
