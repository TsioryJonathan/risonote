import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ExamScreen, type ExamView } from '../../../components/exam/ExamScreen.tsx'
import { t } from '../../../i18n.ts'
import { hasAssistant } from '../../../lib/assistant/provider.ts'
import { publicItem } from '../../../lib/exam.ts'
import { EXAMS } from '../../../lib/exams.ts'
import { requireSession } from '../../../lib/guard.ts'
import { highlight } from '../../../lib/highlight.ts'
import { getContent } from '../../../lib/notion/content.ts'
import { isAbout } from '../../../lib/quiz.ts'

export const metadata: Metadata = { title: t.exam.title }

export default async function ExamPage() {
  await requireSession()
  if (!EXAMS.length) notFound()
  const content = await getContent()
  const views: ExamView[] = await Promise.all(EXAMS.map(async (exam) => {
    const course = content.ok ? content.courses.find((c) => c.code === exam.course) : undefined
    const items = await Promise.all(exam.items.map(publicItem).map(async (item) => ({
      ...item, code: await Promise.all(item.code.map(async ({ label, source, language }) => ({ label, html: await highlight(source, language ?? 'text') }))),
    })))
    const lessons = Object.fromEntries(exam.items.flatMap((item) => {
      const lesson = course?.lessons.find((l) => isAbout(item, l))
      return lesson ? [[item.id, { href: `/courses/${course!.slug}/${lesson.id}`, title: lesson.title }]] : []
    }))
    const { id, title, minutes, parts, plan } = exam
    return { id, course: exam.course, title, minutes, parts, plan, items, lessons }
  }))
  return <ExamScreen exams={views} assistant={content.ok && hasAssistant()} />
}
